import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bot,
  Download,
  Lock,
  Monitor,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Square,
  Trash2,
  Unlock,
  UserX,
  AlertTriangle,
  Minimize2,
} from 'lucide-react';
import type {
  AppleRecord,
  ArenaMeta,
  GameSettings,
  GraphicsQuality,
  LobbyEntry,
  SessionResultRecord,
  SessionState,
  SnakeRecord,
} from '../types';
import type { BackendAdapter } from '../lib/backend';
import { createInitialAvatarDataUrl } from '../lib/backend';
import { ArenaHostController } from '../arena/hostLoop';
import { ArenaSceneController } from '../arena/arenaScene';
import { BOT_NAMES } from '../arena/botAI';
import { DEFAULT_SKIN, SKIN_PRESETS } from '../lib/auth';
import { downloadSessionResultsCsv } from '../lib/csv';
import { gameAudio } from '../lib/audio';

interface Props {
  backend: BackendAdapter;
  hostUid: string;
  session: SessionState;
  lobby: Record<string, LobbyEntry>;
  meta: ArenaMeta | null;
  snakes: Record<string, SnakeRecord>;
  apples: Record<string, AppleRecord>;
  results: Record<string, SessionResultRecord>;
  settings: GameSettings;
  quality: GraphicsQuality;
  onUpdateSettings: (s: GameSettings) => Promise<void>;
  onBackToWeb: () => void;
}

