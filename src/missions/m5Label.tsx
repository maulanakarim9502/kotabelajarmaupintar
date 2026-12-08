import { useState } from 'react';
import { gameAudio } from '../lib/audio';

interface LabelData {
  nama: string;
  takaranSaji: string;
  sajianPerKemasan: number;
  energiTotal: number;
  lemakTotal: string;
  lemakJenuh: string;
  lemakJenuhAkg: number;
  protein: string;
  karbo: string;
  gula: string;
  natrium: string;
  natriumAkg: number;
}

interface LabelPair {
  id: string;
  judul: string;
  a: LabelData;
  b: LabelData;
  pertanyaan: string;
  opsi: string[];
  kunci: string;
  penjelasan: string;
}

// 3 pasang label Informasi Nilai Gizi fiktif sesuai Bagian 5.6 Misi 5
const LABEL_PAIRS: LabelPair[] = [
  {
    id: 'pair1',
    judul: 'Pasangan 1 · Keripik Kentang',
    a: {
      nama: 'Keripik Krunch-X (A)',
      takaranSaji: '30 g',
      sajianPerKemasan: 3,
      energiTotal: 160,
      lemakTotal: '10 g (15% AKG)',
      lemakJenuh: '5 g',
      lemakJenuhAkg: 25,
      protein: '2 g',
      karbo: '16 g',
      gula: '2 g',
      natrium: '320 mg',
      natriumAkg: 21,
    },
    b: {
      nama: 'Keripik Panggang Sehat (B)',
      takaranSaji: '30 g',
      sajianPerKemasan: 3,
      energiTotal: 130,
      lemakTotal: '4 g (6% AKG)',
      lemakJenuh: '1 g',
      lemakJenuhAkg: 5,
      protein: '3 g',
      karbo: '20 g',
      gula: '1 g',
      natrium: '110 mg',
      natriumAkg: 7,
    },
    pertanyaan: 'Dengan takaran saji sama (30 g), manakah pilihan lebih sehat dan mengapa?',
    opsi: [
      'Produk B, karena %AKG lemak jenuh (5%) dan natrium (7%) jauh lebih rendah',
      'Produk A, karena %AKG lemak jenuh lebih tinggi (25%)',
      'Produk A, karena natrium 320 mg lebih asin',
      'Keduanya sama persis karena jumlah sajiannya 3',
    ],
    kunci: 'Produk B, karena %AKG lemak jenuh (5%) dan natrium (7%) jauh lebih rendah',
    penjelasan: 'Pilih camilan dengan %AKG lemak jenuh dan natrium lebih rendah untuk menjaga kesehatan jantung dan tekanan darah.',
  },
  {
    id: 'pair2',
    judul: 'Pasangan 2 · Minuman Kemasan',
    a: {
      nama: 'Teh Segar Alami (A)',
      takaranSaji: '250 ml',
      sajianPerKemasan: 1,
      energiTotal: 45,
      lemakTotal: '0 g (0% AKG)',
      lemakJenuh: '0 g',
      lemakJenuhAkg: 0,
      protein: '0 g',
      karbo: '11 g',
      gula: '8 g',
      natrium: '20 mg',
      natriumAkg: 1,
    },
    b: {
      nama: 'Minuman Soda Manis (B)',
      takaranSaji: '250 ml',
      sajianPerKemasan: 1,
      energiTotal: 150,
      lemakTotal: '0 g (0% AKG)',
      lemakJenuh: '0 g',
      lemakJenuhAkg: 0,
      protein: '0 g',
      karbo: '38 g',
      gula: '36 g',
      natrium: '75 mg',
      natriumAkg: 5,
    },
    pertanyaan: 'Manakah minuman yang lebih baik dikonsumsi dan apa alasannya?',
    opsi: [
      'Produk A, karena kandungan gula sederhana (8 g) jauh lebih rendah dibanding B (36 g)',
      'Produk B, karena gulanya 36 g membuat lonjakan gula darah',
      'Produk B, karena energi totalnya lebih tinggi tanpa protein',
      'Sama saja karena keduanya 0 g lemak',
    ],
    kunci: 'Produk A, karena kandungan gula sederhana (8 g) jauh lebih rendah dibanding B (36 g)',
    penjelasan: 'Konsumsi gula sederhana berlebihan memicu lonjakan gula darah, risiko diabetes, perut kembung, dan gigi berlubang.',
  },
  {
    id: 'pair3',
    judul: 'Pasangan 3 · Biskuit Gandum',
    a: {
      nama: 'Biskuit Krim Cokelat (A)',
      takaranSaji: '40 g',
      sajianPerKemasan: 2,
      energiTotal: 200,
      lemakTotal: '11 g (16% AKG)',
      lemakJenuh: '6 g',
      lemakJenuhAkg: 30,
      protein: '2 g',
      karbo: '24 g',
      gula: '16 g',
      natrium: '240 mg',
      natriumAkg: 16,
    },
    b: {
      nama: 'Biskuit Oat Ringan (B)',
      takaranSaji: '40 g',
      sajianPerKemasan: 2,
      energiTotal: 170,
      lemakTotal: '5 g (7% AKG)',
      lemakJenuh: '1,5 g',
      lemakJenuhAkg: 8,
      protein: '5 g',
      karbo: '26 g',
      gula: '5 g',
      natrium: '95 mg',
      natriumAkg: 6,
    },
    pertanyaan: 'Jika kamu menghabiskan SELURUH kemasan Produk B (2 sajian), berapa energi totalnya & produk mana lebih sehat?',
    opsi: [
      '340 kkal; Produk B lebih sehat karena lemak jenuh, gula, dan natrium lebih rendah serta protein lebih tinggi',
      '170 kkal; Produk A lebih sehat karena krimnya manis',
      '340 kkal; Produk A lebih sehat karena %AKG lemak jenuh 30%',
      '85 kkal; Keduanya tidak perlu dibaca takaran sajinya',
    ],
    kunci: '340 kkal; Produk B lebih sehat karena lemak jenuh, gula, dan natrium lebih rendah serta protein lebih tinggi',
    penjelasan: '1 sajian B = 170 kkal, sehingga 2 sajian (1 kemasan penuh) = 340 kkal. Selalu cek jumlah sajian per kemasan!',
  },
];

