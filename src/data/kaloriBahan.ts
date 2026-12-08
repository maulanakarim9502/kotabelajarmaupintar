export interface BahanKalori {
  id: string;
  nama: string;
  kategori: 'Karbohidrat' | 'Protein' | 'Lemak';
  kalPer100g: number;
  infoGizi: string;
  warna: string;
}

// Data kalori persis per 100 gram dari buku IPA SMP Kelas VIII Kemendikbudristek (Bagian 13 A1)
export const DATA_KALORI_BAHAN: BahanKalori[] = [
  // Karbohidrat
  { id: 'nasi', nama: 'Nasi', kategori: 'Karbohidrat', kalPer100g: 130, infoGizi: '28 g karbohidrat', warna: '#f1f5f9' },
  { id: 'ubi', nama: 'Ubi', kategori: 'Karbohidrat', kalPer100g: 90, infoGizi: '20 g karbohidrat', warna: '#d97706' },
  { id: 'jagung', nama: 'Jagung', kategori: 'Karbohidrat', kalPer100g: 130, infoGizi: '19 g karbohidrat', warna: '#eab308' },
  { id: 'singkong', nama: 'Singkong', kategori: 'Karbohidrat', kalPer100g: 159, infoGizi: '38 g karbohidrat', warna: '#d6d3d1' },
  { id: 'roti', nama: 'Roti', kategori: 'Karbohidrat', kalPer100g: 265, infoGizi: '49 g karbohidrat', warna: '#c28141' },
  { id: 'sagu', nama: 'Sagu', kategori: 'Karbohidrat', kalPer100g: 332, infoGizi: '83 g karbohidrat', warna: '#e7e5e4' },
  // Protein
  { id: 'gurame', nama: 'Ikan Gurame', kategori: 'Protein', kalPer100g: 125, infoGizi: '17,5 g protein', warna: '#60a5fa' },
  { id: 'sapi', nama: 'Daging Sapi', kategori: 'Protein', kalPer100g: 250, infoGizi: '26,3 g protein', warna: '#b91c1c' },
  { id: 'tempe', nama: 'Tempe', kategori: 'Protein', kalPer100g: 193, infoGizi: '19 g protein', warna: '#ca8a04' },
  { id: 'telur', nama: 'Telur Rebus', kategori: 'Protein', kalPer100g: 77, infoGizi: '6,3 g protein', warna: '#fde047' },
  { id: 'ayam', nama: 'Daging Ayam', kategori: 'Protein', kalPer100g: 167, infoGizi: '25 g protein', warna: '#fca5a5' },
  { id: 'kacang', nama: 'Kacang Tanah', kategori: 'Protein', kalPer100g: 567, infoGizi: '25 g protein', warna: '#a16207' },
  // Lemak
  { id: 'zaitun', nama: 'Minyak Zaitun', kategori: 'Lemak', kalPer100g: 884, infoGizi: 'Lemak tak jenuh', warna: '#84cc16' },
  { id: 'alpukat', nama: 'Alpukat', kategori: 'Lemak', kalPer100g: 160, infoGizi: 'Lemak tak jenuh', warna: '#4d7c0f' },
  { id: 'santan', nama: 'Santan', kategori: 'Lemak', kalPer100g: 230, infoGizi: 'Lemak jenuh', warna: '#fefce8' },
  { id: 'keju', nama: 'Keju', kategori: 'Lemak', kalPer100g: 420, infoGizi: 'Lemak & kalsium', warna: '#facc15' },
  { id: 'lele', nama: 'Ikan Lele', kategori: 'Lemak', kalPer100g: 240, infoGizi: 'Protein & lemak', warna: '#64748b' },
  { id: 'gorengan', nama: 'Gorengan', kategori: 'Lemak', kalPer100g: 228, infoGizi: 'Lemak trans', warna: '#b45309' },
  { id: 'cumi', nama: 'Cumi-cumi', kategori: 'Lemak', kalPer100g: 92, infoGizi: 'Rendah kalori', warna: '#cbd5e1' },
  { id: 'susu', nama: 'Susu', kategori: 'Lemak', kalPer100g: 50, infoGizi: 'Kalsium & lemak', warna: '#ffffff' },
  { id: 'udang', nama: 'Udang', kategori: 'Lemak', kalPer100g: 144, infoGizi: 'Protein & lemak', warna: '#fb923c' },
  { id: 'tahu', nama: 'Tahu', kategori: 'Lemak', kalPer100g: 78, infoGizi: 'Protein nabati', warna: '#fef3c7' },
];

