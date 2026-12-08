import type { LearningObjective } from '../types';
import { SUMBER_MATERI } from '../data/materi';
import { gameAudio } from '../lib/audio';

interface Props {
  objectives: LearningObjective[];
  minMisi: number;
  onContinue: () => void;
}

export default function ObjectivesBoard({ objectives, minMisi, onContinue }: Props) {
  return (
    <div className="fixed inset-0 z-40 bg-black/75 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl voxel-panel p-5 sm:p-7 space-y-4 max-h-[90vh] overflow-y-auto voxel-scroll">
        <div className="space-y-1">
          <div className="text-xs font-bold text-[#a3e635]">
            IPA SMP Kelas VIII · Sistem Pencernaan
          </div>
          <h2 className="font-pixel text-sm sm:text-base text-[#fde047] leading-relaxed">
            PAPAN TUJUAN PEMBELAJARAN
          </h2>
        </div>

        <div className="p-3 bg-[#151c17] border-2 border-[#3a4a3f] space-y-2">
          <p className="text-xs font-bold text-white">Peta Konsep Petualangan:</p>
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span className="px-2.5 py-1 bg-[#2e7d32] text-white border border-[#101612]">
              Makanan & Nutrisi
            </span>
            <span className="text-[#fde047]">→</span>
            <span className="px-2.5 py-1 bg-[#0284c7] text-white border border-[#101612]">
              Sistem Pencernaan
            </span>
            <span className="text-[#fde047]">→</span>
            <span className="px-2.5 py-1 bg-[#dc2626] text-white border border-[#101612]">
              Gangguan & Pencegahan
            </span>
          </div>
        </div>

        <ul className="space-y-2.5 text-sm text-[#e4ece5]">
          {objectives.map((tp) => (
            <li key={tp.id} className="p-2.5 bg-[#19221c] border border-[#324036] leading-relaxed">
              <span className="font-mono-num font-bold text-[#fde047] mr-2">{tp.code}.</span>
              {tp.text}
            </li>
          ))}
        </ul>

        <div className="p-3 bg-[#1c2d1f] border-2 border-[#4ade80] text-xs text-[#dcfce7]">
          <strong>Target di Kota Nutrisi:</strong> Selesaikan minimal{' '}
          <strong className="font-mono-num text-[#fde047]">{minMisi} misi</strong> di bangunan kota
          untuk membuka pintu <strong>GEDUNG ULAR</strong> (Arena Rebutan Apel)!
        </div>

        <div className="text-[11px] text-[#9cb09f] space-y-0.5 pt-1 border-t border-[#324036]">
          <p className="font-bold text-[#c7d6c9]">Sumber Materi Resmi:</p>
          {SUMBER_MATERI.map((s, i) => (
            <p key={i}>{s}</p>
          ))}
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={() => {
              gameAudio.click();
              onContinue();
            }}
            className="voxel-btn px-6 py-3 bg-[#2e7d32] text-white font-extrabold text-sm"
          >
            Mulai Jelajah Kota Nutrisi →
          </button>
        </div>
      </div>
    </div>
  );
}
