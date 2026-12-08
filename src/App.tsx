import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AppleRecord,
  ArenaMeta,
  AuthUser,
  AvatarSkin,
  BuildingInfo,
  CityPresence,
  ClientPreferences,
  Direction,
  EmoteType,
  GameSettings,
  GraphicsQuality,
  LearningObjective,
  LobbyEntry,
  PlayerRecord,
  QuestionItem,
  QuestionTag,
  SessionResultRecord,
  SessionState,
  SnakeRecord,
} from './types';
import {
  DEFAULT_PASSWORD_HASHES,
  DEFAULT_SETTINGS,
  getBackend,
} from './lib/backend';
import {
  countCompletedMissions,
  DEFAULT_SKIN,
  ensurePlayerRecord,
  getDisplayName,
  updatePlayerRole,
} from './lib/auth';
import { DEFAULT_OBJECTIVES } from './data/materi';
import { BANK_SOAL_DEFAULT } from './data/soal';
import { gameAudio } from './lib/audio';
import { CitySceneController } from './world/cityScene';
import { drawCityMinimap } from './world/minimap';

import LoginPage from './components/LoginPage';
import RolePicker from './components/RolePicker';
import ObjectivesBoard from './components/ObjectivesBoard';
import CityHUD from './components/CityHUD';
import DialogBox from './components/DialogBox';
import PassportModal from './components/PassportModal';
import CharacterModal from './components/CharacterModal';
import SettingsModal from './components/SettingsModal';
import MissionRunner from './components/MissionRunner';
import RotateOverlay from './components/RotateOverlay';
import LobbyScreen from './components/LobbyScreen';
import ArenaView from './components/ArenaView';
import TeacherWeb from './components/TeacherWeb';
import TeacherRoom from './components/TeacherRoom';

type AppScreen =
  | 'loading'
  | 'login'
  | 'role'
  | 'city'
  | 'rotate'
  | 'lobby'
  | 'arena'
  | 'teacher_web'
  | 'teacher_room';

const PREFS_KEY = 'cp_client_prefs_v2';

function loadPrefs(): ClientPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) return { quality: 'medium', muted: false, musicOn: true, largeText: false, highContrast: false, ...JSON.parse(raw) };
  } catch {
    // ignore
  }
  return {
    quality: 'medium',
    muted: false,
    musicOn: true,
    largeText: false,
    highContrast: false,
  };
}