export type NutrientGroup = 'Karbohidrat' | 'Protein' | 'Lemak' | 'Vitamin' | 'Mineral' | 'Air';

export interface PasarItem {
  id: string;
  nama: string;
  grup: NutrientGroup;
  petunjuk: string;
  warna: string;
}

export const PASAR_ITEMS: PasarItem[] = [
  { id: 'p-nasi', nama: 'Nasi', grup: 'Karbohidrat', petunjuk: 'Kaya pati, sumber energi utama (130 kal/100g)', warna: '#f8fafc' },
  { id: 'p-ubi', nama: 'Ubi', grup: 'Karbohidrat', petunjuk: 'Karbohidrat kompleks, 20 g per 100 g', warna: '#d97706' },
  { id: 'p-roti', nama: 'Roti', grup: 'Karbohidrat', petunjuk: 'Terbuat dari gandum/pati (49 g karbo/100g)', warna: '#c28141' },
  { id: 'p-jagung', nama: 'Jagung', grup: 'Karbohidrat', petunjuk: 'Makanan pokok kaya pati (130 kal/100g)', warna: '#eab308' },
  { id: 'p-singkong', nama: 'Singkong', grup: 'Karbohidrat', petunjuk: 'Umbi sumber energi (38 g karbo/100g)', warna: '#d6d3d1' },
  { id: 'p-sagu', nama: 'Sagu', grup: 'Karbohidrat', petunjuk: 'Kaya karbohidrat (83 g per 100 g)', warna: '#e7e5e4' },
  { id: 'p-gurame', nama: 'Ikan Gurame', grup: 'Protein', petunjuk: 'Protein hewani (17,5 g protein/100g)', warna: '#38bdf8' },
  { id: 'p-telur', nama: 'Telur Rebus', grup: 'Protein', petunjuk: 'Sumber asam amino esensial (6,3 g/100g)', warna: '#fde047' },
  { id: 'p-tempe', nama: 'Tempe', grup: 'Protein', petunjuk: 'Protein nabati dari kedelai (19 g/100g)', warna: '#ca8a04' },
  { id: 'p-ayam', nama: 'Daging Ayam', grup: 'Protein', petunjuk: 'Protein hewani tinggi (25 g/100g)', warna: '#fca5a5' },
  { id: 'p-kacang', nama: 'Kacang Tanah', grup: 'Protein', petunjuk: 'Kaya protein nabati (25 g/100g)', warna: '#a16207' },
  { id: 'p-alpukat', nama: 'Alpukat', grup: 'Lemak', petunjuk: 'Sumber lemak tak jenuh (lemak baik)', warna: '#4d7c0f' },
  { id: 'p-zaitun', nama: 'Minyak Zaitun', grup: 'Lemak', petunjuk: 'Cair pada suhu ruang, lemak tak jenuh', warna: '#84cc16' },
  { id: 'p-santan', nama: 'Santan', grup: 'Lemak', petunjuk: 'Mengandung lemak jenuh (230 kal/100g)', warna: '#fef9c3' },
  { id: 'p-jeruk', nama: 'Jeruk', grup: 'Vitamin', petunjuk: 'Kaya vitamin C untuk kekebalan tubuh', warna: '#f97316' },
  { id: 'p-tomat', nama: 'Tomat', grup: 'Vitamin', petunjuk: 'Sumber vitamin C dan vitamin A', warna: '#ef4444' },
  { id: 'p-sayur', nama: 'Sayuran Hijau', grup: 'Vitamin', petunjuk: 'Sumber vitamin A, C, dan K', warna: '#22c55e' },
  { id: 'p-susu', nama: 'Susu (Kalsium)', grup: 'Mineral', petunjuk: 'Kaya mineral kalsium untuk tulang & gigi', warna: '#e0f2fe' },
  { id: 'p-hati', nama: 'Hati (Zat Besi)', grup: 'Mineral', petunjuk: 'Kaya mineral zat besi untuk sel darah merah', warna: '#881337' },
  { id: 'p-air', nama: 'Air Putih', grup: 'Air', petunjuk: 'Sekitar 70% tubuh manusia, anjuran 2 L/hari', warna: '#0ea5e9' },
];
