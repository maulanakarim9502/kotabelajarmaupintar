import { useEffect, useRef, useState } from 'react';
import {
  Award,
  Settings,
  Volume2,
  VolumeX,
  Smile,
  LogOut,
  ArrowLeftRight,
  AlertTriangle,
  ArrowUp,
  Palette,
  Maximize,
  Minimize,
} from 'lucide-react';
import type {
  BuildingInfo,
  EmoteType,
  PlayerRecord,
  SessionStatus,
} from '../types';
import { getCosmeticTitle } from '../data/materi';
import { EMOTE_LABELS } from '../world/avatar';
import { getRegionalWeather } from '../lib/weather';

interface Props {
  player: PlayerRecord;
  displayName: string;
  backendMode: 'firebase' | 'demo';
  missionsDone: number;
  minMisi: number;
  onlineCount: number;
  sessionStatus: SessionStatus;
  nearbyBuilding: BuildingInfo | null;
  muted: boolean;
  pingMs: number;
  minimapRef: React.RefObject<HTMLCanvasElement | null>;
  onInteract: () => void;
  onJoystick: (x: number, y: number) => void;
  onSprint: (active: boolean) => void;
  onJump: (active: boolean) => void;
  onEmote: (emote: EmoteType) => void;
  onOpenPassport: () => void;
  onOpenCharacter: () => void;
  onOpenSettings: () => void;
  onToggleMute: () => void;
  onSwitchRole: () => void;
  onSignOut: () => void;
}

const EMOTES: EmoteType[] = ['salam', 'jempol', 'semangat', 'bingung', 'tertawa'];

