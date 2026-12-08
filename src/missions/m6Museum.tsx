import { useState } from 'react';
import { ORGAN_STATIONS } from '../data/materi';
import { gameAudio } from '../lib/audio';

interface Props {
  onComplete: (score: number, passed: boolean) => void;
}

// Tur interaktif saluran pencernaan melewati 7 stasiun organ + koleksi Kartu Organ
export default function M6Museum({ onComplete }: Props) {
  const [stationIdx, setStationIdx] = useState(0);
  const [collected, setCollected] = useState<Record<string, boolean>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [firstTryCorrect, setFirstTryCorrect] = useState(0);
  const [triedSet, setTriedSet] = useState<Set<string>>(() => new Set());

  const station = ORGAN_STATIONS[stationIdx];
  const collectedCount = Object.values(collected).filter(Boolean).length;
  const allCollected = collectedCount === ORGAN_STATIONS.length;

  const handleAnswer = (opt: string) => {
    setSelected(opt);
    const isOk = opt === station.kunci;
    if (isOk) {
      gameAudio.correct();
      if (!triedSet.has(station.id)) {
        setFirstTryCorrect((c) => c + 1);
      }
      setCollected((prev) => ({ ...prev, [station.id]: true }));
    } else {
      gameAudio.wrong();
    }
    setTriedSet((prev) => new Set(prev).add(station.id));
  };

  const goStation = (i: number) => {
    setStationIdx(i);
    setSelected(null);
    gameAudio.click();
  };

  return (
    <div className="space-y-4 max-h-[68vh] overflow-y-auto voxel-scroll pr-1">
      {/* Peta lorong voxel 7 stasiun saluran pencernaan */}
      <div className="p-3 bg-[#151c17] border-2 border-[#3a4a3f]">
        <div className="flex items-center justify-between text-xs text-[#c7d6c9] mb-2">
          <span>Lorong Saluran Pencernaan (~9 meter)</span>
          <span className="font-mono-num text-[#fde047]">
            Kartu Organ: {collectedCount}/{ORGAN_STATIONS.length}
          </span>
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {ORGAN_STATIONS.map((st, idx) => {
            const done = Boolean(collected[st.id]);
            const active = idx === stationIdx;
            return (
              <div key={st.id} className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => goStation(idx)}
                  className={`px-2.5 py-2 border-2 text-xs font-bold transition-transform ${
                    active
                      ? 'border-[#facc15] scale-105 text-[#101612]'
                      : done
                        ? 'border-[#22c55e] text-white'
                        : 'border-[#101612] bg-[#2a362e] text-[#cbd5e1]'
                  }`}
                  style={{
                    backgroundColor: active ? '#facc15' : done ? st.warna : undefined,
                  }}
                >
                  {st.urutan}. {st.nama.split(' ')[0]} {done ? '✓' : ''}
                </button>
                {idx < ORGAN_STATIONS.length - 1 && (
                  <span className="text-[#64748b] font-bold">→</span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Kartu Stasiun Aktif */}
      <div className="p-4 bg-[#171f1a] border-2 border-[#465a4c] space-y-3">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 shrink-0 border-2 border-[#101612] flex items-center justify-center font-pixel text-sm text-[#101612]"
            style={{ backgroundColor: station.warna }}
          >
            {station.urutan}
          </div>
          <div>
            <div className="text-[11px] text-[#a3e635] font-semibold">{station.jenis}</div>
            <h3 className="text-lg font-extrabold text-white">{station.nama}</h3>
          </div>
        </div>
        <p className="text-sm text-[#e4ece5] font-medium">{station.ringkasan}</p>
        <ul className="list-disc pl-5 text-sm text-[#cbd8cd] space-y-1.5">
          {station.detail.map((d, i) => (
            <li key={i}>{d}</li>
          ))}
        </ul>
      </div>

      {/* Pertanyaan Mikro Stasiun */}
      <div className="p-3.5 bg-[#1d2720] border-2 border-[#3a4a3f] space-y-2.5">
        <div className="text-xs font-bold text-[#fde047]">
          Pertanyaan Mikro untuk Koleksi Kartu Organ:
        </div>
        <p className="text-sm font-bold text-white">{station.pertanyaan}</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {station.opsi.map((opt) => {
            const isDone = Boolean(collected[station.id]);
            const isKey = opt === station.kunci;
            let cls = 'bg-[#2c3830] hover:bg-[#38483d] text-white';
            if (isDone && isKey) cls = 'bg-[#2e7d32] text-white';
            else if (selected === opt) cls = isKey ? 'bg-[#2e7d32] text-white' : 'bg-[#b91c1c] text-white';
            return (
              <button
                key={opt}
                type="button"
                onClick={() => handleAnswer(opt)}
                className={`voxel-btn px-3 py-2 text-left text-xs sm:text-sm font-semibold ${cls}`}
              >
                {opt}
              </button>
            );
          })}
        </div>
        {selected && (
          <p className={`text-xs font-semibold ${selected === station.kunci ? 'text-[#86efac]' : 'text-[#fca5a5]'}`}>
            {selected === station.kunci
              ? `Kartu Organ "${station.nama}" berhasil dikoleksi! ${station.penjelasan}`
              : 'Belum tepat, baca kembali kartu di atas lalu coba lagi.'}
          </p>
        )}
      </div>

      <div className="flex items-center justify-between">
        <button
          type="button"
          disabled={stationIdx === 0}
          onClick={() => goStation(stationIdx - 1)}
          className="voxel-btn px-4 py-2 bg-[#334137] text-white text-xs sm:text-sm font-bold"
        >
          ← Stasiun Sebelumnya
        </button>

        {allCollected ? (
          <button
            type="button"
            onClick={() => {
              const score = Math.max(75, Math.round((firstTryCorrect / ORGAN_STATIONS.length) * 100));
              onComplete(score, true);
            }}
            className="voxel-btn px-5 py-2 bg-[#2e7d32] text-white text-xs sm:text-sm font-bold"
          >
            Semua Kartu Terkumpul · Selesai!
          </button>
        ) : (
          <button
            type="button"
            disabled={stationIdx === ORGAN_STATIONS.length - 1}
            onClick={() => goStation(stationIdx + 1)}
            className="voxel-btn px-4 py-2 bg-[#ca8a04] text-[#101612] text-xs sm:text-sm font-extrabold"
          >
            Stasiun Berikutnya →
          </button>
        )}
      </div>
    </div>
  );
}
