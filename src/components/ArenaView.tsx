import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  Home,
  Trophy,
  AlertTriangle,
} from 'lucide-react';
import type {
  AppleRecord,
  ArenaMeta,
  Direction,
  GameSettings,
  GraphicsQuality,
  QuestionItem,
  SessionResultRecord,
  SessionState,
  SnakeRecord,
} from '../types';
import { ArenaSceneController, type ArenaCameraMode } from '../arena/arenaScene';
import { pickQuestion } from '../data/soal';
import { FAKTA_PER_TAG, SUMBER_MATERI } from '../data/materi';
import { gameAudio } from '../lib/audio';
import QuizCard from './QuizCard';

interface Props {
  localUid: string;
  session: SessionState;
  meta: ArenaMeta | null;
  snakes: Record<string, SnakeRecord>;
  apples: Record<string, AppleRecord>;
  results: Record<string, SessionResultRecord>;
  settings: GameSettings;
  bankSoal: QuestionItem[];
  quality: GraphicsQuality;
  pingMs: number;
  onSendDir: (dir: Direction) => void;
  onSubmitQuiz: (appleId: string, correct: boolean, tag: QuestionItem['tag']) => void;
  onReturnToCity: () => void;
  onAutoDowngradeQuality: (q: GraphicsQuality) => void;
}