export default function CityHUD({
  player,
  displayName,
  backendMode,
  missionsDone,
  minMisi,
  onlineCount,
  sessionStatus,
  nearbyBuilding,
  muted,
  pingMs,
  minimapRef,
  onInteract,
  onJoystick,
  onSprint,
  onJump,
  onEmote,
  onOpenPassport,
  onOpenCharacter,
  onOpenSettings,
  onToggleMute,
  onSwitchRole,
  onSignOut,
}: Props) {
  const [showEmotes, setShowEmotes] = useState(false);
  const [emoteCooldown, setEmoteCooldown] = useState(false);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const joyPointerId = useRef<number | null>(null);

  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handler);
    return () => document.removeEventListener('fullscreenchange', handler);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    }
  };

  const title = getCosmeticTitle(player.xp || 0);
  const weather = getRegionalWeather();

  const triggerEmote = (em: EmoteType) => {
    if (emoteCooldown) return;
    onEmote(em);
    setShowEmotes(false);
    setEmoteCooldown(true);
    setTimeout(() => setEmoteCooldown(false), 2000); // Jeda 2 detik (Bagian 5.3)
  };

  const handleJoyMove = (clientX: number, clientY: number) => {
    const el = joyBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setJoyKnob({ x: dx, y: dy });
    onJoystick(dx / maxR, -dy / maxR);
  };

  const resetJoy = () => {
    joyPointerId.current = null;
    setJoyKnob({ x: 0, y: 0 });
    onJoystick(0, 0);
  };

  const statusText =
    sessionStatus === 'lobby_open'
      ? 'Gedung Ular DIBUKA!'
      : sessionStatus === 'lobby_lock'
        ? 'Lobby dikunci'
        : sessionStatus === 'idle'
          ? 'Kota Terbuka'
          : 'Arena Sedang Main';

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-4">
      {/* BARIS ATAS */}
      <div className="flex items-start justify-between gap-2">
        {/* Info Pemain Kiri Atas */}
        <div className="pointer-events-auto voxel-panel px-3 py-2 flex items-center gap-2.5 max-w-[66vw]">
          <img
            src={player.photo}
            alt={displayName}
            referrerPolicy="no-referrer"
            className="w-9 h-9 border-2 border-[#101612] object-cover shrink-0 bg-[#2c3830]"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-white truncate">
              <span className="truncate">{displayName}</span>
              <span className="text-[11px] font-semibold text-[#86efac] hidden sm:inline">
                · {title}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-[#c7d6c9] font-mono-num">
              <span className="text-[#fde047] font-bold">{weather.icon} {weather.name}</span>
              <span>·</span>
              <span className="text-[#fde047] font-bold">{player.xp || 0} XP</span>
              <span>·</span>
              <span>Misi {missionsDone}/{minMisi}</span>
              <span className="hidden sm:inline">·</span>
              <span className="hidden sm:inline">{onlineCount} online</span>
              <span>·</span>
              <span className={sessionStatus === 'lobby_open' ? 'text-[#bef264] font-bold' : ''}>
                {statusText}
              </span>
              {backendMode === 'demo' && (
                <>
                  <span>·</span>
                  <span className="text-[#fde68a]">DEMO LOKAL</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Minimap & Tombol Ringkas Kanan Atas */}
        <div className="flex flex-col items-end gap-2">
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenCharacter}
              className="voxel-btn px-2.5 py-1.5 bg-[#0284c7] text-white text-xs font-extrabold flex items-center gap-1 whitespace-nowrap"
              title="Kostumisasi Karakter 3D"
            >
              <Palette className="w-3.5 h-3.5" />
              <span className="hidden xs:inline sm:inline">Karakter</span>
            </button>
            <button
              type="button"
              onClick={onOpenPassport}
              className="voxel-btn px-2.5 py-1.5 bg-[#ca8a04] text-[#101612] text-xs font-extrabold flex items-center gap-1 whitespace-nowrap"
            >
              <Award className="w-3.5 h-3.5" />
              <span>Paspor</span>
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className="voxel-btn p-1.5 bg-[#2c3830] text-white"
              aria-label={muted ? 'Nyalakan suara' : 'Bisukan suara'}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              className="voxel-btn p-1.5 bg-[#2c3830] text-white"
              title={isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}
              aria-label="Layar Penuh"
            >
              {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="voxel-btn p-1.5 bg-[#2c3830] text-white"
              aria-label="Pengaturan"
            >
              <Settings className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onSwitchRole}
              className="voxel-btn p-1.5 bg-[#1e3a5f] text-white"
              title="Ganti Peran"
              aria-label="Ganti Peran"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="voxel-btn p-1.5 bg-[#334137] text-white"
              title="Keluar"
              aria-label="Keluar"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

          <div className="voxel-panel p-1 hidden sm:block">
            <canvas
              ref={minimapRef}
              width={132}
              height={132}
              className="block w-[112px] h-[112px] md:w-[132px] md:h-[132px]"
            />
          </div>

          {pingMs > 400 && (
            <div className="pointer-events-auto px-2.5 py-1 bg-[#451a03] border-2 border-[#f59e0b] text-[11px] text-[#fde68a] flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>Ping tinggi ({pingMs} ms) — saran grafik Rendah</span>
            </div>
          )}
        </div>
      </div>

      {/* BARIS BAWAH: Kontrol & Prompt Interaksi */}
      <div className="flex items-end justify-between gap-3">
        {/* Joystick Virtual Kiri (utamanya untuk HP/tablet) */}
        <div className="flex items-end gap-2">
          <div
            ref={joyBaseRef}
            onPointerDown={(e) => {
              e.stopPropagation();
              joyPointerId.current = e.pointerId;
              e.currentTarget.setPointerCapture(e.pointerId);
              handleJoyMove(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (joyPointerId.current !== e.pointerId) return;
              e.stopPropagation();
              handleJoyMove(e.clientX, e.clientY);
            }}
            onPointerUp={(e) => {
              if (joyPointerId.current === e.pointerId) resetJoy();
            }}
            onPointerCancel={resetJoy}
            className="pointer-events-auto w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#101612]/65 border-3 border-[#465a4c] relative flex items-center justify-center touch-none select-none"
          >
            <div
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#84cc16] border-2 border-[#101612]"
              style={{
                transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
              }}
            />
          </div>
          <div className="hidden lg:block px-2.5 py-1.5 bg-[#101612]/80 border border-[#3a4a3f] text-[11px] text-[#c7d6c9]">
            WASD/Panah: Jalan · Shift: Lari · Spasi: Lompat · Seret: Kamera · E: Masuk
          </div>
        </div>

        {/* Prompt Interaksi Tengah */}
        <div className="flex flex-col items-center gap-2 mb-1">
          {showEmotes && (
            <div className="pointer-events-auto voxel-panel p-1.5 flex gap-1.5">
              {EMOTES.map((em) => (
                <button
                  key={em}
                  type="button"
                  disabled={emoteCooldown}
                  onClick={() => triggerEmote(em)}
                  className="voxel-btn px-2.5 py-1.5 bg-[#2c3830] text-white text-xs font-bold whitespace-nowrap"
                >
                  {EMOTE_LABELS[em].label}
                </button>
              ))}
            </div>
          )}

          {nearbyBuilding && (
            <button
              type="button"
              onClick={onInteract}
              className="pointer-events-auto voxel-btn px-4 sm:px-6 py-2.5 bg-[#4d7c0f] text-white text-xs sm:text-sm font-extrabold whitespace-nowrap"
            >
              [E] {nearbyBuilding.isArena ? 'Masuk GEDUNG ULAR' : `Masuk / Bicara · ${nearbyBuilding.shortName}`}
            </button>
          )}
        </div>

        {/* Tombol Kontrol MCPE Kanan Bawah: Emote, Lari, & LOMPAT (tahan untuk lompat terus) */}
        <div className="pointer-events-auto flex items-end gap-2">
          <div className="flex flex-col items-end gap-2">
            <button
              type="button"
              onClick={() => setShowEmotes((s) => !s)}
              className="voxel-btn w-12 h-11 bg-[#2c3830] text-[#fde047] flex items-center justify-center"
              title="Emote Preset"
              aria-label="Emote Preset"
            >
              <Smile className="w-5 h-5" />
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                e.currentTarget.setPointerCapture(e.pointerId);
                onSprint(true);
              }}
              onPointerUp={() => onSprint(false)}
              onPointerCancel={() => onSprint(false)}
              className="voxel-btn w-16 h-12 bg-[#0284c7] text-white text-xs font-extrabold touch-none select-none"
            >
              LARI
            </button>
          </div>

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              e.currentTarget.setPointerCapture(e.pointerId);
              onJump(true);
            }}
            onPointerUp={() => onJump(false)}
            onPointerCancel={() => onJump(false)}
            className="voxel-btn w-20 h-20 sm:w-22 sm:h-22 rounded-full bg-[#4d7c0f] text-white flex flex-col items-center justify-center gap-0.5 touch-none select-none"
            aria-label="Lompat"
            title="Lompat (Spasi)"
          >
            <ArrowUp className="w-7 h-7 stroke-[3]" />
            <span className="text-[10px] font-extrabold leading-none">LOMPAT</span>
          </button>
        </div>
      </div>
    </div>
  );
}
