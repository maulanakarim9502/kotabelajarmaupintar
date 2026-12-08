import { useState } from 'react';
import { gameAudio } from '../lib/audio';

interface PatientCase {
  id: string;
  nama: string;
  gejala: string;
  gangguan: string;
  pencegahan: string;
  penjelasan: string;
}

const CASES: PatientCase[] = [
  {
    id: 'c1',
    nama: 'Pasien 1 · Rani (14 th)',
    gejala: 'Setelah makan malam, dada terasa terbakar dan nyeri, mulut terasa pahit, perut kembung, dan kadang batuk kering.',
    gangguan: 'GERD',
    pencegahan: 'Atur pola makan, tidak langsung berbaring setelah makan, dan hindari pemicu asam lambung',
    penjelasan: 'GERD terjadi ketika asam lambung naik ke esofagus.',
  },
  {
    id: 'c2',
    nama: 'Pasien 2 · Pak Hendra (38 th)',
    gejala: 'Nyeri/terbakar di perut bagian atas, kembung, dan mual. Sering mengonsumsi obat pereda nyeri (ibuprofen/aspirin) berlebihan. Hasil tes menunjukkan bakteri Helicobacter pylori.',
    gangguan: 'Borok lambung',
    pencegahan: 'Hindari penggunaan obat antiinflamasi berlebihan dan konsultasi dokter untuk infeksi Helicobacter pylori',
    penjelasan: 'Borok (tukak) lambung merusak lapisan pelindung lambung akibat bakteri Helicobacter pylori atau obat antiinflamasi berlebihan.',
  },
  {
    id: 'c3',
    nama: 'Pasien 3 · Dimas (13 th)',
    gejala: 'Setiap makan roti gandum, mi, atau pasta, perut terasa kembung, diare, tidak nyaman, dan kadang muncul ruam kulit.',
    gangguan: 'Penyakit celiac',
    pencegahan: 'Menghindari makanan yang mengandung gluten (gandum, jelai, gandum hitam)',
    penjelasan: 'Penyakit celiac adalah reaksi autoimun terhadap gluten yang merusak lapisan usus halus.',
  },
  {
    id: 'c4',
    nama: 'Pasien 4 · Nabila (14 th)',
    gejala: 'Setiap habis minum susu sapi segar, perut langsung bergemuruh, banyak gas, keram, kembung, dan diare.',
    gangguan: 'Intoleransi laktosa',
    pencegahan: 'Batasi susu berlaktosa atau pilih produk bebas laktosa karena tubuh kekurangan enzim laktase',
    penjelasan: 'Intoleransi laktosa terjadi akibat kekurangan enzim laktase untuk memecah gula susu (laktosa).',
  },
  {
    id: 'c5',
    nama: 'Pasien 5 · Bagas (13 th)',
    gejala: 'Buang air besar kurang dari 3 kali seminggu, tinja kering dan sulit dikeluarkan. Jarang makan sayur dan kurang minum air.',
    gangguan: 'Sembelit',
    pencegahan: 'Perbanyak makan makanan berserat (sayur/buah) dan cukup minum air putih',
    penjelasan: 'Sembelit (konstipasi) akibat kurang serat & air; jika dibiarkan bisa memicu komplikasi wasir.',
  },
];

const DISORDERS = [
  'GERD',
  'Borok lambung',
  'Penyakit celiac',
  'Intoleransi laktosa',
  'Sembelit',
];

const PREVENTIONS = CASES.map((c) => c.pencegahan);

interface Props {
  onComplete: (score: number, passed: boolean) => void;
}