function NutritionBox({ data }: { data: LabelData }) {
  return (
    <div className="bg-[#f8fafc] text-[#0f172a] border-2 border-[#0f172a] p-3 text-xs space-y-1">
      <div className="font-extrabold text-sm border-b-4 border-[#0f172a] pb-1">
        INFORMASI NILAI GIZI
      </div>
      <div className="font-bold text-[#1e3a8a]">{data.nama}</div>
      <div className="flex justify-between border-b border-[#94a3b8] pb-0.5">
        <span>Takaran saji</span>
        <span className="font-mono-num font-bold">{data.takaranSaji}</span>
      </div>
      <div className="flex justify-between border-b-2 border-[#0f172a] pb-1">
        <span>Sajian per kemasan</span>
        <span className="font-mono-num font-bold">{data.sajianPerKemasan}</span>
      </div>
      <div className="flex justify-between font-extrabold text-sm border-b-2 border-[#0f172a] py-0.5">
        <span>Energi total</span>
        <span className="font-mono-num">{data.energiTotal} kkal</span>
      </div>
      <div className="flex justify-between">
        <span>Lemak total</span>
        <span className="font-mono-num">{data.lemakTotal}</span>
      </div>
      <div className="flex justify-between pl-2">
        <span>Lemak jenuh</span>
        <span className={`font-mono-num font-bold ${data.lemakJenuhAkg >= 20 ? 'text-[#b91c1c]' : 'text-[#15803d]'}`}>
          {data.lemakJenuh} ({data.lemakJenuhAkg}% AKG)
        </span>
      </div>
      <div className="flex justify-between">
        <span>Protein</span>
        <span className="font-mono-num">{data.protein}</span>
      </div>
      <div className="flex justify-between">
        <span>Karbohidrat total</span>
        <span className="font-mono-num">{data.karbo}</span>
      </div>
      <div className="flex justify-between pl-2">
        <span>Gula</span>
        <span className="font-mono-num font-bold">{data.gula}</span>
      </div>
      <div className="flex justify-between border-t border-[#94a3b8] pt-0.5">
        <span>Natrium (garam)</span>
        <span className={`font-mono-num font-bold ${data.natriumAkg >= 15 ? 'text-[#b91c1c]' : 'text-[#15803d]'}`}>
          {data.natrium} ({data.natriumAkg}% AKG)
        </span>
      </div>
      <p className="text-[10px] text-[#475569] pt-1 border-t border-[#cbd5e1]">
        *%AKG berdasarkan kebutuhan energi 2.000 kkal.
      </p>
    </div>
  );
}

