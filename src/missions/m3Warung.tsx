import { useMemo, useState } from 'react';
import { DATA_KALORI_BAHAN } from '../data/kaloriBahan';
import { gameAudio } from '../lib/audio';

interface Props {
  onComplete: (score: number, passed: boolean) => void;
}

const TARGETS = [450, 500, 600, 650, 700];

export default function M3Warung({ onComplete }: Props) {
  const target = useMemo(() => TARGETS[Math.floor(Math.random() * TARGETS.length)], []);
  const minOk = Math.round(target * 0.9);
  const maxOk = Math.round(target * 1.1);

  const [grams, setGrams] = useState<Record<string, number>>({
    nasi: 100,
    telur: 100,
  });
  const [filter, setFilter] = useState<'Semua' | 'Karbohidrat' | 'Protein' | 'Lemak'>('Semua');
  const [submitted, setSubmitted] = useState(false);

  const totalKal = useMemo(() => {
    return Math.round(
      Object.entries(grams).reduce((sum, [id, g]) => {
        const b = DATA_KALORI_BAHAN.find((x) => x.id === id);
        if (!b || g <= 0) return sum;
        return sum + (b.kalPer100g * g) / 100;
      }, 0),
    );
  }, [grams]);

  const diffPct = Math.abs(totalKal - target) / target;
  const passed = totalKal >= minOk && totalKal <= maxOk;

  const visibleBahan =
    filter === 'Semua'
      ? DATA_KALORI_BAHAN
      : DATA_KALORI_BAHAN.filter((b) => b.kategori === filter);

  const handleSubmit = () => {
    setSubmitted(true);
    if (passed) gameAudio.correct();
    else gameAudio.wrong();
  };

  const score = passed ? Math.max(80, Math.round(100 - diffPct * 200)) : Math.max(30, Math.round(70 - diffPct * 100));

  return (
    <div className="space-y-3">
      <div className="p-3 bg-[#171f1a] border-2 border-[#3a4a3f] flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs text-[#b7c7b9]">
            Remaja butuh sekitar <strong className="text-white">2.000–2.500 kal/hari</strong> (satuan kal/kkal).
          </p>
          <p className="text-sm font-bold text-[#fde047]">
            Pesanan Pak Budi: kumpulkan {target} kal (toleransi 10%: {minOk}–{maxOk} kal)
          </p>
        </div>
        <div className="text-right">
          <div className="text-[11px] text-[#9cb09f]">Total Menu Kamu</div>
          <div
            className={`text-xl font-extrabold font-mono-num ${
              passed ? 'text-[#4ade80]' : totalKal > maxOk ? 'text-[#f87171]' : 'text-white'
            }`}
          >
            {totalKal} kal
          </div>
        </div>
      </div>

      {/* Bar indikator */}
      <div className="h-3 bg-[#121814] border border-[#3a4a3f] relative overflow-hidden">
        <div
          className="h-full transition-all"
          style={{
            width: `${Math.min(100, (totalKal / (target * 1.4)) * 100)}%`,
            backgroundColor: passed ? '#22c55e' : totalKal > maxOk ? '#ef4444' : '#f59e0b',
          }}
        />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(['Semua', 'Karbohidrat', 'Protein', 'Lemak'] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            className={`px-3 py-1 text-xs font-bold border-2 border-[#101612] ${
              filter === cat ? 'bg-[#ca8a04] text-[#101612]' : 'bg-[#2c3830] text-[#dbe7dc]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[36vh] overflow-y-auto voxel-scroll pr-1">
        {visibleBahan.map((b) => {
          const g = grams[b.id] || 0;
          const kal = Math.round((b.kalPer100g * g) / 100);
          return (
            <div
              key={b.id}
              className={`p-2.5 border-2 ${
                g > 0 ? 'bg-[#1f2e22] border-[#4ade80]' : 'bg-[#171f1a] border-[#313f35]'
              }`}
            >
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-bold text-white">{b.nama}</span>
                <span className="font-mono-num text-[#fde047]">{b.kalPer100g} kal/100g</span>
              </div>
              <div className="text-[11px] text-[#9cb09f] mb-1.5">
                {b.kategori} · {b.infoGizi}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={0}
                  max={300}
                  step={25}
                  value={g}
                  disabled={submitted}
                  onChange={(e) =>
                    setGrams((prev) => ({ ...prev, [b.id]: Number(e.target.value) }))
                  }
                  className="flex-1 accent-[#84cc16]"
                />
                <span className="text-xs font-mono-num w-20 text-right text-white">
                  {g}g ({kal})
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {submitted ? (
        <div className="p-3 bg-[#151c17] border-2 border-[#465a4c] flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm">
            <span className={`font-bold ${passed ? 'text-[#4ade80]' : 'text-[#fca5a5]'}`}>
              {passed
                ? `Pas sekali! Total ${totalKal} kal masuk target (${minOk}–${maxOk} kal).`
                : `Total ${totalKal} kal masih di luar target (${minOk}–${maxOk} kal).`}
            </span>
          </div>
          <div className="flex gap-2">
            {!passed && (
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="voxel-btn px-4 py-2 bg-[#334137] text-white text-xs font-bold"
              >
                Atur Ulang
              </button>
            )}
            <button
              type="button"
              onClick={() => onComplete(score, passed)}
              className="voxel-btn px-5 py-2 bg-[#2e7d32] text-white text-xs font-bold"
            >
              {passed ? 'Selesai & Ambil Stempel' : 'Tutup'}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex justify-between items-center">
          <button
            type="button"
            onClick={() => setGrams({})}
            className="voxel-btn px-3 py-2 bg-[#334137] text-white text-xs font-bold"
          >
            Reset Porsi
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="voxel-btn px-5 py-2 bg-[#2e7d32] text-white text-sm font-bold"
          >
            Sajikan Sarapan
          </button>
        </div>
      )}
    </div>
  );
}