export default function TeacherRoom({
  backend,
  hostUid,
  session,
  lobby,
  meta,
  snakes,
  apples,
  results,
  settings,
  quality,
  onUpdateSettings,
  onBackToWeb,
}: Props) {
  const hostRef = useRef<ArenaHostController | null>(null);
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<ArenaSceneController | null>(null);
  const [projectorMode, setProjectorMode] = useState(false);
  const [botAddCount, setBotAddCount] = useState(4);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const lobbyList = useMemo(
    () => Object.values(lobby).sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0)),
    [lobby],
  );
  const snakeList = useMemo(
    () => Object.values(snakes).sort((a, b) => (b.score || 0) - (a.score || 0)),
    [snakes],
  );
  const resultList = useMemo(
    () => Object.values(results).sort((a, b) => a.rank - b.rank),
    [results],
  );

  // Inisialisasi Host Engine (otoritas 10 Hz)
  useEffect(() => {
    const host = new ArenaHostController(backend, hostUid, settings);
    hostRef.current = host;
    return () => {
      host.dispose();
      hostRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [backend, hostUid]);

  useEffect(() => {
    hostRef.current?.updateSettings(settings);
  }, [settings]);

  // Mount 3D Arena top-down preview / projector canvas
  useEffect(() => {
    const el = canvasWrapRef.current;
    if (!el) return;
    const sc = new ArenaSceneController(el, '__host__', 'top', quality);
    sceneRef.current = sc;
    return () => {
      sc.dispose();
      sceneRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!sceneRef.current) return;
    if (session.status === 'finished') {
      sceneRef.current.showPodium(resultList);
    } else {
      sceneRef.current.hidePodium();
      sceneRef.current.syncState(meta?.arena || 24, snakes, apples);
    }
  }, [session.status, meta?.arena, snakes, apples, resultList]);

  // Trigger resize when toggling projector mode
  useEffect(() => {
    const t = setTimeout(() => window.dispatchEvent(new Event('resize')), 60);
    return () => clearTimeout(t);
  }, [projectorMode]);

  const handleOpenOrLockLobby = async (next: 'lobby_open' | 'lobby_lock') => {
    await backend.update('session', {
      status: next,
      hostUid,
      hostHeartbeat: Date.now(),
    });
    gameAudio.click();
  };

  const handleAddBots = async () => {
    const existingBots = lobbyList.filter((e) => e.isBot).length;
    const canAdd = Math.max(0, Math.min(botAddCount, 20 - existingBots));
    if (canAdd <= 0) {
      setErrorMsg('Maksimal 20 bot per sesi.');
      return;
    }
    setErrorMsg(null);
    const patch: Record<string, LobbyEntry> = {};
    for (let i = 0; i < canAdd; i++) {
      const idx = existingBots + i;
      const uid = `bot_${Date.now()}_${idx}`;
      const name = BOT_NAMES[idx % BOT_NAMES.length];
      const shirt = SKIN_PRESETS.shirts[idx % SKIN_PRESETS.shirts.length];
      patch[uid] = {
        uid,
        name,
        fullName: `${name} [BOT]`,
        photo: createInitialAvatarDataUrl(name, shirt),
        ready: true,
        joinedAt: Date.now() + i,
        isBot: true,
        skin: { ...DEFAULT_SKIN, shirt },
      };
    }
    await backend.update('lobby', patch);
    if (session.status === 'idle') {
      await handleOpenOrLockLobby('lobby_open');
    }
    gameAudio.click();
  };

  const handleClearBots = async () => {
    for (const e of lobbyList) {
      if (e.isBot) await backend.remove(`lobby/${e.uid}`);
    }
    gameAudio.click();
  };

  const handleKick = async (uid: string) => {
    await backend.remove(`lobby/${uid}`);
    gameAudio.click();
  };

  const handleStartGame = async () => {
    if (lobbyList.length < 3) {
      setErrorMsg('Minimal 3 pemain siap (termasuk bot) untuk memulai!');
      return;
    }
    setErrorMsg(null);
    try {
      await hostRef.current?.startSession(lobbyList);
      gameAudio.countdown(true);
    } catch (err) {
      setErrorMsg((err as Error).message);
    }
  };

  const isLive =
    session.status === 'countdown' ||
    session.status === 'round' ||
    session.status === 'round_end';

  return (
    <div className="w-full h-full bg-[#111a14] text-white flex flex-col overflow-hidden">
      {/* Header (disembunyikan saat Mode Layar Kelas / Proyektor penuh) */}
      {!projectorMode && (
        <header className="bg-[#1b271f] border-b-2 border-[#101612] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToWeb}
              className="voxel-btn px-3 py-1.5 bg-[#334137] text-xs font-bold flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Web Guru
            </button>
            <div>
              <h1 className="font-pixel text-xs text-[#fde047]">RUANG GURU · HOST</h1>
              <div className="text-[11px] text-[#9cb09f]">
                Status: <strong className="text-[#bef264] uppercase">{session.status}</strong> ·{' '}
                Lobby: <strong className="font-mono-num text-white">{lobbyList.length}</strong>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setProjectorMode(true)}
              className="voxel-btn px-3.5 py-1.5 bg-[#0284c7] text-white text-xs font-extrabold flex items-center gap-1.5"
            >
              <Monitor className="w-3.5 h-3.5" /> Mode Layar Kelas
            </button>
            {resultList.length > 0 && (
              <button
                type="button"
                onClick={() => downloadSessionResultsCsv(resultList)}
                className="voxel-btn px-3.5 py-1.5 bg-[#2e7d32] text-white text-xs font-extrabold flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" /> Unduh CSV
              </button>
            )}
          </div>
        </header>
      )}

      {/* Body utama */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden relative">
        {/* Panel Kiri: Kontrol Host & Lobby */}
        {!projectorMode && (
          <aside className="w-full lg:w-96 bg-[#17211b] border-b-2 lg:border-b-0 lg:border-r-2 border-[#101612] p-3.5 overflow-y-auto voxel-scroll space-y-4 shrink-0">
            {errorMsg && (
              <div className="p-2.5 bg-[#3b1515] border-2 border-[#ef4444] text-xs text-[#fecaca]">
                {errorMsg}
              </div>
            )}

            {/* Kontrol Sesi */}
            <div className="space-y-2">
              <div className="text-xs font-extrabold text-[#fde047]">Kontrol Permainan</div>

              {!isLive && session.status !== 'finished' && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenOrLockLobby('lobby_open')}
                      className={`voxel-btn py-2 px-2 text-xs font-bold flex items-center justify-center gap-1 ${
                        session.status === 'lobby_open'
                          ? 'bg-[#2e7d32] text-white'
                          : 'bg-[#2c3830] text-[#d4e2d6]'
                      }`}
                    >
                      <Unlock className="w-3.5 h-3.5" /> Buka Lobby
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenOrLockLobby('lobby_lock')}
                      className={`voxel-btn py-2 px-2 text-xs font-bold flex items-center justify-center gap-1 ${
                        session.status === 'lobby_lock'
                          ? 'bg-[#d97706] text-white'
                          : 'bg-[#2c3830] text-[#d4e2d6]'
                      }`}
                    >
                      <Lock className="w-3.5 h-3.5" /> Kunci Lobby
                    </button>
                  </div>

                  {lobbyList.length < 3 && (
                    <div className="p-2.5 bg-[#3f2c12] border border-[#f59e0b] text-[11px] text-[#fde68a] flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>
                        Pemain kurang dari 3 ({lobbyList.length}/3). Tunggu siswa masuk atau tambah
                        Bot untuk uji coba.
                      </span>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={lobbyList.length < 3}
                    onClick={handleStartGame}
                    className="voxel-btn w-full py-3.5 bg-[#4d7c0f] text-white font-extrabold text-sm flex items-center justify-center gap-2"
                  >
                    <Play className="w-4 h-4" /> MULAI GAME BERSAMA ({lobbyList.length})
                  </button>
                </>
              )}

              {isLive && (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => hostRef.current?.togglePause()}
                      className="voxel-btn py-2.5 bg-[#ca8a04] text-[#101612] text-xs font-extrabold flex items-center justify-center gap-1"
                    >
                      {session.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                      {session.paused ? 'Lanjut' : 'Jeda'}
                    </button>
                    <button
                      type="button"
                      onClick={() => hostRef.current?.skipRound()}
                      className="voxel-btn py-2.5 bg-[#0284c7] text-white text-xs font-extrabold flex items-center justify-center gap-1"
                    >
                      <SkipForward className="w-3.5 h-3.5" /> Lewati Ronde
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => hostRef.current?.endSessionNow()}
                    className="voxel-btn w-full py-2 bg-[#b91c1c] text-white text-xs font-extrabold flex items-center justify-center gap-1"
                  >
                    <Square className="w-3.5 h-3.5" /> Akhiri Sesi & Umumkan Juara
                  </button>
                </div>
              )}

              {session.status === 'finished' && (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => downloadSessionResultsCsv(resultList)}
                    className="voxel-btn w-full py-2.5 bg-[#2e7d32] text-white text-xs font-extrabold flex items-center justify-center gap-1.5"
                  >
                    <Download className="w-4 h-4" /> Unduh Hasil Nilai (CSV)
                  </button>
                  <button
                    type="button"
                    onClick={() => hostRef.current?.resetToIdle()}
                    className="voxel-btn w-full py-2.5 bg-[#ca8a04] text-[#101612] text-xs font-extrabold flex items-center justify-center gap-1.5"
                  >
                    <RotateCcw className="w-4 h-4" /> Sesi Baru (Reset ke Kota)
                  </button>
                </div>
              )}

              {/* Slider kecepatan live */}
              <div className="p-2.5 bg-[#121a15] border border-[#324036] space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#c7d6c9]">Kecepatan Cacing</span>
                  <span className="font-mono-num font-bold text-[#fde047]">
                    {settings.speed} sel/dtk
                  </span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={12}
                  value={settings.speed}
                  onChange={(e) =>
                    onUpdateSettings({ ...settings, speed: Number(e.target.value) })
                  }
                  className="w-full accent-[#84cc16]"
                />
              </div>
            </div>

            {/* Fitur Tambah Bot (1-20) */}
            {!isLive && (
              <div className="space-y-2 pt-2 border-t border-[#324036]">
                <div className="text-xs font-extrabold text-[#7dd3fc] flex items-center gap-1.5">
                  <Bot className="w-4 h-4" /> Pemain Bot (Uji Coba · Tidak masuk CSV)
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={botAddCount}
                    onChange={(e) =>
                      setBotAddCount(Math.max(1, Math.min(20, Number(e.target.value) || 1)))
                    }
                    className="w-16 px-2 py-1.5 bg-[#101612] border-2 border-[#465a4c] text-xs font-mono-num text-white"
                  />
                  <button
                    type="button"
                    onClick={handleAddBots}
                    className="voxel-btn flex-1 py-1.5 bg-[#0284c7] text-white text-xs font-bold"
                  >
                    + Tambah Bot
                  </button>
                  <button
                    type="button"
                    onClick={handleClearBots}
                    className="voxel-btn p-1.5 bg-[#3b1515] text-[#fca5a5]"
                    title="Hapus semua bot"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Daftar Pemain di Lobby / Arena */}
            <div className="space-y-2 pt-2 border-t border-[#324036]">
              <div className="text-xs font-extrabold text-white">
                {isLive
                  ? `Status Pemain Ronde ${meta?.round || 1} (${snakeList.length})`
                  : `Daftar Pemain Siap di Lobby (${lobbyList.length})`}
              </div>
              <div className="space-y-1.5 max-h-60 overflow-y-auto voxel-scroll pr-1">
                {isLive
                  ? snakeList.map((s) => (
                      <div
                        key={s.uid}
                        className="px-2.5 py-1.5 bg-[#121a15] border border-[#324036] flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-3 h-3 shrink-0 border border-black"
                            style={{ backgroundColor: s.color }}
                          />
                          <span className="truncate font-semibold">{s.name}</span>
                        </div>
                        <span
                          className={`font-mono-num font-bold text-[11px] shrink-0 ${
                            s.state === 'safe'
                              ? 'text-[#4ade80]'
                              : s.state === 'quiz'
                                ? 'text-[#fde047]'
                                : s.state === 'out'
                                  ? 'text-[#f87171]'
                                  : 'text-[#7dd3fc]'
                          }`}
                        >
                          {s.state === 'safe'
                            ? 'LOLOS'
                            : s.state === 'quiz'
                              ? 'KUIS'
                              : s.state === 'out'
                                ? 'GUGUR'
                                : 'MAIN'}
                        </span>
                      </div>
                    ))
                  : lobbyList.map((p) => (
                      <div
                        key={p.uid}
                        className="px-2.5 py-1.5 bg-[#121a15] border border-[#324036] flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <img
                            src={p.photo}
                            alt={p.name}
                            referrerPolicy="no-referrer"
                            className="w-6 h-6 border border-[#101612] object-cover shrink-0"
                          />
                          <span className="truncate font-semibold">
                            {p.name}
                            {p.isBot && (
                              <span className="ml-1 text-[10px] text-[#7dd3fc]">[BOT]</span>
                            )}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleKick(p.uid)}
                          className="text-[#f87171] hover:text-white p-1"
                          title="Keluarkan dari lobby"
                        >
                          <UserX className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
              </div>
            </div>
          </aside>
        )}

        {/* Viewport 3D Arena (Proyektor / Monitor Guru) */}
        <div className="flex-1 relative min-h-[300px] bg-[#0e1912]">
          <div ref={canvasWrapRef} className="w-full h-full" />

          {/* Overlay Papan Skor Besar (terutama saat Mode Layar Kelas / Proyektor) */}
          <div className="pointer-events-none absolute inset-x-0 top-0 p-3 sm:p-4 flex items-start justify-between gap-3">
            <div
              className={`voxel-panel px-4 py-2.5 flex flex-wrap items-center gap-x-5 gap-y-1 ${
                projectorMode ? 'text-base sm:text-xl' : 'text-xs sm:text-sm'
              } font-extrabold`}
            >
              <span className="font-pixel text-[#fde047]">
                {session.status === 'finished'
                  ? `JUARA: ${resultList[0]?.name || '-'}`
                  : isLive
                    ? `RONDE ${meta?.round || 1}${meta?.playersTotal === 2 ? ' · FINAL' : ''}`
                    : `LOBBY · ${lobbyList.length} SIAP`}
              </span>
              {isLive && (
                <>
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
                    Waktu: {meta?.timeLeft ?? 0} dtk
                  </span>
                </>
              )}
            </div>

            {projectorMode && (
              <button
                type="button"
                onClick={() => setProjectorMode(false)}
                className="pointer-events-auto voxel-btn px-3.5 py-2 bg-[#212a24] text-white text-xs font-extrabold flex items-center gap-1.5"
              >
                <Minimize2 className="w-4 h-4" /> Keluar Layar Kelas
              </button>
            )}
          </div>

          {/* Sidebar Skor Ringkas di Mode Proyektor */}
          {projectorMode && isLive && (
            <div className="pointer-events-none absolute right-4 top-20 voxel-panel p-3 w-56 space-y-1.5">
              <div className="text-xs font-extrabold text-[#fde047] border-b border-[#36493b] pb-1">
                PAPAN STATUS
              </div>
              {snakeList.slice(0, 14).map((s) => (
                <div key={s.uid} className="flex justify-between text-xs font-bold">
                  <span className="truncate pr-2" style={{ color: s.state === 'out' ? '#9ca3af' : '#ffffff' }}>
                    {s.name}
                  </span>
                  <span
                    className={
                      s.state === 'safe'
                        ? 'text-[#4ade80]'
                        : s.state === 'out'
                          ? 'text-[#f87171]'
                          : 'text-[#fde047]'
                    }
                  >
                    {s.state === 'safe' ? 'LOLOS' : s.state === 'out' ? 'GUGUR' : s.state === 'quiz' ? 'KUIS' : 'MAIN'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
