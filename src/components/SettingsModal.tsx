import { X } from 'lucide-react';
import type { ClientPreferences, GraphicsQuality } from '../types';
import { gameAudio } from '../lib/audio';

interface Props {
  prefs: ClientPreferences;
  pingMs: number;
  onChange: (next: ClientPreferences) => void;
  onClose: () => void;
}

export default function SettingsModal({ prefs, pingMs, onChange, onClose }: Props) {
  const update = (patch: Partial<ClientPreferences>) => {
    gameAudio.click();
    onChange({ ...prefs, ...patch });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="w-full max-w-md voxel-panel p-5 space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-[#36493b]">
          <h2 className="font-pixel text-xs text-[#fde047]">PENGATURAN</h2>
          <button
            type="button"
            onClick={onClose}
            className="voxel-btn p-1.5 bg-[#334137] text-white"
            aria-label="Tutup Pengaturan"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-bold text-white">Kualitas Grafik 3D</div>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'high', label: 'Tinggi' },
                { id: 'medium', label: 'Sedang' },
                { id: 'low', label: 'Rendah' },
              ] as { id: GraphicsQuality; label: string }[]
            ).map((q) => (
              <button
                key={q.id}
                type="button"
                onClick={() => update({ quality: q.id })}
                className={`voxel-btn py-2 text-xs font-bold ${
                  prefs.quality === q.id
                    ? 'bg-[#2e7d32] text-white'
                    : 'bg-[#2c3830] text-[#c7d6c9]'
                }`}
              >
                {q.label}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-[#9cb09f]">
            Kualitas otomatis turun bila FPS &lt; 30 di HP. Ping saat ini:{' '}
            <span className={`font-mono-num font-bold ${pingMs > 400 ? 'text-[#f87171]' : 'text-[#86efac]'}`}>
              {pingMs} ms
            </span>
          </p>
        </div>

        <div className="space-y-2.5 pt-2 border-t border-[#324036] text-xs">
          <label className="flex items-center justify-between text-white font-semibold cursor-pointer">
            <span>Bisukan Semua Suara (Mute)</span>
            <input
              type="checkbox"
              checked={prefs.muted}
              onChange={(e) => update({ muted: e.target.checked })}
              className="w-4 h-4 accent-[#84cc16]"
            />
          </label>
          <label className="flex items-center justify-between text-white font-semibold cursor-pointer">
            <span>Musik Latar Chiptune Ringan</span>
            <input
              type="checkbox"
              checked={prefs.musicOn}
              disabled={prefs.muted}
              onChange={(e) => update({ musicOn: e.target.checked })}
              className="w-4 h-4 accent-[#84cc16]"
            />
          </label>
          <label className="flex items-center justify-between text-white font-semibold cursor-pointer">
            <span>Perbesar Ukuran Teks</span>
            <input
              type="checkbox"
              checked={prefs.largeText}
              onChange={(e) => update({ largeText: e.target.checked })}
              className="w-4 h-4 accent-[#84cc16]"
            />
          </label>
          <label className="flex items-center justify-between text-white font-semibold cursor-pointer">
            <span>Mode Kontras Tinggi</span>
            <input
              type="checkbox"
              checked={prefs.highContrast}
              onChange={(e) => update({ highContrast: e.target.checked })}
              className="w-4 h-4 accent-[#84cc16]"
            />
          </label>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={onClose}
            className="voxel-btn px-5 py-2 bg-[#2e7d32] text-white text-xs font-bold"
          >
            Simpan & Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