interface Props {
  onComplete: (score: number, passed: boolean) => void;
}

export default function M5Label({ onComplete }: Props) {
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [okCount, setOkCount] = useState(0);

  const pair = LABEL_PAIRS[idx];

  const handleSelect = (opt: string) => {
    if (selected) return;
    setSelected(opt);
    if (opt === pair.kunci) {
      setOkCount((c) => c + 1);
      gameAudio.correct();
    } else {
      gameAudio.wrong();
    }
  };

  const handleNext = () => {
    if (idx + 1 < LABEL_PAIRS.length) {
      setIdx((i) => i + 1);
      setSelected(null);
    } else {
      const score = Math.round((okCount / LABEL_PAIRS.length) * 100);
      onComplete(score, okCount >= 2);
    }
  };

  return (
    <div className="space-y-3 max-h-[68vh] overflow-y-auto voxel-scroll pr-1">
      <div className="p-2.5 bg-[#171f1a] border-2 border-[#3a4a3f] text-xs text-[#c7d6c9] flex flex-wrap justify-between gap-2">
        <span>
          <strong>Takaran saji</strong> = berat 1x makan · <strong>%AKG</strong> = persen kebutuhan harian (basis 2.000 kkal)
        </span>
        <span className="font-mono-num text-[#fde047]">{pair.judul} ({idx + 1}/3)</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <NutritionBox data={pair.a} />
        <NutritionBox data={pair.b} />
      </div>

      <h4 className="text-sm font-bold text-white">{pair.pertanyaan}</h4>

      <div className="space-y-2">
        {pair.opsi.map((opt) => {
          let cls = 'bg-[#2c3830] hover:bg-[#38483d] text-white';
          if (selected) {
            if (opt === pair.kunci) cls = 'bg-[#2e7d32] text-white';
            else if (opt === selected) cls = 'bg-[#b91c1c] text-white';
            else cls = 'bg-[#1a221d] text-[#8d9d90]';
          }
          return (
            <button
              key={opt}
              type="button"
              onClick={() => handleSelect(opt)}
              className={`voxel-btn w-full px-3.5 py-2.5 text-left text-xs sm:text-sm font-semibold ${cls}`}
            >
              {opt}
            </button>
          );
        })}
      </div>

      {selected && (
        <div className="p-3 bg-[#151c17] border-2 border-[#465a4c] text-xs sm:text-sm space-y-2">
          <p className={`font-bold ${selected === pair.kunci ? 'text-[#4ade80]' : 'text-[#fca5a5]'}`}>
            {selected === pair.kunci ? 'Benar!' : 'Belum tepat.'}
          </p>
          <p className="text-[#dbe7dc]">{pair.penjelasan}</p>
          <button
            type="button"
            onClick={handleNext}
            className="voxel-btn px-5 py-2 bg-[#2e7d32] text-white font-bold text-xs sm:text-sm"
          >
            {idx + 1 < LABEL_PAIRS.length ? 'Lanjut Pasangan Berikutnya →' : 'Selesaikan Misi 5'}
          </button>
        </div>
      )}
    </div>
  );
}
