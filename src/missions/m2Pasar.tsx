import { useEffect, useMemo, useState } from 'react';
import { PASAR_ITEMS, type NutrientGroup } from '../data/kaloriBahan';
import { shuffleArray } from '../data/soal';
import { gameAudio } from '../lib/audio';

const BASKETS: { grup: NutrientGroup; warna: string; sub: string }[] = [
  { grup: 'Karbohidrat', warna: '#d97706', sub: 'Energi utama (~50%)' },
  { grup: 'Protein', warna: '#dc2626', sub: 'Pembangun tubuh' },
  { grup: 'Lemak', warna: '#65a30d', sub: 'Energi 2x lipat' },
  { grup: 'Vitamin', warna: '#ea580c', sub: 'Percepat reaksi kimia' },
  { grup: 'Mineral', warna: '#7c3aed', sub: 'Aktifkan enzim' },
  { grup: 'Air', warna: '#0284c7', sub: '~70% tubuh' },
];

interface Props {
  onComplete: (score: number, passed: boolean) => void;
}

export default function M2Pasar({ onComplete }: Props) {
  const items = useMemo(() => {
    // Pastikan 6 grup terwakili agar siswa belajar semua kategori
    const guaranteed: typeof PASAR_ITEMS = [];
    for (const b of BASKETS) {
      const candidates = PASAR_ITEMS.filter((i) => i.grup === b.grup);
      if (candidates.length > 0) {
        guaranteed.push(candidates[Math.floor(Math.random() * candidates.length)]);
      }
    }
    const usedIds = new Set(guaranteed.map((g) => g.id));
    const extras = shuffleArray(PASAR_ITEMS.filter((i) => !usedIds.has(i.id))).slice(0, 10 - guaranteed.length);
    return shuffleArray([...guaranteed, ...extras]);
  }, []);

  const [idx, setIdx] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (finished) return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(t);
          setFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [finished]);

  const currentItem = items[idx];

  const chooseBasket = (grup: NutrientGroup) => {
    if (finished || !currentItem) return;
    const ok = currentItem.grup === grup;
    if (ok) {
      setCorrect((c) => c + 1);
      gameAudio.correct();
      setFeedback({ ok: true, text: `Benar! ${currentItem.nama} → ${grup}. ${currentItem.petunjuk}` });
    } else {
      gameAudio.wrong();
      setFeedback({
        ok: false,
        text: `Ups! ${currentItem.nama} dominan ${currentItem.grup}. ${currentItem.petunjuk}`,
      });
    }
    if (idx + 1 >= items.length) {
      setTimeout(() => setFinished(true), 450);
    } else {
      setIdx((i) => i + 1);
    }
  };

  const score = Math.round((correct / items.length) * 100);
  const passed = score >= 70;

  if (finished) {
    return (
      <div className="space-y-4 text-center py-3">
        <h3 className={`font-pixel text-base ${passed ? 'text-[#86efac]' : 'text-[#fca5a5]'}`}>
          {passed ? 'MISI LULUS!' : 'BELUM LULUS (MIN. 70%)'}
        </h3>
        <p className="text-sm text-[#dbe7dc]">
          Kamu menyortir benar <strong className="text-white font-mono-num">{correct}/{items.length}</strong> bahan makanan ({score}%).
        </p>
        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={() => onComplete(score, passed)}
            className="voxel-btn px-5 py-2.5 bg-[#2e7d32] text-white font-bold text-sm"
          >
            {passed ? 'Ambil Stempel & XP' : 'Simpan & Tutup'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs text-[#c7d6c9]">
        <span>Bahan {idx + 1} / {items.length}</span>
        <span className="font-mono-num">Benar: {correct}</span>
        <span className={`font-mono-num font-bold ${timeLeft <= 12 ? 'text-[#f87171]' : 'text-[#fde047]'}`}>
          Waktu: {timeLeft} dtk
        </span>
      </div>

      {/* Meja bahan aktif (bisa seret atau ketuk keranjang) */}
      <div
        draggable
        onDragStart={(e) => e.dataTransfer.setData('text/plain', currentItem.id)}
        className="p-5 bg-[#171f1a] border-2 border-[#facc15] text-center space-y-2 cursor-grab active:cursor-grabbing"
      >
        <div
          className="w-12 h-12 mx-auto border-2 border-[#101612]"
          style={{ backgroundColor: currentItem.warna }}
        />
        <div className="text-xl font-extrabold text-white">{currentItem.nama}</div>
        <p className="text-xs text-[#b7c7b9]">
          Seret kartu ini atau ketuk salah satu keranjang nutrien dominan di bawah (lulus ≥ 70%)
        </p>
      </div>

      {feedback && (
        <div
          className={`px-3 py-2 text-xs font-semibold border-2 ${
            feedback.ok
              ? 'bg-[#14331d] border-[#22c55e] text-[#bbf7d0]'
              : 'bg-[#3b1515] border-[#ef4444] text-[#fecaca]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {BASKETS.map((b) => (
          <button
            key={b.grup}
            type="button"
            onClick={() => chooseBasket(b.grup)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              chooseBasket(b.grup);
            }}
            className="voxel-btn p-3 text-left text-white"
            style={{ backgroundColor: b.warna }}
          >
            <div className="text-sm font-extrabold">{b.grup}</div>
            <div className="text-[11px] opacity-90">{b.sub}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
