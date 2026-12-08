import type {
  AppleRecord,
  ArenaMeta,
  Direction,
  GameSettings,
  LobbyEntry,
  PlayerRecord,
  QuizSubmission,
  SessionResultRecord,
  SessionState,
  SnakeInput,
  SnakeRecord,
} from '../types';
import type { BackendAdapter, UnsubscribeFn } from '../lib/backend';
import {
  computeAppleCount,
  computeArenaSize,
  createRoundSnakes,
  decodeSegments,
  encodeSegments,
  isOppositeDir,
  isValidDir,
  stepPoint,
} from './snakeEngine';
import { findFreeAppleCell, spawnRoundApples } from './appleSpawner';
import { computeBotDirection } from './botAI';

const HOST_TICK_MS = 100; // 10 Hz otoritas host (Bagian 7.6)

export class ArenaHostController {
  private backend: BackendAdapter;
  private hostUid: string;
  private settings: GameSettings;
  private allPlayersMeta = new Map<string, LobbyEntry>();
  private playerRecords: Record<string, PlayerRecord> = {};

  private snakes: Record<string, SnakeRecord> = {};
  private apples: Record<string, AppleRecord> = {};
  private eliminatedOrder: string[] = [];
  private inputs: Record<string, SnakeInput> = {};
  private processedQuizTokens = new Set<string>();
  private botQuizTimers = new Map<string, { at: number; correct: boolean }>();

  private status: SessionState['status'] = 'idle';
  private round = 0;
  private arenaSize = 24;
  private paused = false;
  private countdownEnd = 0;
  private roundEndAt = 0;
  private intermissionEnd = 0;
  private retryCount = 0;
  private tickCount = 0;
  private moveAccumulator = 0;
  private lastTickAt = 0;
  private roundParticipants: LobbyEntry[] = [];
  private timerId: number | null = null;
  private unsubs: UnsubscribeFn[] = [];
  private sessionId = '';
  private writing = false;

  constructor(backend: BackendAdapter, hostUid: string, settings: GameSettings) {
    this.backend = backend;
    this.hostUid = hostUid;
    this.settings = { ...settings };

    this.unsubs.push(
      backend.subscribe<Record<string, SnakeInput>>('rooms/current/inputs', (data) => {
        this.inputs = data || {};
      }),
    );

    this.unsubs.push(
      backend.subscribe<Record<string, QuizSubmission>>('rooms/current/quizAnswers', (data) => {
        if (!data) return;
        for (const [uid, sub] of Object.entries(data)) {
          if (!sub || !sub.t) continue;
          const key = `${uid}_${sub.t}`;
          if (this.processedQuizTokens.has(key)) continue;
          this.processedQuizTokens.add(key);
          this.handleQuizResult(uid, sub.appleId, sub.correct);
        }
      }),
    );

    this.unsubs.push(
      backend.subscribe<Record<string, PlayerRecord>>('players', (data) => {
        this.playerRecords = data || {};
      }),
    );
  }

  public updateSettings(settings: GameSettings) {
    this.settings = { ...settings };
  }

  public isRunning(): boolean {
    return (
      this.status === 'countdown' ||
      this.status === 'round' ||
      this.status === 'round_end'
    );
  }

  public async startSession(lobbyEntries: LobbyEntry[]): Promise<void> {
    if (lobbyEntries.length < 3) {
      throw new Error('Minimal 3 pemain (termasuk bot) untuk memulai permainan.');
    }
    this.stopTimer();
    this.sessionId = `ses_${Date.now()}`;
    this.allPlayersMeta.clear();
    lobbyEntries.forEach((e) => this.allPlayersMeta.set(e.uid, e));
    this.roundParticipants = [...lobbyEntries];
    this.eliminatedOrder = [];
    this.processedQuizTokens.clear();
    this.botQuizTimers.clear();
    this.snakes = {};
    this.apples = {};
    this.round = 1;
    this.retryCount = 0;
    this.paused = false;
    this.tickCount = 0;
    this.moveAccumulator = 0;

    await this.backend.remove('rooms/current/inputs');
    await this.backend.remove('rooms/current/quizAnswers');
    await this.backend.remove('rooms/current/results');

    this.setupRoundObjects(5000); // Hitung mundur 5 detik sebelum ronde 1
    await this.pushFullState();
    this.startTimer();
  }

