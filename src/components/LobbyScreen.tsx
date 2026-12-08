import { useEffect, useRef, useState } from 'react';
import { LogOut, Lightbulb, Users } from 'lucide-react';
import type { LobbyEntry } from '../types';
import { FAKTA_SAINS } from '../data/materi';
import { LobbySceneController } from '../world/lobbyScene';
import { gameAudio } from '../lib/audio';

interface Props {
  entries: LobbyEntry[];
  locked: boolean;
  onLeave: () => void;
}

export default function LobbyScreen({ entries, locked, onLeave }: Props) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const ctrlRef = useRef<LobbySceneController | null>(null);
  const [factIdx, setFactIdx] = useState(() => Math.floor(Math.random() * FAKTA_SAINS.length));

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const ctrl = new LobbySceneController(el);
    ctrlRef.current = ctrl;
    return () => {
      ctrl.dispose();
      ctrlRef.current = null;
    };
  }, []);

  useEffect(() => {
    ctrlRef.current?.syncLobbyEntries(entries);
  }, [entries]);

  // Ganti 1 fakta materi acak setiap 10 detik (Bagian 6.2)
  useEffect(() => {
    const t = window.setInterval(() => {
      setFactIdx((prev) => (prev + 1) % FAKTA_SAINS.length);
    }, 10_000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="fixed inset-0 z-30 bg-[#0c1f10]">
      <div ref={mountRef} className="w-full h-full" />

      {/* Top HUD */}
      <div className="pointer-events-none fixed inset-x-0 top-0 p-3 sm:p-4 flex items-start justify-between gap-3">
        <div className="pointer-events-auto voxel-panel px-4 py-2.5 bg-[#122616]">
          <div className="font-pixel text-xs text-[#bef264]">GEDUNG ULAR · LOBBY</div>
          <div className="text-xs text-[#d4e2d6] mt-1 flex items-center gap-2">
            <Users className="w-3.5 h-3.5 text-[#84cc16]" />
            <span className="font-mono-num font-bold text-white">{entries.length} pemain siap</span>
            <span>·</span>
            <span>
              {locked
                ? 'Lobby dikunci — bersiap mulai!'
                : 'Menunggu guru memulai permainan...'}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            gameAudio.click();
            onLeave();
          }}
          className="pointer-events-auto voxel-btn px-4 py-2 bg-[#b91c1c] text-white text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap"
        >
          <LogOut className="w-4 h-4" />
          Keluar Gedung
        </button>
      </div>

      {/* Bottom panel: Ingat Kembali (fakta sains acak tiap 10 dtk) */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 p-3 sm:p-4 flex justify-center">
        <div className="voxel-panel px-4 py-3 max-w-2xl w-full bg-[#122616] flex items-start gap-3">
          <Lightbulb className="w-5 h-5 text-[#fde047] shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-[#e4ece5]">
            <span className="font-extrabold text-[#fde047] mr-2">Ingat kembali:</span>
            {FAKTA_SAINS[factIdx]}
          </div>
        </div>
      </div>
    </div>
  );
}
