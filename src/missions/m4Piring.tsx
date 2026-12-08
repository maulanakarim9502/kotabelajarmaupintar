import { useState } from 'react';
import { gameAudio } from '../lib/audio';

interface Props {
  onComplete: (score: number, passed: boolean) => void;
}

export default function M4Piring({ onComplete }: Props) {
  // Proporsi persentase piring (total harus 100%)
  const [sayur, setSayur] = useState(25);
  const [buah, setBuah] = useState(25);
  const [pokok, setPokok] = useState(25);
  const [lauk, setLauk] = useState(25);
  const [susu, setSusu] = useState(false);
  const [checked, setChecked] = useState(false);

  const total = sayur + buah + pokok + lauk;
  const halfPlant = sayur + buah;
  const halfMain = pokok + lauk;

  const checks = [
    { label: 'Total piring tepat 100%', ok: total === 100 },
    { label: 'Sayur + buah menempati separuh piring (45–55%)', ok: halfPlant >= 45 && halfPlant <= 55 },
    { label: 'Sayur lebih banyak daripada buah', ok: sayur > buah },
    { label: 'Makanan pokok + lauk separuh piring (45–55%)', ok: halfMain >= 45 && halfMain <= 55 },
    { label: 'Makanan pokok lebih banyak daripada lauk', ok: pokok > lauk },
    { label: 'Susu / olahannya porsi kecil di gelas', ok: susu },
  ];

  const okCount = checks.filter((c) => c.ok).length;
  const score = Math.round((okCount / checks.length) * 100);
  const passed = okCount === checks.length;

  // Bangun conic-gradient untuk visualisasi piring warna sesuai buku:
  // hijau = sayuran, merah = buah, cokelat = pokok/pati, ungu = protein/lauk
  const safeTotal = Math.max(1, total);
  const p1 = (sayur / safeTotal) * 100;
  const p2 = p1 + (buah / safeTotal) * 100;
  const p3 = p2 + (pokok / safeTotal) * 100;

  const handleCheck = () => {
    setChecked(true);
    if (passed) gameAudio.correct();
    else gameAudio.wrong();
  };

  return (
    <div className="space-y-4">
      <p className="text-xs text-[#c7d6c9]">
        Diet sehat artinya makan seimbang, bukan tidak makan. Atur proporsi piring hingga total{' '}
        <strong className="text-white">100%</strong> sesuai prinsip <strong>Isi Piringku</strong> (S1 hlm. 18–19).
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
        {/* Visual Piring + Gelas Susu */}
        <div className="flex flex-col items-center justify-center gap-3 p-4 bg-[#171f1a] border-2 border-[#3a4a3f]">
          <div className="flex items-end gap-4">
            <div
              className="w-40 h-40 rounded-full border-4 border-[#e5e7eb] shadow-lg relative"
              style={{
                background: `conic-gradient(#16a34a 0% ${p1}%, #dc2626 ${p1}% ${p2}%, #92400e ${p2}% ${p3}%, #7c3aed ${p3}% 100%)`,
              }}
            >
              <div className="absolute inset-11 rounded-full bg-[#171f1a] border-2 border-[#cbd5e1] flex flex-col items-center justify-center">
                <span className={`font-mono-num text-base font-extrabold ${total === 100 ? 'text-[#4ade80]' : 'text-[#f87171]'}`}>
                  {total}%
                </span>
                <span className="text-[10px] text-[#9cb09f]">Total</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setSusu((s) => !s);
                setChecked(false);
                gameAudio.click();
              }}
              className={`w-16 h-24 border-4 flex flex-col items-center justify-center text-xs font-bold transition-colors ${
                susu
                  ? 'bg-[#38bdf8] border-[#e0f2fe] text-[#082f49]'
                  : 'bg-[#1e293b] border-[#64748b] text-[#94a3b8]'
              }`}
            >
              <span>{susu ? 'ISI' : 'KOSONG'}</span>
              <span className="text-[10px] mt-1">Susu</span>
            </button>
          </div>
          <div className="flex flex-wrap justify-center gap-3 text-[11px] text-[#dbe7dc]">
            <span><strong className="text-[#4ade80]">■</strong> Sayur {sayur}%</span>
            <span><strong className="text-[#f87171]">■</strong> Buah {buah}%</span>
            <span><strong className="text-[#d97706]">■</strong> Pokok {pokok}%</span>
            <span><strong className="text-[#c084fc]">■</strong> Lauk {lauk}%</span>
          </div>
        </div>

        {/* Sliders */}
        <div className="space-y-3">
          {[
            { label: 'Sayuran (Hijau)', val: sayur, set: setSayur, accent: '#16a34a' },
            { label: 'Buah-buahan (Merah)', val: buah, set: setBuah, accent: '#dc2626' },
            { label: 'Makanan Pokok / Pati (Cokelat)', val: pokok, set: setPokok, accent: '#b45309' },
            { label: 'Protein / Lauk (Ungu)', val: lauk, set: setLauk, accent: '#7c3aed' },
          ].map((row) => (
            <div key={row.label} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-bold text-white">{row.label}</span>
                <span className="font-mono-num text-[#fde047]">{row.val}%</span>
              </div>
              <input
                type="range"
                min={5}
                max={60}
                step={5}
                value={row.val}
                onChange={(e) => {
                  row.set(Number(e.target.value));
                  setChecked(false);
                }}
                className="w-full"
                style={{ accentColor: row.accent }}
              />
            </div>
          ))}

          <label className="flex items-center gap-2 text-xs text-white font-semibold cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={susu}
              onChange={(e) => {
                setSusu(e.target.checked);
                setChecked(false);
              }}
              className="w-4 h-4 accent-[#38bdf8]"
            />
            Sertakan gelas susu / olahannya (porsi kecil tiap hari)
          </label>
        </div>
      </div>

      {checked && (
        <div className="p-3 bg-[#151c17] border-2 border-[#465a4c] space-y-1.5 text-xs">
          {checks.map((c) => (
            <div key={c.label} className={c.ok ? 'text-[#86efac]' : 'text-[#fca5a5]'}>
              {c.ok ? '✓' : '✗'} {c.label}
            </div>
          ))}
        </div>
      )}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={handleCheck}
          className="voxel-btn px-4 py-2 bg-[#ca8a04] text-[#101612] text-sm font-extrabold"
        >
          Periksa Piring
        </button>
        {checked && passed && (
          <button
            type="button"
            onClick={() => onComplete(score, true)}
            className="voxel-btn px-5 py-2 bg-[#2e7d32] text-white text-sm font-bold"
          >
            Ambil Stempel & XP
          </button>
        )}
      </div>
    </div>
  );
}