  private setupRoundObjects(countdownMs: number) {
    const now = Date.now();
    this.arenaSize = computeArenaSize(this.roundParticipants.length, this.settings.arenaMode);
    this.snakes = createRoundSnakes(this.roundParticipants, this.arenaSize, this.snakes, now);
    const appleCount = computeAppleCount(this.roundParticipants.length);
    this.apples = spawnRoundApples(appleCount, this.arenaSize, this.snakes);
    this.botQuizTimers.clear();
    this.moveAccumulator = 0;
    this.status = 'countdown';
    this.countdownEnd = now + countdownMs;
  }

  private startTimer() {
    this.stopTimer();
    this.lastTickAt = performance.now();
    this.timerId = window.setInterval(() => {
      this.stepHost().catch((err) => console.error('Host tick error:', err));
    }, HOST_TICK_MS);
  }

  private stopTimer() {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  public async togglePause(): Promise<void> {
    if (!this.isRunning()) return;
    this.paused = !this.paused;
    await this.pushFullState();
  }

  public async skipRound(): Promise<void> {
    if (this.status !== 'round' && this.status !== 'countdown') return;
    await this.concludeRound(Date.now());
  }

  public async endSessionNow(): Promise<void> {
    this.stopTimer();
    await this.finishSession(Date.now());
  }

  public async resetToIdle(): Promise<void> {
    this.stopTimer();
    this.status = 'idle';
    this.round = 0;
    this.paused = false;
    await this.backend.remove('lobby');
    await this.backend.remove('rooms/current');
    await this.backend.write('session', {
      status: 'idle',
      round: 0,
      startedAt: Date.now(),
      hostUid: this.hostUid,
      hostHeartbeat: Date.now(),
      paused: false,
    } satisfies SessionState);
  }

  private handleQuizResult(uid: string, appleId: string, correct: boolean) {
    if (this.status !== 'round') return;
    const snake = this.snakes[uid];
    if (!snake || !snake.alive || snake.state !== 'quiz') return;
    const apple = this.apples[appleId];
    const now = Date.now();

    if (correct) {
      snake.state = 'safe';
      snake.eaten += 1;
      snake.quizOk = (snake.quizOk || 0) + 1;
      snake.score += 120 + this.round * 25;
      snake.quizAppleId = null;
      snake.quizAppleLabel = null;
      snake.quizAppleTag = null;
      snake.quizUntil = 0;
      if (apple) {
        apple.claimedBy = uid;
        apple.respawnAt = null;
      }
    } else {
      // Jawaban salah / waktu habis: apel terlepas & muncul lagi setelah 2 detik; memendek 1 segmen (min 3)
      snake.state = 'playing';
      snake.quizBad = (snake.quizBad || 0) + 1;
      snake.lastMissedLabel = apple?.label || snake.quizAppleLabel || undefined;
      snake.lastMissedTag = apple?.tag || snake.quizAppleTag || undefined;
      snake.quizAppleId = null;
      snake.quizAppleLabel = null;
      snake.quizAppleTag = null;
      snake.quizUntil = 0;
      snake.spawnProtectUntil = now + 900; // Jeda aman singkat setelah keluar kuis
      const pts = decodeSegments(snake.segs);
      if (pts.length > 3) {
        pts.pop();
        snake.segs = encodeSegments(pts);
      }
      if (apple) {
        apple.claimedBy = null;
        apple.respawnAt = now + 2000;
      }
    }
    this.botQuizTimers.delete(uid);
  }

  private eliminateSnake(snake: SnakeRecord, now: number) {
    if (!snake.alive || snake.state === 'out' || snake.state === 'safe') return;
    // Jika sedang memegang apel kuis, lepaskan apel
    if (snake.quizAppleId && this.apples[snake.quizAppleId]) {
      this.apples[snake.quizAppleId].claimedBy = null;
      this.apples[snake.quizAppleId].respawnAt = now + 2000;
    }
    snake.alive = false;
    snake.state = 'out';
    snake.roundOut = this.round;
    snake.outAt = now;
    snake.quizAppleId = null;
    snake.quizUntil = 0;
    if (!snake.lastMissedLabel) {
      const unclaimed = Object.values(this.apples).find((a) => !a.claimedBy);
      if (unclaimed) {
        snake.lastMissedLabel = unclaimed.label;
        snake.lastMissedTag = unclaimed.tag;
      }
    }
    if (!this.eliminatedOrder.includes(snake.uid)) {
      this.eliminatedOrder.push(snake.uid);
    }
  }

  private async stepHost(): Promise<void> {
    if (this.writing) return;
    const nowPerf = performance.now();
    const dtSec = Math.min(0.25, (nowPerf - this.lastTickAt) / 1000);
    this.lastTickAt = nowPerf;
    const now = Date.now();
    this.tickCount++;

    if (this.paused) {
      // Geser timer agar sisa waktu tidak berkurang saat jeda
      if (this.status === 'round') this.roundEndAt += HOST_TICK_MS;
      if (this.status === 'countdown') this.countdownEnd += HOST_TICK_MS;
      if (this.status === 'round_end') this.intermissionEnd += HOST_TICK_MS;
      if (this.tickCount % 5 === 0) await this.pushFullState();
      return;
    }

    if (this.status === 'countdown') {
      if (now >= this.countdownEnd) {
        this.status = 'round';
        this.roundEndAt = now + this.settings.roundSeconds * 1000;
        // Refresh perlindungan spawn 2 detik tepat saat mulai gerak
        for (const s of Object.values(this.snakes)) {
          s.spawnProtectUntil = now + 2000;
        }
      }
      await this.pushFullState();
      return;
    }

    if (this.status === 'round_end') {
      if (now >= this.intermissionEnd) {
        this.setupRoundObjects(3000); // Hitung mundur 3-2-1 antar ronde
      }
      await this.pushFullState();
      return;
    }

    if (this.status !== 'round') return;

    // 1. Respawn apel yang terlepas setelah 2 detik
    const appleList = Object.values(this.apples);
    for (const a of appleList) {
      if (a.respawnAt && now >= a.respawnAt) {
        const occ = new Set<string>();
        for (const s of Object.values(this.snakes)) {
          if (!s.alive || s.state === 'safe') continue;
          decodeSegments(s.segs).forEach((p) => occ.add(`${p.x},${p.z}`));
        }
        appleList.forEach((o) => {
          if (o.id !== a.id && !o.respawnAt && !o.claimedBy) occ.add(`${o.x},${o.z}`);
        });
        const cell = findFreeAppleCell(this.arenaSize, occ, appleList);
        a.x = cell.x;
        a.z = cell.z;
        a.respawnAt = null;
        a.claimedBy = null;
      }
    }

    // 2. Cek timeout kuis cepat & jawaban bot
    for (const s of Object.values(this.snakes)) {
      if (s.alive && s.state === 'quiz') {
        if (s.isBot) {
          const bt = this.botQuizTimers.get(s.uid);
          if (bt && now >= bt.at && s.quizAppleId) {
            this.handleQuizResult(s.uid, s.quizAppleId, bt.correct);
          }
        } else if (s.quizUntil && now >= s.quizUntil + 600 && s.quizAppleId) {
          this.handleQuizResult(s.uid, s.quizAppleId, false);
        }
      }
    }

    // 3. Simulasi langkah cacing berdasarkan settings.speed (4-12 sel/detik)
    const speed = Math.max(4, Math.min(12, this.settings.speed || 7));
    this.moveAccumulator += dtSec * speed;
    const steps = Math.min(2, Math.floor(this.moveAccumulator));
    this.moveAccumulator -= steps;

    for (let st = 0; st < steps; st++) {
      this.simulateMovementStep(now);
    }

    // 4. Cek akhir ronde: semua apel sudah LOLOS dikuasai, atau tidak ada pemain aktif lagi, atau waktu habis
    const allApples = Object.values(this.apples);
    const safeCount = Object.values(this.snakes).filter((s) => s.state === 'safe').length;
    const playingOrQuiz = Object.values(this.snakes).filter(
      (s) => s.alive && (s.state === 'playing' || s.state === 'quiz'),
    );
    const allApplesWon = safeCount >= allApples.length && allApples.length > 0;
    const timeUp = now >= this.roundEndAt;

    if (allApplesWon || playingOrQuiz.length === 0 || timeUp) {
      await this.concludeRound(now);
      return;
    }

    await this.pushFullState();
  }

  private simulateMovementStep(now: number) {
    // Urutkan berdasar uid agar klaim apel di tick sama deterministik (Bagian 17)
    const activeUids = Object.values(this.snakes)
      .filter((s) => s.alive && s.state === 'playing')
      .map((s) => s.uid)
      .sort();

    if (activeUids.length === 0) return;

    const nextHeads = new Map<string, { x: number; z: number }>();
    const prevBodies = new Map<string, { x: number; z: number }[]>();

    for (const uid of activeUids) {
      const s = this.snakes[uid];
      const segs = decodeSegments(s.segs);
      prevBodies.set(uid, segs);
      if (segs.length === 0) continue;

      let chosenDir: Direction = s.dir;
      if (s.isBot) {
        chosenDir = computeBotDirection(s, this.snakes, this.apples, this.arenaSize, now);
      } else {
        const inp = this.inputs[uid];
        if (inp && isValidDir(inp.dir) && !isOppositeDir(s.dir, inp.dir)) {
          chosenDir = inp.dir;
        }
      }
      s.dir = chosenDir;
      nextHeads.set(uid, stepPoint(segs[0], chosenDir));
    }

    // Tabrakan dinding
    const toEliminate = new Set<string>();
    for (const uid of activeUids) {
      const nh = nextHeads.get(uid);
      if (!nh) continue;
      if (nh.x < 0 || nh.z < 0 || nh.x >= this.arenaSize || nh.z >= this.arenaSize) {
        toEliminate.add(uid);
      }
    }

    // Tabrakan kepala lawan kepala -> keduanya gugur (kecuali terlindungi spawn)
    for (let i = 0; i < activeUids.length; i++) {
      for (let j = i + 1; j < activeUids.length; j++) {
        const a = activeUids[i];
        const b = activeUids[j];
        const ha = nextHeads.get(a);
        const hb = nextHeads.get(b);
        if (!ha || !hb) continue;
        if (ha.x === hb.x && ha.z === hb.z) {
          if ((this.snakes[a].spawnProtectUntil || 0) <= now) toEliminate.add(a);
          if ((this.snakes[b].spawnProtectUntil || 0) <= now) toEliminate.add(b);
        }
      }
    }

    // Tabrakan tubuh sendiri atau tubuh cacing lain (cacing sedang 'quiz' transparan & tidak bisa ditabrak)
    for (const uid of activeUids) {
      if (toEliminate.has(uid)) continue;
      const s = this.snakes[uid];
      if ((s.spawnProtectUntil || 0) > now) continue;
      const nh = nextHeads.get(uid);
      if (!nh) continue;

      for (const otherUid of activeUids) {
        const other = this.snakes[otherUid];
        if (!other.alive || other.state !== 'playing') continue;
        const body = prevBodies.get(otherUid) || [];
        const checkLen = body.length - 1; // ekor bergerak maju
        for (let k = 0; k < checkLen; k++) {
          if (body[k].x === nh.x && body[k].z === nh.z) {
            toEliminate.add(uid);
            break;
          }
        }
        if (toEliminate.has(uid)) break;
      }
    }

    for (const uid of toEliminate) {
      this.eliminateSnake(this.snakes[uid], now);
    }

    // Gerakkan cacing selamat & cek klaim apel (urut uid)
    for (const uid of activeUids) {
      if (toEliminate.has(uid)) continue;
      const s = this.snakes[uid];
      const nh = nextHeads.get(uid);
      const body = prevBodies.get(uid);
      if (!nh || !body) continue;

      const updated = [nh, ...body];
      // Cek apel di posisi kepala
      const hitApple = Object.values(this.apples).find(
        (a) => !a.claimedBy && !a.respawnAt && a.x === nh.x && a.z === nh.z,
      );

      if (hitApple) {
        if (!this.settings.quizOn) {
          // Kuis cepat NONAKTIF -> langsung LOLOS!
          hitApple.claimedBy = uid;
          s.state = 'safe';
          s.eaten += 1;
          s.score += 100 + this.round * 20;
          s.segs = encodeSegments(updated);
        } else {
          // Kuis cepat AKTIF -> membeku, transparan, timer quizSeconds (default 6 dtk)
          hitApple.claimedBy = uid;
          s.state = 'quiz';
          s.quizAppleId = hitApple.id;
          s.quizAppleLabel = hitApple.label;
          s.quizAppleTag = hitApple.tag;
          const qMs = Math.max(4, this.settings.quizSeconds || 6) * 1000;
          s.quizUntil = now + qMs;
          s.segs = encodeSegments(updated);
          if (s.isBot) {
            this.botQuizTimers.set(uid, {
              at: now + 1500 + Math.random() * Math.min(2600, qMs - 1600),
              correct: Math.random() < 0.72,
            });
          }
        }
      } else {
        updated.pop();
        s.segs = encodeSegments(updated);
      }
    }
  }

  private async concludeRound(now: number) {
    // Semua pemain yang TIDAK LOLOS pada akhir ronde -> GUGUR
    for (const s of Object.values(this.snakes)) {
      if (s.state !== 'safe' && s.state !== 'out') {
        this.eliminateSnake(s, now);
      }
    }

    const safeSnakes = Object.values(this.snakes).filter((s) => s.state === 'safe');

    // Kasus khusus Bagian 7.3: jika tidak ada yang lolos, ulangi ronde sekali; jika terulang, juara = poin tertinggi
    if (safeSnakes.length === 0) {
      if (this.retryCount < 1) {
        this.retryCount++;
        // Kembalikan peserta ronde ini dari daftar eliminatedOrder
        const roundIds = new Set(this.roundParticipants.map((p) => p.uid));
        this.eliminatedOrder = this.eliminatedOrder.filter((id) => !roundIds.has(id));
        this.status = 'round_end';
        this.intermissionEnd = now + 4500;
        await this.pushFullState('Semua gugur! Ronde diulang sekali lagi...');
        return;
      }
      await this.finishSession(now);
      return;
    }

    // Jika tinggal 1 pemenang -> JUARA!
    if (safeSnakes.length === 1) {
      await this.finishSession(now, safeSnakes[0].uid);
      return;
    }

    // Lanjut ronde berikutnya dengan pemain LOLOS
    this.retryCount = 0;
    this.round += 1;
    this.roundParticipants = safeSnakes
      .map((s) => this.allPlayersMeta.get(s.uid))
      .filter((x): x is LobbyEntry => Boolean(x));
    this.status = 'round_end';
    this.intermissionEnd = now + 5000; // Jeda hasil ronde 5 detik (Bagian 4)
    await this.pushFullState(
      `${safeSnakes.length} pemain lolos ke Ronde ${this.round}!`,
    );
  }

  private async finishSession(now: number, explicitWinnerUid?: string) {
    this.stopTimer();
    this.status = 'finished';

    // Hitung peringkat: bertahan lebih lama = peringkat lebih tinggi
    const allMeta = Array.from(this.allPlayersMeta.values());
    const rankedList = [...allMeta].sort((a, b) => {
      if (a.uid === explicitWinnerUid) return -1;
      if (b.uid === explicitWinnerUid) return 1;
      const sa = this.snakes[a.uid];
      const sb = this.snakes[b.uid];
      const aSafe = sa?.state === 'safe' ? 1 : 0;
      const bSafe = sb?.state === 'safe' ? 1 : 0;
      if (aSafe !== bSafe) return bSafe - aSafe;
      const ia = this.eliminatedOrder.indexOf(a.uid);
      const ib = this.eliminatedOrder.indexOf(b.uid);
      // Yang gugur lebih belakangan (index lebih besar) lebih tinggi peringkatnya
      if (ia !== ib) return ib - ia;
      return (sb?.score || 0) - (sa?.score || 0);
    });

    const results: Record<string, SessionResultRecord> = {};
    rankedList.forEach((entry, idx) => {
      const s = this.snakes[entry.uid];
      const rec = this.playerRecords[entry.uid];
      const missionsDone = rec?.progress
        ? Object.values(rec.progress).filter((p) => p?.done).length
        : 0;
      results[entry.uid] = {
        uid: entry.uid,
        name: entry.isBot ? `${entry.name} [BOT]` : entry.fullName || entry.name,
        email: entry.email || rec?.email || '',
        isBot: Boolean(entry.isBot),
        rank: idx + 1,
        roundOut: idx === 0 ? this.round : s?.roundOut || this.round,
        apples: s?.eaten || 0,
        quizOk: s?.quizOk || 0,
        quizBad: s?.quizBad || 0,
        xp: rec?.xp || 0,
        score: s?.score || 0,
        missionsDone,
        lastMissedLabel: s?.lastMissedLabel,
        lastMissedTag: s?.lastMissedTag,
      };
      if (s) s.rank = idx + 1;
    });

    const winner = rankedList[0];
    await this.backend.write('rooms/current/results', results);
    await this.pushFullState(
      winner ? `Juara: ${winner.name}!` : 'Sesi selesai!',
      winner?.uid ?? null,
      winner?.name ?? null,
    );
    void now;
  }

  private async pushFullState(
    message?: string,
    winnerUid?: string | null,
    winnerName?: string | null,
  ) {
    this.writing = true;
    try {
      const now = Date.now();
      const snakeList = Object.values(this.snakes);
      const playersAlive = snakeList.filter(
        (s) => s.alive && (s.state === 'playing' || s.state === 'quiz'),
      ).length;
      const playersSafe = snakeList.filter((s) => s.state === 'safe').length;
      const allApples = Object.values(this.apples);
      const applesLeft = Math.max(0, allApples.length - playersSafe);
      const timeLeft =
        this.status === 'round'
          ? Math.max(0, Math.ceil((this.roundEndAt - now) / 1000))
          : this.status === 'countdown'
            ? Math.max(0, Math.ceil((this.countdownEnd - now) / 1000))
            : this.status === 'round_end'
              ? Math.max(0, Math.ceil((this.intermissionEnd - now) / 1000))
              : 0;

      const meta: ArenaMeta = {
        arena: this.arenaSize,
        round: this.round,
        playersAlive,
        playersSafe,
        playersTotal: snakeList.length,
        applesLeft,
        applesTotal: allApples.length,
        timeLeft,
        tick: this.tickCount,
        paused: this.paused,
        retryCount: this.retryCount,
        countdown: this.status === 'countdown' ? timeLeft : 0,
        winnerUid: winnerUid ?? null,
        winnerName: winnerName ?? null,
      };

      const session: SessionState = {
        status: this.status,
        round: this.round,
        startedAt: now,
        countdownEnd: this.countdownEnd,
        roundEndAt: this.roundEndAt,
        hostUid: this.hostUid,
        hostHeartbeat: now,
        paused: this.paused,
        message: message || '',
        sessionId: this.sessionId,
      };

      await Promise.all([
        this.backend.write('rooms/current/snakes', this.snakes),
        this.backend.write('rooms/current/apples', this.apples),
        this.backend.write('rooms/current/meta', meta),
        this.backend.write('session', session),
      ]);
    } finally {
      this.writing = false;
    }
  }

  public dispose() {
    this.stopTimer();
    this.unsubs.forEach((u) => u());
    this.unsubs = [];
  }
}