export default function App() {
  const backend = useMemo(() => getBackend(), []);

  const [screen, setScreen] = useState<AppScreen>('loading');
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [player, setPlayer] = useState<PlayerRecord | null>(null);
  const [loginNotice, setLoginNotice] = useState<string | null>(null);

  // Shared realtime database state
  const [settings, setSettings] = useState<GameSettings>(DEFAULT_SETTINGS);
  const [passwordHashes, setPasswordHashes] = useState(DEFAULT_PASSWORD_HASHES);
  const [objectives, setObjectives] = useState<LearningObjective[]>(DEFAULT_OBJECTIVES);
  const [bankSoal, setBankSoal] = useState<QuestionItem[]>(BANK_SOAL_DEFAULT);
  const [session, setSession] = useState<SessionState>({
    status: 'idle',
    round: 0,
    startedAt: 0,
    hostUid: '',
  });
  const [allPlayers, setAllPlayers] = useState<Record<string, PlayerRecord>>({});
  const [presence, setPresence] = useState<Record<string, CityPresence>>({});
  const [lobby, setLobby] = useState<Record<string, LobbyEntry>>({});
  const [snakes, setSnakes] = useState<Record<string, SnakeRecord>>({});
  const [apples, setApples] = useState<Record<string, AppleRecord>>({});
  const [meta, setMeta] = useState<ArenaMeta | null>(null);
  const [results, setResults] = useState<Record<string, SessionResultRecord>>({});

  // Local UI state
  const [prefs, setPrefs] = useState<ClientPreferences>(loadPrefs);
  const [pingMs, setPingMs] = useState(24);
  const [showObjectives, setShowObjectives] = useState(false);
  const [showPassport, setShowPassport] = useState(false);
  const [showCharacter, setShowCharacter] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [nearbyBuilding, setNearbyBuilding] = useState<BuildingInfo | null>(null);
  const [dialogBuilding, setDialogBuilding] = useState<BuildingInfo | null>(null);
  const [activeMissionId, setActiveMissionId] = useState<string | null>(null);
  const [inArenaOverrideOut, setInArenaOverrideOut] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Refs for stable WebGL & callbacks
  const cityMountRef = useRef<HTMLDivElement | null>(null);
  const cityCtrlRef = useRef<CitySceneController | null>(null);
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const nearbyRef = useRef<BuildingInfo | null>(null);
  const playerRef = useRef<PlayerRecord | null>(null);
  const presenceRef = useRef<Record<string, CityPresence>>({});
  const lastEmoteRef = useRef<{ emote: EmoteType | null; at: number }>({ emote: null, at: 0 });
  const settingsRef = useRef<GameSettings>(settings);

  playerRef.current = player;
  presenceRef.current = presence;
  nearbyRef.current = nearbyBuilding;
  settingsRef.current = settings;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3200);
  }, []);

  // Apply client accessibility & audio preferences
  useEffect(() => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // ignore
    }
    gameAudio.setMuted(prefs.muted);
    gameAudio.setMusicOn(prefs.musicOn);
    document.documentElement.classList.toggle('text-scale-lg', prefs.largeText);
    document.documentElement.classList.toggle('high-contrast', prefs.highContrast);
    cityCtrlRef.current?.applyQuality(prefs.quality);
  }, [prefs]);

  // Chiptune background music when in city / lobby / arena
  useEffect(() => {
    const activePlay = screen === 'city' || screen === 'lobby' || screen === 'arena';
    if (activePlay && !prefs.muted && prefs.musicOn) {
      gameAudio.startMusic(screen === 'arena' ? 210 : 280);
    } else {
      gameAudio.stopMusic();
    }
    return () => {
      gameAudio.stopMusic();
    };
  }, [screen, prefs.muted, prefs.musicOn]);

  // Auth listener
  useEffect(() => {
    return backend.onAuthChange(async (u) => {
      if (!u) {
        setAuthUser(null);
        setPlayer(null);
        setScreen('login');
        return;
      }
      setAuthUser(u);
      try {
        const rec = await ensurePlayerRecord(backend, u);
        setPlayer(rec);
        setScreen('role');
      } catch (err) {
        console.error('Gagal memuat profil pemain:', err);
        setLoginNotice('Profil tersimpan lokal sementara. Periksa aturan database Firebase bila perlu.');
        setPlayer({
          uid: u.uid,
          name: u.name,
          email: u.email,
          photo: u.photo,
          role: null,
          skin: DEFAULT_SKIN,
          xp: 0,
          progress: {},
          activeSessionToken: u.sessionToken,
        });
        setScreen('role');
      }
    });
  }, [backend]);

  // Core realtime subscriptions when logged in
  useEffect(() => {
    if (!authUser) return;
    const unsubs = [
      backend.subscribe<GameSettings>('config/settings', (val) => {
        if (val) setSettings({ ...DEFAULT_SETTINGS, ...val });
      }),
      backend.subscribe<{ webGuru?: string; ruangGuru?: string }>('config/passwordHashes', (val) => {
        if (val) {
          setPasswordHashes({
            webGuru: val.webGuru || DEFAULT_PASSWORD_HASHES.webGuru,
            ruangGuru: val.ruangGuru || DEFAULT_PASSWORD_HASHES.ruangGuru,
          });
        }
      }),
      backend.subscribe<LearningObjective[]>('config/materi/objectives', (val) => {
        if (Array.isArray(val) && val.length > 0) setObjectives(val);
      }),
      backend.subscribe<QuestionItem[]>('config/soal', (val) => {
        if (Array.isArray(val) && val.length > 0) setBankSoal(val);
      }),
      backend.subscribe<SessionState>('session', (val) => {
        if (val) setSession(val);
        else setSession({ status: 'idle', round: 0, startedAt: 0, hostUid: '' });
      }),
      backend.subscribe<Record<string, PlayerRecord>>('players', (val) => {
        setAllPlayers(val || {});
        const mine = val?.[authUser.uid];
        if (mine) {
          // Cegah login ganda di dua perangkat (Bagian 15): sesi terbaru menggantikan yang lama
          if (
            mine.activeSessionToken &&
            mine.activeSessionToken !== authUser.sessionToken
          ) {
            setLoginNotice('Akun kamu masuk dari perangkat/tab lain. Sesi ini dikeluarkan otomatis.');
            backend.signOut().catch(() => {});
            return;
          }
          setPlayer(mine);
        }
      }),
      backend.subscribe<Record<string, CityPresence>>('city/presence', (val) => {
        setPresence(val || {});
      }),
      backend.subscribe<Record<string, LobbyEntry>>('lobby', (val) => {
        setLobby(val || {});
      }),
      backend.subscribe<Record<string, SnakeRecord>>('rooms/current/snakes', (val) => {
        setSnakes(val || {});
      }),
      backend.subscribe<Record<string, AppleRecord>>('rooms/current/apples', (val) => {
        setApples(val || {});
      }),
      backend.subscribe<ArenaMeta>('rooms/current/meta', (val) => {
        setMeta(val || null);
      }),
      backend.subscribe<Record<string, SessionResultRecord>>('rooms/current/results', (val) => {
        setResults(val || {});
      }),
    ];
    return () => unsubs.forEach((u) => u());
  }, [backend, authUser]);

  // Measure ping periodically
  useEffect(() => {
    if (!authUser) return;
    let alive = true;
    const run = async () => {
      const ms = await backend.measurePing();
      if (alive) setPingMs(ms);
    };
    run();
    const t = window.setInterval(run, 10_000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [backend, authUser]);

  // Reset return-to-city override when new session starts
  useEffect(() => {
    setInArenaOverrideOut(false);
  }, [session.sessionId]);

  // Auto-transition students based on /session/status (single source of truth - Bagian 4)
  useEffect(() => {
    if (!authUser) return;
    const isTeacherScreen = screen === 'teacher_web' || screen === 'teacher_room';
    if (isTeacherScreen || screen === 'login' || screen === 'role' || screen === 'loading') return;

    const isInLobby = Boolean(lobby[authUser.uid]);
    const isInRound = Boolean(snakes[authUser.uid]);
    const isArenaActive =
      session.status === 'countdown' ||
      session.status === 'round' ||
      session.status === 'round_end' ||
      session.status === 'finished';

    if (screen === 'lobby' && isArenaActive && (isInRound || isInLobby)) {
      setScreen('arena');
      return;
    }

    if (screen === 'lobby' && session.status === 'idle') {
      setScreen('city');
      return;
    }

    // Reconnect mid-round jika siswa refresh (Bagian 17)
    if (screen === 'city' && isArenaActive && isInRound && !inArenaOverrideOut && session.status !== 'finished') {
      setScreen('arena');
      return;
    }

    if (screen === 'arena' && session.status === 'idle') {
      setScreen('city');
    }
  }, [authUser, screen, session.status, lobby, snakes, inArenaOverrideOut]);

  // Presence onDisconnect cleanup
  useEffect(() => {
    if (!authUser || screen !== 'city') return;
    const cancel = backend.onDisconnectRemove(`city/presence/${authUser.uid}`);
    return () => {
      cancel();
      backend.remove(`city/presence/${authUser.uid}`).catch(() => {});
    };
  }, [backend, authUser, screen]);

  // Lobby onDisconnect cleanup
  useEffect(() => {
    if (!authUser || screen !== 'lobby') return;
    const cancel = backend.onDisconnectRemove(`lobby/${authUser.uid}`);
    return () => {
      cancel();
    };
  }, [backend, authUser, screen]);

  const missionsDone = countCompletedMissions(player);
  const displayName = getDisplayName(player?.name || authUser?.name || 'Pemain', settings.fullName);

  // Mount & manage 3D City Scene when screen === 'city'
  useEffect(() => {
    if (screen !== 'city' || !authUser) return;
    const el = cityMountRef.current;
    if (!el) return;

    const p = playerRef.current;
    const ctrl = new CitySceneController(
      el,
      getDisplayName(p?.name || authUser.name, settingsRef.current.fullName),
      p?.skin || DEFAULT_SKIN,
      prefs.quality,
      {
        onNearbyBuilding: (b) => setNearbyBuilding(b),
        onPresenceTick: (pos) => {
          const curP = playerRef.current;
          const payload: CityPresence = {
            uid: authUser.uid,
            x: pos.x,
            y: pos.y,
            z: pos.z,
            rotY: pos.rotY,
            anim: pos.anim,
            name: getDisplayName(curP?.name || authUser.name, settingsRef.current.fullName),
            skin: curP?.skin || DEFAULT_SKIN,
            emote: lastEmoteRef.current.emote,
            emoteAt: lastEmoteRef.current.at,
            zone: 'city',
            updatedAt: Date.now(),
          };
          backend.write(`city/presence/${authUser.uid}`, payload).catch(() => {});
        },
        onInteractKey: () => {
          if (nearbyRef.current) {
            setDialogBuilding(nearbyRef.current);
          }
        },
        onAutoDowngradeQuality: (next) => {
          setPrefs((prev) => ({ ...prev, quality: next }));
          showToast(`FPS rendah terdeteksi — kualitas grafik otomatis diturunkan ke ${next.toUpperCase()}.`);
        },
        onMinimapTick: (x, z, rotY) => {
          const canvas = minimapRef.current;
          if (!canvas) return;
          const others = Object.values(presenceRef.current).filter(
            (o) => o && o.uid !== authUser.uid && Date.now() - (o.updatedAt || 0) < 20_000,
          );
          drawCityMinimap(canvas, x, z, rotY, others, playerRef.current?.progress || {});
        },
      },
    );
    cityCtrlRef.current = ctrl;

    return () => {
      ctrl.dispose();
      cityCtrlRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, authUser?.uid]);

  // Sync remote players into 3D city
  useEffect(() => {
    if (screen !== 'city' || !authUser) return;
    cityCtrlRef.current?.syncRemotePlayers(Object.values(presence), authUser.uid);
  }, [screen, authUser, presence]);

  // Update Gedung Ular door status sprite
  useEffect(() => {
    if (screen !== 'city') return;
    cityCtrlRef.current?.updateArenaDoorStatus(session.status, missionsDone, settings.minMisi);
  }, [screen, session.status, missionsDone, settings.minMisi]);

  // Sync local skin live
  useEffect(() => {
    if (player?.skin) {
      cityCtrlRef.current?.setLocalSkin(player.skin);
    }
  }, [player?.skin]);

  const handleSignIn = async (demoOptions?: { name?: string; email?: string }) => {
    setLoginNotice(null);
    await backend.signInWithGoogle(demoOptions);
  };

  const handleSignOut = async () => {
    if (authUser) {
      await backend.remove(`city/presence/${authUser.uid}`).catch(() => {});
      await backend.remove(`lobby/${authUser.uid}`).catch(() => {});
    }
    await backend.signOut();
    setScreen('login');
  };

  const handlePickStudent = async () => {
    if (!authUser) return;
    await updatePlayerRole(backend, authUser.uid, 'student', authUser.email);
    setScreen('city');
    if (!player?.seenObjectives) {
      setShowObjectives(true);
    }
  };

  const handlePickTeacher = async () => {
    if (!authUser) return;
    await updatePlayerRole(backend, authUser.uid, 'teacher', authUser.email);
    setScreen('teacher_web');
  };

  const handleFinishMission = async (
    missionId: string,
    score: number,
    passed: boolean,
    xpEarned: number,
  ) => {
    if (!authUser || !player) return;
    const prev = player.progress?.[missionId];
    const nextProg = {
      done: Boolean(prev?.done || passed),
      score: Math.max(prev?.score || 0, score),
      attempts: (prev?.attempts || 0) + 1,
      finishedAt: Date.now(),
    };
    const nextXp = (player.xp || 0) + xpEarned;
    const updatedProgress = { ...(player.progress || {}), [missionId]: nextProg };
    setPlayer({ ...player, xp: nextXp, progress: updatedProgress });
    await backend.update(`players/${authUser.uid}`, {
      xp: nextXp,
      progress: updatedProgress,
      lastSeen: Date.now(),
    });
  };

  const handleUpdateSkin = async (skin: AvatarSkin) => {
    if (!authUser || !player) return;
    setPlayer({ ...player, skin });
    cityCtrlRef.current?.setLocalSkin(skin);
    await backend.update(`players/${authUser.uid}`, { skin });
  };

  const handleEnterGedungAttempt = async () => {
    if (!authUser) return;
    // Validasi juga di sisi data, bukan hanya UI (Bagian 17)
    const freshPlayer = (await backend.read<PlayerRecord>(`players/${authUser.uid}`)) || player;
    const freshDone = countCompletedMissions(freshPlayer);
    const freshSession = (await backend.read<SessionState>('session')) || session;

    if (freshSession.status !== 'lobby_open') {
      showToast(
        freshSession.status === 'idle'
          ? 'Gedung Ular belum dibuka guru.'
          : 'Lobby sedang dikunci / permainan berlangsung. Tunggu sesi berikutnya.',
      );
      return;
    }
    if (freshDone < settings.minMisi) {
      showToast(`Selesaikan ${settings.minMisi - freshDone} misi lagi untuk masuk Gedung Ular.`);
      return;
    }
    setDialogBuilding(null);
    setScreen('rotate');
  };

  const handleConfirmLandscapeReady = async () => {
    if (!authUser || !player) return;
    const freshDone = countCompletedMissions(player);
    if (freshDone < settings.minMisi || session.status !== 'lobby_open') {
      showToast('Tidak dapat masuk lobby sekarang.');
      setScreen('city');
      return;
    }
    const entry: LobbyEntry = {
      uid: authUser.uid,
      name: getDisplayName(player.name, settings.fullName),
      fullName: player.name,
      photo: player.photo,
      email: player.email,
      ready: true,
      joinedAt: Date.now(),
      isBot: false,
      skin: player.skin || DEFAULT_SKIN,
    };
    await backend.write(`lobby/${authUser.uid}`, entry);
    await backend.remove(`city/presence/${authUser.uid}`).catch(() => {});
    setScreen('lobby');
  };

  const handleLeaveLobby = async () => {
    if (authUser) {
      await backend.remove(`lobby/${authUser.uid}`).catch(() => {});
    }
    setScreen('city');
  };

  const handleSendArenaDir = (dir: Direction) => {
    if (!authUser) return;
    backend.write(`rooms/current/inputs/${authUser.uid}`, { dir, t: Date.now() }).catch(() => {});
  };

  const handleSubmitArenaQuiz = async (appleId: string, correct: boolean, tag: QuestionTag) => {
    if (!authUser) return;
    await backend.write(`rooms/current/quizAnswers/${authUser.uid}`, {
      uid: authUser.uid,
      appleId,
      correct,
      tag,
      t: Date.now(),
    });
    // Catat statistik kuis per tag untuk diagnostik Web Guru (Bagian 9)
    const curStats = { ...(player?.quizStats || {}) };
    const prevTag = curStats[tag] || { ok: 0, bad: 0 };
    curStats[tag] = {
      ok: prevTag.ok + (correct ? 1 : 0),
      bad: prevTag.bad + (correct ? 0 : 1),
    };
    await backend.update(`players/${authUser.uid}`, {
      quizStats: curStats,
      xp: (player?.xp || 0) + (correct ? 25 : 0),
    });
  };

  // RENDER SCREENS
  if (screen === 'loading') {
    return (
      <div className="w-full h-full bg-[#1b2920] flex flex-col items-center justify-center gap-3 text-white">
        <div className="font-pixel text-sm text-[#fde047]">MEMUAT KOTA NUTRISI...</div>
        <p className="text-xs text-[#9cb09f]">Menyiapkan dunia voxel dan koneksi</p>
      </div>
    );
  }

  if (screen === 'login' || !authUser) {
    return (
      <LoginPage
        backendMode={backend.mode}
        onSignIn={handleSignIn}
        externalNotice={loginNotice}
      />
    );
  }

  if (screen === 'role') {
    return (
      <RolePicker
        user={authUser}
        backendMode={backend.mode}
        webGuruHash={passwordHashes.webGuru}
        onPickStudent={handlePickStudent}
        onPickTeacher={handlePickTeacher}
        onSignOut={handleSignOut}
      />
    );
  }

  if (screen === 'teacher_web') {
    return (
      <TeacherWeb
        user={authUser}
        backendMode={backend.mode}
        players={allPlayers}
        presence={presence}
        lobby={lobby}
        session={session}
        settings={settings}
        objectives={objectives}
        bankSoal={bankSoal}
        ruangGuruHash={passwordHashes.ruangGuru}
        onSaveSettings={async (s) => {
          setSettings(s);
          await backend.write('config/settings', s);
        }}
        onSaveObjectives={async (objs) => {
          setObjectives(objs);
          await backend.write('config/materi/objectives', objs);
        }}
        onSaveBankSoal={async (soal) => {
          setBankSoal(soal);
          await backend.write('config/soal', soal);
        }}
        onOpenGedung={async () => {
          await backend.update('session', {
            status: 'lobby_open',
            hostUid: authUser.uid,
            hostHeartbeat: Date.now(),
          });
        }}
        onEnterTeacherRoom={() => setScreen('teacher_room')}
        onSwitchRole={() => setScreen('role')}
        onSignOut={handleSignOut}
      />
    );
  }

  if (screen === 'teacher_room') {
    return (
      <TeacherRoom
        backend={backend}
        hostUid={authUser.uid}
        session={session}
        lobby={lobby}
        meta={meta}
        snakes={snakes}
        apples={apples}
        results={results}
        settings={settings}
        quality={prefs.quality}
        onUpdateSettings={async (s) => {
          setSettings(s);
          await backend.write('config/settings', s);
        }}
        onBackToWeb={() => setScreen('teacher_web')}
      />
    );
  }

  if (screen === 'rotate') {
    return (
      <RotateOverlay
        onReady={handleConfirmLandscapeReady}
        onCancel={() => setScreen('city')}
      />
    );
  }

  if (screen === 'lobby') {
    return (
      <LobbyScreen
        entries={Object.values(lobby)}
        locked={session.status === 'lobby_lock'}
        onLeave={handleLeaveLobby}
      />
    );
  }

  if (screen === 'arena') {
    return (
      <ArenaView
        localUid={authUser.uid}
        session={session}
        meta={meta}
        snakes={snakes}
        apples={apples}
        results={results}
        settings={settings}
        bankSoal={bankSoal}
        quality={prefs.quality}
        pingMs={pingMs}
        onSendDir={handleSendArenaDir}
        onSubmitQuiz={handleSubmitArenaQuiz}
        onReturnToCity={() => {
          setInArenaOverrideOut(true);
          backend.remove(`lobby/${authUser.uid}`).catch(() => {});
          setScreen('city');
        }}
        onAutoDowngradeQuality={(q) => {
          setPrefs((prev) => ({ ...prev, quality: q }));
          showToast(`Kualitas grafik otomatis diturunkan ke ${q.toUpperCase()}.`);
        }}
      />
    );
  }

  // Default: MODE 1 - KOTA PETUALANGAN 3D
  const onlineCount = Object.values(presence).filter(
    (p) => p && Date.now() - (p.updatedAt || 0) < 25_000,
  ).length;

  const isArenaDialog = Boolean(dialogBuilding?.isArena);
  const arenaRemaining = Math.max(0, settings.minMisi - missionsDone);
  const arenaDisabled =
    isArenaDialog && (session.status !== 'lobby_open' || arenaRemaining > 0);
  const arenaDisabledReason = !isArenaDialog
    ? undefined
    : session.status === 'idle'
      ? 'Gedung belum dibuka guru. Tunggu guru membuka dari Web Guru / Ruang Guru.'
      : session.status !== 'lobby_open'
        ? 'Lobby dikunci atau pertandingan sedang berjalan. Tunggu sesi berikutnya.'
        : arenaRemaining > 0
          ? `Selesaikan ${arenaRemaining} misi lagi (saat ini ${missionsDone}/${settings.minMisi}).`
          : undefined;

  return (
    <div className="relative w-full h-full bg-[#9ad5f5] overflow-hidden">
      {/* Dedicated isolated WebGL mount div */}
      <div ref={cityMountRef} className="w-full h-full" />

      {player && (
        <CityHUD
          player={player}
          displayName={displayName}
          backendMode={backend.mode}
          missionsDone={missionsDone}
          minMisi={settings.minMisi}
          onlineCount={Math.max(1, onlineCount)}
          sessionStatus={session.status}
          nearbyBuilding={dialogBuilding || activeMissionId ? null : nearbyBuilding}
          muted={prefs.muted}
          pingMs={pingMs}
          minimapRef={minimapRef}
          onInteract={() => {
            if (nearbyBuilding) setDialogBuilding(nearbyBuilding);
          }}
          onJoystick={(x, y) => cityCtrlRef.current?.setJoystick(x, y)}
          onSprint={(active) => cityCtrlRef.current?.setMobileSprint(active)}
          onJump={(active) => cityCtrlRef.current?.setMobileJump(active)}
          onEmote={(emote) => {
            lastEmoteRef.current = { emote, at: Date.now() };
            cityCtrlRef.current?.triggerLocalEmote(emote);
            gameAudio.click();
          }}
          onOpenPassport={() => setShowPassport(true)}
          onOpenCharacter={() => setShowCharacter(true)}
          onOpenSettings={() => setShowSettings(true)}
          onToggleMute={() => setPrefs((p) => ({ ...p, muted: !p.muted }))}
          onSwitchRole={() => setScreen('role')}
          onSignOut={handleSignOut}
        />
      )}

      {toast && (
        <div className="fixed top-20 inset-x-0 z-50 flex justify-center px-4 pointer-events-none">
          <div className="voxel-panel px-4 py-2 bg-[#141d17] border-[#facc15] text-xs font-bold text-[#fef08a]">
            {toast}
          </div>
        </div>
      )}

      {showObjectives && (
        <ObjectivesBoard
          objectives={objectives}
          minMisi={settings.minMisi}
          onContinue={async () => {
            setShowObjectives(false);
            if (authUser && player && !player.seenObjectives) {
              setPlayer({ ...player, seenObjectives: true });
              await backend.update(`players/${authUser.uid}`, { seenObjectives: true }).catch(() => {});
            }
          }}
        />
      )}

      {dialogBuilding && !activeMissionId && (
        <DialogBox
          building={dialogBuilding}
          actionLabel={
            dialogBuilding.isArena
              ? 'Masuk Gedung Ular →'
              : `Mulai ${dialogBuilding.name}`
          }
          actionDisabled={arenaDisabled}
          disabledReason={arenaDisabledReason}
          onAction={() => {
            if (dialogBuilding.isArena) {
              handleEnterGedungAttempt();
            } else if (dialogBuilding.missionId) {
              setActiveMissionId(dialogBuilding.missionId);
              setDialogBuilding(null);
            }
          }}
          onClose={() => setDialogBuilding(null)}
        />
      )}

      {activeMissionId && (
        <MissionRunner
          missionId={activeMissionId}
          objectives={objectives}
          bankSoal={bankSoal}
          onFinish={handleFinishMission}
          onClose={() => setActiveMissionId(null)}
        />
      )}

      {showPassport && player && (
        <PassportModal
          player={player}
          minMisi={settings.minMisi}
          onUpdateSkin={handleUpdateSkin}
          onTeleportBuilding={(id) => cityCtrlRef.current?.teleportNearBuilding(id)}
          onClose={() => setShowPassport(false)}
        />
      )}

      {showCharacter && player && (
        <CharacterModal
          playerName={displayName}
          initialSkin={player.skin || DEFAULT_SKIN}
          onSave={handleUpdateSkin}
          onClose={() => setShowCharacter(false)}
        />
      )}

      {showSettings && (
        <SettingsModal
          prefs={prefs}
          pingMs={pingMs}
          onChange={setPrefs}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}
