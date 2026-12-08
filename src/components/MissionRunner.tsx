import { useState } from 'react';
import { X } from 'lucide-react';
import type { LearningObjective, QuestionItem } from '../types';
import { MISSIONS_META } from '../data/materi';
import M1Info from '../missions/m1Info';
import M2Pasar from '../missions/m2Pasar';
import M3Warung from '../missions/m3Warung';
import M4Piring from '../missions/m4Piring';
import M5Label from '../missions/m5Label';
import M6Museum from '../missions/m6Museum';
import M7Puskesmas from '../missions/m7Puskesmas';
import M8Lab from '../missions/m8Lab';

interface Props {
  missionId: string;
  objectives: LearningObjective[];
  bankSoal: QuestionItem[];
  onFinish: (missionId: string, score: number, passed: boolean, xpEarned: number) => void;
  onClose: () => void;
}

export default function MissionRunner({
  missionId,
  objectives,
  bankSoal,
  onFinish,
  onClose,
}: Props) {
  const meta = MISSIONS_META.find((m) => m.id === missionId);
  const [result, setResult] = useState<{ score: number; passed: boolean; xp: number } | null>(null);

  if (!meta) return null;

  const handleComplete = (score: number, passed: boolean) => {
    const xp = passed ? Math.round(meta.xpReward * (0.6 + (score / 100) * 0.4)) : 20;
    setResult({ score, passed, xp });
    onFinish(missionId, score, passed, xp);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-3xl voxel-panel p-4 sm:p-6 space-y-4 max-h-[94vh] overflow-y-auto voxel-scroll">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#36493b]">
          <div>
            <div className="text-[11px] font-bold text-[#a3e635]">
              Misi {meta.number} · {meta.building}
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#fde047]">{meta.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="voxel-btn p-2 bg-[#334137] text-white"
            aria-label="Tutup Misi"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {result ? (
          <div className="py-6 text-center space-y-4">
            <h3
              className={`font-pixel text-base ${
                result.passed ? 'text-[#86efac]' : 'text-[#fde047]'
              }`}
            >
              {result.passed ? 'STEMPEL DIDAPAT!' : 'COBA LAGI YUK!'}
            </h3>
            <p className="text-sm text-[#dbe7dc]">
              Skor kamu: <strong className="font-mono-num text-white text-lg">{result.score}</strong>{' '}
              · Hadiah: <strong className="font-mono-num text-[#fde047]">+{result.xp} XP</strong>
            </p>
            <p className="text-xs text-[#9cb09f]">
              {result.passed
                ? 'Stempel telah dicatat di Paspor Belajar. Kamu boleh mengulang misi kapan saja untuk memperbaiki skor.'
                : 'Skor minimal lulus 70. Kamu tetap mendapat +20 XP usaha!'}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="voxel-btn px-6 py-2.5 bg-[#2e7d32] text-white font-extrabold text-sm"
            >
              Kembali ke Kota Nutrisi
            </button>
          </div>
        ) : (
          <>
            {missionId === 'm1' && (
              <M1Info objectives={objectives} bankSoal={bankSoal} onComplete={handleComplete} />
            )}
            {missionId === 'm2' && <M2Pasar onComplete={handleComplete} />}
            {missionId === 'm3' && <M3Warung onComplete={handleComplete} />}
            {missionId === 'm4' && <M4Piring onComplete={handleComplete} />}
            {missionId === 'm5' && <M5Label onComplete={handleComplete} />}
            {missionId === 'm6' && <M6Museum onComplete={handleComplete} />}
            {missionId === 'm7' && <M7Puskesmas onComplete={handleComplete} />}
            {missionId === 'm8' && <M8Lab onComplete={handleComplete} />}
          </>
        )}
      </div>
    </div>
  );
}