export default function ArenaView({
  localUid,
  session,
  meta,
  snakes,
  apples,
  results,
  settings,
  bankSoal,
  quality,
  pingMs,
  onSendDir,
  onSubmitQuiz,
  onReturnToCity,
  onAutoDowngradeQuality,
}: Props) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const ctrlRef = useRef<ArenaSceneController | null>(null);
  const [camMode, setCamMode] = useState<ArenaCameraMode>('follow');
  const [spectating, setSpectating] = useState(false);
  const [watchUid, setWatchUid] = useState<string | null>(null);
  const [activeQuiz, setActiveQuiz] = useState<{
    appleId: string;
    label: string;
    question: QuestionItem;
  } | null>(null);
  const usedQuestionIds = useRef<Set<string>>(new Set());
  const lastDirSent = useRef<Direction | null>(null);
  const lastCountdownNum = useRef<number>(-1);
  const lastLocalState = useRef<string>('');
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const [hostStale, setHostStale] = useState(false);

  const localSnake = snakes[localUid];
  const aliveSnakes = useMemo(
    () => Object.values(snakes).filter((s) => s.alive && (s.state === 'playing' || s.state === 'quiz')),
    [snakes],
  );
  const sortedResults = useMemo(
    () => Object.values(results).sort((a, b) => a.rank - b.rank),
    [results],
  );

  // Mount Three.js Arena
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const ctrl = new ArenaSceneController(el, localUid, 'follow', quality, onAutoDowngradeQuality);
    ctrlRef.current = ctrl;
    return () => {
      ctrl.dispose();
      ctrlRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [localUid]);

  useEffect(() => {
    ctrlRef.current?.applyQuality(quality);
  }, [quality]);

  useEffect(() => {
    ctrlRef.current?.setCameraMode(camMode);
  }, [camMode]);

  useEffect(() => {
    ctrlRef.current?.setWatchUid(spectating ? watchUid : null);
  }, [spectating, watchUid]);

  // Sync snakes/apples & podium
  useEffect(() => {
    if (!ctrlRef.current) return;
    if (session.status === 'finished') {
      ctrlRef.current.showPodium(sortedResults);
      gameAudio.victory();
    } else {
      ctrlRef.current.hidePodium();
      ctrlRef.current.syncState(meta?.arena || 24, snakes, apples);
    }
  }, [session.status, meta?.arena, snakes, apples, sortedResults]);

  // Reset used question bank when session changes
  useEffect(() => {
    usedQuestionIds.current.clear();
    setSpectating(false);
    setActiveQuiz(null);
  }, [session.sessionId]);

  // Deteksi host terputus (> 6 detik tanpa heartbeat saat sesi berjalan)
  useEffect(() => {
    const t = window.setInterval(() => {
      if (
        (session.status === 'round' || session.status === 'countdown') &&
        session.hostHeartbeat
      ) {
        setHostStale(Date.now() - session.hostHeartbeat > 6500);
      } else {
        setHostStale(false);
      }
    }, 1000);
    return () => clearInterval(t);
  }, [session.status, session.hostHeartbeat]);

  // Efek suara hitung mundur
  useEffect(() => {
    if (session.status === 'countdown' && meta?.timeLeft) {
      if (meta.timeLeft !== lastCountdownNum.current) {
        lastCountdownNum.current = meta.timeLeft;
        gameAudio.countdown(false);
      }
    } else if (session.status === 'round' && lastCountdownNum.current > 0) {
      lastCountdownNum.current = 0;
      gameAudio.countdown(true);
    }
  }, [session.status, meta?.timeLeft]);

  // Efek suara perubahan state lokal & munculkan Kuis Cepat
  useEffect(() => {
    const st = localSnake?.state || '';
    if (st !== lastLocalState.current) {
      if (st === 'safe') gameAudio.eatApple();
      else if (st === 'out') gameAudio.eliminate();
      else if (st === 'quiz' && localSnake?.quizAppleId) {
        gameAudio.eatApple();
        const q = pickQuestion(
          bankSoal,
          localSnake.quizAppleTag || null,
          usedQuestionIds.current,
          settings.difficulty,
        );
        usedQuestionIds.current.add(q.id);
        setActiveQuiz({
          appleId: localSnake.quizAppleId,
          label: localSnake.quizAppleLabel || 'Nutrisi',
          question: q,
        });
      }
      if (st !== 'quiz') setActiveQuiz(null);
      lastLocalState.current = st;
    }
  }, [localSnake?.state, localSnake?.quizAppleId, localSnake?.quizAppleLabel, localSnake?.quizAppleTag, bankSoal, settings.difficulty]);

  const sendDirection = (d: Direction) => {
    if (!localSnake || !localSnake.alive || localSnake.state !== 'playing') return;
    if (lastDirSent.current === d) return;
    lastDirSent.current = d;
    onSendDir(d);
  };

  // Reset lastDirSent on new round
  useEffect(() => {
    lastDirSent.current = null;
  }, [meta?.round]);

  // Kontrol keyboard (Panah / WASD)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (activeQuiz) return;
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        sendDirection('U');
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        sendDirection('D');
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        sendDirection('L');
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        sendDirection('R');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeQuiz, localSnake?.state, localSnake?.alive]);

  const isEliminated =
    Boolean(localSnake) && localSnake.state === 'out' && session.status !== 'finished';
  const isSafe = localSnake?.state === 'safe' && session.status === 'round';
  const isPlaying = localSnake?.state === 'playing' && session.status === 'round';

  const quickFact = useMemo(() => {
    const tag = localSnake?.lastMissedTag || 'nutrien';
    const list = FAKTA_PER_TAG[tag] || FAKTA_PER_TAG.nutrien;
    return list[Math.floor(Math.random() * list.length)];
  }, [localSnake?.lastMissedTag]);

  const myResult = results[localUid];

  return (
    <div
      className="fixed inset-0 z-30 bg-[#142018] select-none touch-none"
      onTouchStart={(e) => {
        if (e.touches.length === 1) {
          touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }
      }}
      onTouchEnd={(e) => {
        if (!touchStart.current || e.changedTouches.length === 0) return;
        const dx = e.changedTouches[0].clientX - touchStart.current.x;
        const dy = e.changedTouches[0].clientY - touchStart.current.y;
        touchStart.current = null;
        if (Math.hypot(dx, dy) < 26) return;
        if (Math.abs(dx) > Math.abs(dy)) sendDirection(dx > 0 ? 'R' : 'L');
        else sendDirection(dy > 0 ? 'D' : 'U');
      }}
    >
      <div ref={mountRef} className="w-full h-full" />

      {/* HUD Atas Arena */}
      {session.status !== 'finished' && (
        <div className="pointer-events-none fixed inset-x-0 top-0 p-2.5 sm:p-3 flex items-start justify-between gap-2">
          <div className="voxel-panel px-3 py-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm font-bold">
            <span className="font-pixel text-[11px] text-[#fde047]">
              RONDE {meta?.round || session.round || 1}
              {meta?.playersTotal === 2 ? ' (FINAL)' : ''}
            </span>
            <span className="text-[#86efac] font-mono-num">
              Hidup: {meta?.playersAlive ?? 0}
            </span>
            <span className="text-[#4ade80] font-mono-num">
              Lolos: {meta?.playersSafe ?? 0}
            </span>
            <span className="text-[#f87171] font-mono-num">
              Apel: {meta?.applesLeft ?? 0}/{meta?.applesTotal ?? 0}
            </span>
            <span className="text-[#7dd3fc] font-mono-num">
              Waktu: {meta?.timeLeft ?? 0}s
            </span>
            {pingMs > 400 && (
              <span className="text-[#fde047] flex items-center gap-1 text-[11px]">
                <AlertTriangle className="w-3.5 h-3.5" /> {pingMs}ms
              </span>
            )}
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCamMode((m) => (m === 'follow' ? 'top' : 'follow'))}
              className="voxel-btn px-3 py-1.5 bg-[#2c3830] text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
            >
              <Camera className="w-3.5 h-3.5" />
              {camMode === 'follow' ? 'Kamera Atas' : 'Kamera Ikuti'}
            </button>
            <button
              type="button"
              onClick={onReturnToCity}
              className="voxel-btn px-3 py-1.5 bg-[#334137] text-white text-xs font-bold flex items-center gap-1"
            >
              <Home className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Kota</span>
            </button>
          </div>
        </div>
      )}

      {/* Peringatan Guru terputus / Jeda */}
      {(hostStale || session.paused) && session.status !== 'finished' && (
        <div className="fixed inset-x-0 top-16 z-40 flex justify-center px-4 pointer-events-none">
          <div className="voxel-panel px-5 py-2.5 bg-[#451a03] border-[#f59e0b] text-[#fde68a] text-xs sm:text-sm font-bold">
            {session.paused
              ? 'Permainan dijeda sementara oleh guru...'
              : 'Guru terputus, menunggu tersambung kembali...'}
          </div>
        </div>
      )}

      {/* Overlay Hitung Mundur */}
      {session.status === 'countdown' && (
        <div className="pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-center bg-black/35">
          <div className="voxel-panel px-6 py-5 text-center space-y-2">
            <div className="text-xs sm:text-sm font-extrabold text-[#bef264]">
              Ronde {meta?.round || 1} — {meta?.playersTotal || 0} pemain, {meta?.applesTotal || 0} apel
              {(meta?.playersTotal || 0) === 2 ? ' (FINAL!)' : ''}
            </div>
            <div className="font-pixel text-5xl sm:text-6xl text-[#fde047]">
              {Math.max(1, meta?.timeLeft || 1)}
            </div>
            <div className="text-xs text-[#d4e2d6]">
              Kejar apel! Gunakan Panah/WASD atau D-Pad kanan.
            </div>
          </div>
        </div>
      )}

      {/* Overlay Jeda Antar Ronde */}
      {session.status === 'round_end' && (
        <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center bg-black/40 p-4">
          <div className="voxel-panel px-6 py-5 text-center space-y-2 max-w-md">
            <div className="font-pixel text-sm text-[#fde047]">RONDE SELESAI</div>
            <p className="text-sm font-bold text-white">
              {session.message || 'Menyiapkan ronde berikutnya...'}
            </p>
            <p className="text-xs text-[#b7c7b9] font-mono-num">
              Ronde berikutnya dalam {meta?.timeLeft ?? 3} detik
            </p>
          </div>
        </div>
      )}

      {/* Banner LOLOS! saat menunggu pemain lain */}
      {isSafe && (
        <div className="pointer-events-none fixed inset-x-0 bottom-5 z-30 flex justify-center px-4">
          <div className="voxel-panel px-6 py-3 bg-[#14331d] border-[#22c55e] text-center">
            <div className="font-pixel text-sm text-[#86efac]">LOLOS!</div>
            <p className="text-xs text-[#dcfce7] mt-1">
              Kamu aman di Ronde {meta?.round || 1}! Saksikan sisa ronde sampai selesai.
            </p>
          </div>
        </div>
      )}

      {/* D-Pad Kontrol HP/Tablet di kanan bawah (tidak menutupi tengah arena) */}
      {isPlaying && !activeQuiz && (
        <div className="fixed right-3 bottom-3 z-30 grid grid-cols-3 gap-1.5 w-36 h-36 sm:w-40 sm:h-40">
          <div />
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              sendDirection('U');
            }}
            className="voxel-btn bg-[#212a24]/90 text-white flex items-center justify-center"
            aria-label="Atas"
          >
            <ChevronUp className="w-7 h-7" />
          </button>
          <div />
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              sendDirection('L');
            }}
            className="voxel-btn bg-[#212a24]/90 text-white flex items-center justify-center"
            aria-label="Kiri"
          >
            <ChevronLeft className="w-7 h-7" />
          </button>
          <div className="bg-[#101612]/50 border border-[#3a4a3f]" />
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              sendDirection('R');
            }}
            className="voxel-btn bg-[#212a24]/90 text-white flex items-center justify-center"
            aria-label="Kanan"
          >
            <ChevronRight className="w-7 h-7" />
          </button>
          <div />
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              sendDirection('D');
            }}
            className="voxel-btn bg-[#212a24]/90 text-white flex items-center justify-center"
            aria-label="Bawah"
          >
            <ChevronDown className="w-7 h-7" />
          </button>
          <div />
        </div>
      )}

      {/* Kuis Cepat Modal */}
      {activeQuiz && (
        <QuizCard
          appleLabel={activeQuiz.label}
          question={activeQuiz.question}
          durationSeconds={settings.quizSeconds || 6}
          onResolve={(ok) => {
            onSubmitQuiz(activeQuiz.appleId, ok, activeQuiz.question.tag);
            setActiveQuiz(null);
          }}
        />
      )}

      {/* Modal GUGUR (Bagian 7.5) */}
      {isEliminated && !spectating && (
        <div className="fixed inset-0 z-40 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-md voxel-panel p-5 space-y-4 text-center">
            <div className="font-pixel text-sm text-[#fca5a5]">
              KAMU GUGUR DI RONDE {localSnake.roundOut || meta?.round || 1}
            </div>
            <div className="grid grid-cols-3 gap-2 bg-[#151c17] border-2 border-[#3a4a3f] p-3 text-xs">
              <div>
                <div className="text-[#9cb09f]">Apel</div>
                <div className="font-mono-num text-lg font-extrabold text-[#f87171]">
                  {localSnake.eaten}
                </div>
              </div>
              <div>
                <div className="text-[#9cb09f]">Kuis Benar</div>
                <div className="font-mono-num text-lg font-extrabold text-[#4ade80]">
                  {localSnake.quizOk || 0}
                </div>
              </div>
              <div>
                <div className="text-[#9cb09f]">Kuis Salah</div>
                <div className="font-mono-num text-lg font-extrabold text-[#fde047]">
                  {localSnake.quizBad || 0}
                </div>
              </div>
            </div>
            <div className="p-3 bg-[#1b2920] border border-[#465a4c] text-left text-xs space-y-1">
              <div className="font-bold text-[#fde047]">
                Fakta Cepat{localSnake.lastMissedLabel ? ` · ${localSnake.lastMissedLabel}` : ''}:
              </div>
              <p className="text-[#dbe7dc] leading-relaxed">{quickFact}</p>
            </div>
            <div className="flex flex-wrap gap-2 justify-center">
              <button
                type="button"
                onClick={() => {
                  setSpectating(true);
                  setCamMode('top');
                }}
                className="voxel-btn px-4 py-2.5 bg-[#0284c7] text-white text-xs font-extrabold flex items-center gap-1.5"
              >
                <Eye className="w-4 h-4" />
                Tonton Pertandingan
              </button>
              <button
                type="button"
                onClick={onReturnToCity}
                className="voxel-btn px-4 py-2.5 bg-[#2e7d32] text-white text-xs font-extrabold flex items-center gap-1.5"
              >
                <Home className="w-4 h-4" />
                Kembali ke Kota
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bar Mode Penonton */}
      {spectating && session.status !== 'finished' && (
        <div className="fixed inset-x-0 bottom-3 z-30 flex justify-center px-3 pointer-events-none">
          <div className="pointer-events-auto voxel-panel px-3 py-2 flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-[#7dd3fc]">Mode Penonton</span>
            <button
              type="button"
              onClick={() => {
                setWatchUid(null);
                setCamMode('top');
              }}
              className={`px-2 py-1 border border-[#101612] font-bold ${
                camMode === 'top' ? 'bg-[#ca8a04] text-[#101612]' : 'bg-[#2c3830] text-white'
              }`}
            >
              Semua Arena
            </button>
            {aliveSnakes.slice(0, 5).map((s) => (
              <button
                key={s.uid}
                type="button"
                onClick={() => {
                  setWatchUid(s.uid);
                  setCamMode('follow');
                }}
                className={`px-2 py-1 border border-[#101612] font-bold ${
                  watchUid === s.uid && camMode === 'follow'
                    ? 'bg-[#2e7d32] text-white'
                    : 'bg-[#2c3830] text-[#dbe7dc]'
                }`}
              >
                {s.name}
              </button>
            ))}
            <button
              type="button"
              onClick={onReturnToCity}
              className="voxel-btn px-3 py-1 bg-[#334137] text-white font-bold"
            >
              Ke Kota
            </button>
          </div>
        </div>
      )}

      {/* Layar Hasil Akhir + Podium 3D */}
      {session.status === 'finished' && (
        <div className="fixed inset-x-0 bottom-3 z-40 px-3 flex justify-center pointer-events-none">
          <div className="pointer-events-auto w-full max-w-3xl voxel-panel p-4 space-y-3 max-h-[50vh] overflow-y-auto voxel-scroll">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-[#fde047]" />
                <h2 className="font-pixel text-xs sm:text-sm text-[#fde047]">
                  HASIL SESI · JUARA: {sortedResults[0]?.name || '-'}
                </h2>
              </div>
              <button
                type="button"
                onClick={onReturnToCity}
                className="voxel-btn px-4 py-2 bg-[#2e7d32] text-white text-xs font-extrabold"
              >
                Kembali ke Kota Nutrisi
              </button>
            </div>

            {myResult && (
              <div className="p-2.5 bg-[#172b1d] border border-[#4ade80] text-xs text-[#dcfce7] flex flex-wrap gap-x-4 gap-y-1">
                <span>Peringkat kamu: <strong className="font-mono-num text-[#fde047]">#{myResult.rank}</strong></span>
                <span>Apel: <strong className="font-mono-num">{myResult.apples}</strong></span>
                <span>Kuis: <strong className="font-mono-num">{myResult.quizOk} benar / {myResult.quizBad} salah</strong></span>
                <span>Skor: <strong className="font-mono-num">{myResult.score}</strong></span>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="text-[#9cb09f] border-b border-[#36493b]">
                  <tr>
                    <th className="py-1.5 pr-2">#</th>
                    <th className="py-1.5 pr-2">Pemain</th>
                    <th className="py-1.5 pr-2 font-mono-num">Ronde</th>
                    <th className="py-1.5 pr-2 font-mono-num">Apel</th>
                    <th className="py-1.5 font-mono-num">Kuis</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2a362e]">
                  {sortedResults.slice(0, 12).map((r) => (
                    <tr key={r.uid} className={r.uid === localUid ? 'text-[#fde047] font-bold' : 'text-[#e4ece5]'}>
                      <td className="py-1.5 pr-2 font-mono-num">{r.rank}</td>
                      <td className="py-1.5 pr-2">{r.name}</td>
                      <td className="py-1.5 pr-2 font-mono-num">{r.roundOut}</td>
                      <td className="py-1.5 pr-2 font-mono-num">{r.apples}</td>
                      <td className="py-1.5 font-mono-num">{r.quizOk}/{r.quizOk + r.quizBad}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="text-[10px] text-[#9cb09f] border-t border-[#324036] pt-1.5">
              Sumber materi: {SUMBER_MATERI[0]}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