export default function M7Puskesmas({ onComplete }: Props) {
  const [idx, setIdx] = useState(0);
  const [pickDisorder, setPickDisorder] = useState<string>('');
  const [pickPrev, setPickPrev] = useState<string>('');
  const [checked, setChecked] = useState(false);
  const [points, setPoints] = useState(0);

  const cur = CASES[idx];
  const okD = pickDisorder === cur.gangguan;
  const okP = pickPrev === cur.pencegahan;

  const handleCheck = () => {
    if (!pickDisorder || !pickPrev || checked) return;
    setChecked(true);
    const gained = (okD ? 1 : 0) + (okP ? 1 : 0);
    setPoints((p) => p + gained);
    if (gained === 2) gameAudio.correct();
    else gameAudio.wrong();
  };

  const handleNext = () => {
    if (idx + 1 < CASES.length) {
      setIdx((i) => i + 1);
      setPickDisorder('');
      setPickPrev('');
      setChecked(false);
    } else {
      const score = Math.round((points / (CASES.length * 2)) * 100);
      onComplete(score, score >= 70);
    }
  };

  return (
    <div className="space-y-3 max-h-[68vh] overflow-y-auto voxel-scroll pr-1">
      <div className="flex justify-between text-xs text-[#c7d6c9]">
        <span>{cur.nama}</span>
        <span className="font-mono-num text-[#fde047]">Pasien {idx + 1}/5</span>
      </div>

      <div className="p-3.5 bg-[#171f1a] border-2 border-[#ef4444]">
        <div className="text-[11px] font-bold text-[#fca5a5] mb-1">Keluhan & Gejala</div>
        <p className="text-sm text-white leading-relaxed">{cur.gejala}</p>
      </div>

      <div className="space-y-1.5">
        <div className="text-xs font-bold text-[#fde047]">1. Pilih Nama Gangguan:</div>
        <div className="flex flex-wrap gap-2">
          {DISORDERS.map((d) => (
            <button
              key={d}
              type="button"
              disabled={checked}
              onClick={() => setPickDisorder(d)}
              className={`voxel-btn px-3 py-1.5 text-xs font-bold ${
                checked && d === cur.gangguan
                  ? 'bg-[#2e7d32] text-white'
                  : checked && pickDisorder === d && d !== cur.gangguan
                    ? 'bg-[#b91c1c] text-white'
                    : pickDisorder === d
                      ? 'bg-[#0284c7] text-white'
                      : 'bg-[#2c3830] text-[#e4ece5]'
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="text-xs font-bold text-[#fde047]">2. Pilih Pencegahan / Penanganan Sederhana:</div>
        <div className="space-y-1.5">
          {PREVENTIONS.map((p) => (
            <button
              key={p}
              type="button"
              disabled={checked}
              onClick={() => setPickPrev(p)}
              className={`voxel-btn w-full px-3 py-2 text-left text-xs font-semibold ${
                checked && p === cur.pencegahan
                  ? 'bg-[#2e7d32] text-white'
                  : checked && pickPrev === p && p !== cur.pencegahan
                    ? 'bg-[#b91c1c] text-white'
                    : pickPrev === p
                      ? 'bg-[#0284c7] text-white'
                      : 'bg-[#2c3830] text-[#e4ece5]'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {checked ? (
        <div className="p-3 bg-[#151c17] border-2 border-[#465a4c] text-xs space-y-2">
          <p className={`font-bold ${okD && okP ? 'text-[#4ade80]' : 'text-[#fde047]'}`}>
            {okD && okP
              ? 'Diagnosa & saran tepat!'
              : `Jawaban tepat: ${cur.gangguan}.`}
          </p>
          <p className="text-[#dbe7dc]">{cur.penjelasan}</p>
          <button
            type="button"
            onClick={handleNext}
            className="voxel-btn px-5 py-2 bg-[#2e7d32] text-white font-bold text-xs sm:text-sm"
          >
            {idx + 1 < CASES.length ? 'Pasien Berikutnya →' : 'Selesaikan Misi 7'}
          </button>
        </div>
      ) : (
        <div className="flex justify-end">
          <button
            type="button"
            disabled={!pickDisorder || !pickPrev}
            onClick={handleCheck}
            className="voxel-btn px-5 py-2 bg-[#ca8a04] text-[#101612] font-extrabold text-sm"
          >
            Konfirmasi Diagnosa
          </button>
        </div>
      )}
    </div>
  );
}
