import { useMemo, useState } from 'react';
import { shuffleArray } from '../data/soal';
import { gameAudio } from '../lib/audio';

const CORRECT_ORDER = [
  'Mulut',
  'Esofagus',
  'Lambung',
  'Usus Halus',
  'Usus Besar',
  'Rektum',
  'Anus',
];

interface EnzymeRow {
  zat: string;
  organ: string;
  fungsi: string;
}

const ENZYMES: EnzymeRow[] = [
  { zat: 'Amilase', organ: 'Mulut & Pankreas', fungsi: 'Memecah pati (karbohidrat) menjadi glukosa/gula' },
  { zat: 'Pepsin', organ: 'Lambung', fungsi: 'Mencerna protein menjadi asam amino' },
  { zat: 'HCl (Asam klorida)', organ: 'Lambung', fungsi: 'Membunuh kuman bersama makanan & bantu pepsin' },
  { zat: 'Empedu', organ: 'Hati (ke Usus Halus)', fungsi: 'Memecah lemak menjadi butiran kecil' },
  { zat: 'Lipase', organ: 'Pankreas (ke Usus Halus)', fungsi: 'Memecah lemak menjadi asam lemak' },
  { zat: 'Protease', organ: 'Pankreas (ke Usus Halus)', fungsi: 'Memecah protein menjadi asam amino di usus halus' },
];

interface Props {
  onComplete: (score: number, passed: boolean) => void;
}

export default function M8Lab({ onComplete }: Props) {
  const [phase, setPhase] = useState<'order' | 'enzyme'>('order');
  const [startTime] = useState(() => Date.now());

  // Phase A: Susun urutan jalur makanan
  const poolInit = useMemo(() => shuffleArray(CORRECT_ORDER), []);
  const [selectedOrder, setSelectedOrder] = useState<string[]>([]);
  const [orderScore, setOrderScore] = useState(0);
  const [orderChecked, setOrderChecked] = useState(false);

  // Phase B: Cocokkan 6 enzim/zat dengan fungsinya
  const fungsiOptions = useMemo(() => shuffleArray(ENZYMES.map((e) => e.fungsi)), []);
  const [matches, setMatches] = useState<Record<string, string>>({});
  const [enzymeChecked, setEnzymeChecked] = useState(false);

  const toggleOrgan = (org: string) => {
    if (orderChecked) return;
    gameAudio.click();
    if (selectedOrder.includes(org)) {
      setSelectedOrder((prev) => prev.filter((x) => x !== org));
    } else {
      setSelectedOrder((prev) => [...prev, org]);
    }
  };

  const checkOrder = () => {
    const right = CORRECT_ORDER.filter((o, i) => selectedOrder[i] === o).length;
    setOrderScore(right);
    setOrderChecked(true);
    if (right === CORRECT_ORDER.length) gameAudio.correct();
    else gameAudio.wrong();
  };

  const enzymeRight = ENZYMES.filter((e) => matches[e.zat] === e.fungsi).length;

  const finishAll = () => {
    const elapsedSec = Math.round((Date.now() - startTime) / 1000);
    const totalCorrect = orderScore + enzymeRight;
    const maxTotal = CORRECT_ORDER.length + ENZYMES.length;
    const rawPct = Math.round((totalCorrect / maxTotal) * 100);
    const timeBonus = elapsedSec < 90 && rawPct >= 80 ? 5 : 0;
    const finalScore = Math.min(100, rawPct + timeBonus);
    onComplete(finalScore, rawPct >= 70);
  };

  if (phase === 'order') {
    return (
      <div className="space-y-4">
        <div className="text-xs text-[#fde047] font-bold">
          Bagian A · Susun Urutan Jalur Makanan (Mulut → Anus)
        </div>
        <p className="text-xs text-[#c7d6c9]">
          Ketuk organ secara berurutan dari 1 sampai 7. Ketuk lagi untuk membatalkan.
        </p>

        {/* Slot urutan */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 bg-[#151c17] border-2 border-[#3a4a3f]">
          {CORRECT_ORDER.map((expected, idx) => {
            const val = selectedOrder[idx];
            const isOk = orderChecked && val === expected;
            const isBad = orderChecked && val !== expected;
            return (
              <div
                key={idx}
                className={`p-2 border-2 text-xs text-center font-bold ${
                  isOk
                    ? 'bg-[#14331d] border-[#22c55e] text-[#86efac]'
                    : isBad
                      ? 'bg-[#3b1515] border-[#ef4444] text-[#fca5a5]'
                      : val
                        ? 'bg-[#2a3b30] border-[#84cc16] text-white'
                        : 'bg-[#1c241f] border-dashed border-[#465a4c] text-[#6e8072]'
                }`}
              >
                {idx + 1}. {val || '...'}
              </div>
            );
          })}
        </div>

        {/* Pool pilihan organ */}
        <div className="flex flex-wrap gap-2">
          {poolInit.map((org) => {
            const used = selectedOrder.includes(org);
            return (
              <button
                key={org}
                type="button"
                disabled={orderChecked}
                onClick={() => toggleOrgan(org)}
                className={`voxel-btn px-3.5 py-2 text-xs sm:text-sm font-bold ${
                  used ? 'bg-[#0f766e] text-white opacity-60' : 'bg-[#2c3830] text-white'
                }`}
              >
                {org}
              </button>
            );
          })}
        </div>

        {orderChecked && (
          <div className="p-3 bg-[#151c17] border-2 border-[#465a4c] text-xs space-y-1">
            <p className="font-bold text-[#fde047]">
              Benar {orderScore} dari {CORRECT_ORDER.length} posisi.
            </p>
            <p className="text-[#c7d6c9]">
              Urutan benar: {CORRECT_ORDER.join(' → ')}
            </p>
          </div>
        )}

        <div className="flex justify-between">
          {!orderChecked ? (
            <>
              <button
                type="button"
                onClick={() => setSelectedOrder([])}
                className="voxel-btn px-3 py-2 bg-[#334137] text-white text-xs font-bold"
              >
                Ulangi
              </button>
              <button
                type="button"
                disabled={selectedOrder.length < CORRECT_ORDER.length}
                onClick={checkOrder}
                className="voxel-btn px-5 py-2 bg-[#ca8a04] text-[#101612] text-sm font-extrabold"
              >
                Periksa Urutan
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setPhase('enzyme')}
              className="voxel-btn ml-auto px-5 py-2 bg-[#2e7d32] text-white text-sm font-bold"
            >
              Lanjut Bagian B (Enzim & Zat) →
            </button>
          )}
        </div>
      </div>
    );
  }

  const allMatched = ENZYMES.every((e) => Boolean(matches[e.zat]));

  return (
    <div className="space-y-3 max-h-[66vh] overflow-y-auto voxel-scroll pr-1">
      <div className="text-xs text-[#fde047] font-bold">
        Bagian B · Cocokkan 6 Enzim / Zat dengan Fungsinya
      </div>

      <div className="space-y-2.5">
        {ENZYMES.map((e) => {
          const picked = matches[e.zat] || '';
          const ok = enzymeChecked && picked === e.fungsi;
          const bad = enzymeChecked && picked !== e.fungsi;
          return (
            <div
              key={e.zat}
              className={`p-3 border-2 space-y-1.5 ${
                ok
                  ? 'bg-[#14331d] border-[#22c55e]'
                  : bad
                    ? 'bg-[#3b1515] border-[#ef4444]'
                    : 'bg-[#171f1a] border-[#3a4a3f]'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-extrabold text-white text-sm">{e.zat}</span>
                <span className="text-[#93c5fd]">{e.organ}</span>
              </div>
              <select
                disabled={enzymeChecked}
                value={picked}
                onChange={(ev) =>
                  setMatches((prev) => ({ ...prev, [e.zat]: ev.target.value }))
                }
                className="w-full px-3 py-2 bg-[#212a24] border-2 border-[#101612] text-xs text-white focus:outline-none focus:border-[#facc15]"
              >
                <option value="">-- Pilih fungsi --</option>
                {fungsiOptions.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
              {bad && (
                <p className="text-[11px] text-[#86efac]">Seharusnya: {e.fungsi}</p>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex justify-end gap-2 pt-1">
        {!enzymeChecked ? (
          <button
            type="button"
            disabled={!allMatched}
            onClick={() => {
              setEnzymeChecked(true);
              if (enzymeRight >= 5) gameAudio.correct();
              else gameAudio.wrong();
            }}
            className="voxel-btn px-5 py-2 bg-[#ca8a04] text-[#101612] text-sm font-extrabold"
          >
            Periksa Semua Enzim
          </button>
        ) : (
          <button
            type="button"
            onClick={finishAll}
            className="voxel-btn px-5 py-2 bg-[#2e7d32] text-white text-sm font-bold"
          >
            Selesaikan Misi 8 ({orderScore + enzymeRight}/{CORRECT_ORDER.length + ENZYMES.length})
          </button>
        )}
      </div>
    </div>
  );
}
