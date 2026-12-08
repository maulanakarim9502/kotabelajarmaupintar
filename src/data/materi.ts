import type { LearningObjective, QuestionTag } from '../types';

export const SUMBER_MATERI = [
  '[S1] Kemendikbudristek (2024). Ilmu Pengetahuan Alam untuk SMP/MTs Kelas VIII (Edisi Revisi), Okky Fajar Tri Maryana, dkk. Bab I "Struktur dan Fungsi Tubuh Makhluk Hidup (Bagian I): Sistem Pencernaan dan Peredaran Darah", subbab A (hlm. 3-21) dan B (hlm. 22-33). buku.kemdikbud.go.id',
  '[S2] Kemendikbudristek (2021). Ilmu Pengetahuan Alam SMP Kelas VIII, Bab 2 "Struktur dan Fungsi Tubuh Makhluk Hidup", subbab A "Makanan dan Sistem Pencernaan" (hlm. 28-53). buku.kemdikbud.go.id',
  '[S3] Buku Panduan Guru IPA SMP Kelas VIII (2021) sebagai rujukan guru.',
  'Rujukan artikel di dalam buku: CNN Indonesia (5 April 2022) untuk contoh kasus GERD; Healthline (Diana Wells, 2017) untuk Fakta Sains.',
];

export const DEFAULT_OBJECTIVES: LearningObjective[] = [
  {
    id: 'tp1',
    code: 'TP1',
    text: 'Menganalisis kebutuhan kalori dan jenis nutrien (karbohidrat, protein, lemak, vitamin, mineral, air) beserta sumber dan fungsinya.',
  },
  {
    id: 'tp2',
    code: 'TP2',
    text: 'Menerapkan prinsip gizi seimbang (Isi Piringku) dan membaca tabel informasi nilai gizi pada kemasan makanan.',
  },
  {
    id: 'tp3',
    code: 'TP3',
    text: 'Menjelaskan organ-organ sistem pencernaan manusia dan fungsinya, serta proses pencernaan mekanik dan kimiawi sampai penyerapan dan pembuangan.',
  },
  {
    id: 'tp4',
    code: 'TP4',
    text: 'Menyebutkan enzim pencernaan, tempat kerjanya, dan zat yang dicerna.',
  },
  {
    id: 'tp5',
    code: 'TP5',
    text: 'Mengidentifikasi gangguan pada sistem pencernaan (GERD, borok lambung, penyakit celiac, intoleransi laktosa, sembelit) serta cara pencegahannya.',
  },
];

export interface MateriCard {
  id: string;
  bagian: 'A' | 'B';
  judul: string;
  tag: QuestionTag;
  ringkasan: string;
  poin: string[];
  ref: string;
}

export const KARTU_MATERI: MateriCard[] = [
  {
    id: 'm-kalori',
    bagian: 'A',
    judul: 'Mengapa Kita Perlu Makan & Kalori',
    tag: 'nutrien',
    ringkasan: 'Makanan berisi zat untuk tumbuh, memperbaiki sel/jaringan rusak, dan sumber energi yang diukur dalam kalori (kal/kkal).',
    poin: [
      'Kebutuhan kalori dipengaruhi usia, jenis kelamin, aktivitas, berat badan, dan kondisi kesehatan.',
      'Remaja butuh sekitar 2.000-2.500 kal per hari; remaja laki-laki lebih besar daripada perempuan.',
      'Belajar membutuhkan sekitar 90 kal; berpikir/menganalisis sekitar 320 kal per hari.',
    ],
    ref: 'S1 hlm. 3-7',
  },
  {
    id: 'm-nutrien',
    bagian: 'A',
    judul: 'Enam Kategori Nutrien',
    tag: 'nutrien',
    ringkasan: 'Nutrien adalah zat dalam makanan yang berisi energi atau bahan mentah untuk proses penting kehidupan.',
    poin: [
      'Karbohidrat (~50% kalori harian): sederhana (gula/glukosa) = energi instan; kompleks = pati (energi tahan lama) & serat (BUKAN nutrien karena tidak dicerna, mempermudah pencernaan).',
      'Protein (10-35% kalori harian): pembangun tubuh, tersusun dari ~20 asam amino (11 dibuat tubuh, 9 esensial dari makanan).',
      'Lemak (<30% kalori harian): energi 2x lipat karbohidrat, pelindung organ & isolator panas. Lemak jenuh (padat), tak jenuh (cair, lemak baik), lemak trans (gorengan, maks 2%).',
      'Vitamin (tanpa energi): larut lemak (A, D, E, K — disimpan) dan larut air (C dan B — dikonsumsi tiap hari).',
      'Mineral (tanpa energi): mengaktifkan enzim. Besi (sel darah merah/oksigen), kalsium (tulang & gigi), magnesium (otot & saraf).',
      'Air (~70% tubuh): mengatur suhu & membuang sisa metabolisme; dianjurkan ~2 liter/hari.',
    ],
    ref: 'S1 hlm. 8-17',
  },
  {
    id: 'm-piring',
    bagian: 'A',
    judul: 'Isi Piringku & Label Informasi Nilai Gizi',
    tag: 'nutrien',
    ringkasan: 'Diet sehat berarti makan makanan sehat dan seimbang, bukan tidak makan.',
    poin: [
      'Isi Piringku: separuh piring sayur & buah (sayur lebih banyak); separuh lainnya makanan pokok & lauk (pokok lebih banyak); susu porsi kecil di gelas.',
      'Label gizi memuat takaran saji, jumlah sajian, energi total, zat gizi, dan %AKG (berdasarkan kebutuhan misal 2.000 kkal).',
      'Pilih camilan dengan %AKG natrium, lemak jenuh, dan gula yang lebih rendah.',
    ],
    ref: 'S1 hlm. 18-21',
  },
  {
    id: 'm-sistem',
    bagian: 'B',
    judul: 'Jalur & Kelompok Fungsi Pencernaan',
    tag: 'mulut',
    ringkasan: 'Panjang sistem pencernaan dari mulut sampai rektum sekitar 9 meter.',
    poin: [
      'Tiga kelompok fungsi: Pencernaan, Penyerapan, dan Pembuangan.',
      'Pencernaan mekanik (fisik oleh otot): terjadi di mulut dan lambung.',
      'Pencernaan kimiawi (dengan enzim): terjadi di mulut, lambung, dan usus halus.',
      'Urutan: Mulut -> Esofagus -> Lambung -> Usus Halus -> Usus Besar -> Rektum -> Anus.',
    ],
    ref: 'S1 hlm. 22-26',
  },
  {
    id: 'm-gangguan',
    bagian: 'B',
    judul: 'Gangguan Sistem Pencernaan',
    tag: 'gangguan',
    ringkasan: 'Menjaga pola makan, serat, air, dan kebersihan melindungi saluran cerna dari berbagai gangguan.',
    poin: [
      'GERD: asam lambung naik ke esofagus, dada terasa terbakar, pahit di mulut.',
      'Borok lambung (tukak/PUD): bakteri Helicobacter pylori & obat antiinflamasi berlebihan (aspirin, ibuprofen).',
      'Penyakit celiac: autoimun terhadap gluten (gandum, jelai, gandum hitam) merusak usus halus.',
      'Intoleransi laktosa: kekurangan enzim laktase untuk memecah gula susu.',
      'Sembelit: kurang serat & air, BAB < 3x/minggu, bisa memicu wasir.',
    ],
    ref: 'S1 hlm. 29-31',
  },
];

export interface OrganStation {
  id: string;
  urutan: number;
  nama: string;
  tag: QuestionTag;
  warna: string;
  jenis: string;
  ringkasan: string;
  detail: string[];
  pertanyaan: string;
  opsi: [string, string, string, string];
  kunci: string;
  penjelasan: string;
}

export const ORGAN_STATIONS: OrganStation[] = [
  {
    id: 'org-mulut',
    urutan: 1,
    nama: 'Mulut',
    tag: 'mulut',
    warna: '#e06c75',
    jenis: 'Pencernaan Mekanik & Kimiawi',
    ringkasan: 'Pintu masuk makanan tempat pengunyahan dan pemecahan pati dimulai.',
    detail: [
      'Gigi memotong, mengoyak, dan mengunyah makanan; lidah mendorong makanan (mekanik).',
      'Kelenjar ludah (saliva) menghasilkan enzim AMILASE yang memecah PATI (karbohidrat kompleks) menjadi GLUKOSA (kimiawi).',
    ],
    pertanyaan: 'Enzim amilase dalam air liur memecah pati menjadi ...',
    opsi: ['Glukosa', 'Asam amino', 'Asam lemak', 'Vitamin K'],
    kunci: 'Glukosa',
    penjelasan: 'Amilase mengubah pati (karbohidrat kompleks) menjadi glukosa.',
  },
  {
    id: 'org-esofagus',
    urutan: 2,
    nama: 'Esofagus (Kerongkongan)',
    tag: 'esofagus',
    warna: '#d19a66',
    jenis: 'Saluran Penghubung',
    ringkasan: 'Saluran berotot penghubung mulut dan lambung.',
    detail: [
      'EPIGLOTIS menutup tenggorokan saat menelan agar makanan tidak masuk saluran napas.',
      'Lendir melicinkan makanan; gerak PERISTALSIS mendorong makanan menuju lambung tanpa bergantung gravitasi.',
    ],
    pertanyaan: 'Katup yang menutup tenggorokan saat menelan adalah ...',
    opsi: ['Vili', 'Epiglotis', 'Rektum', 'Empedu'],
    kunci: 'Epiglotis',
    penjelasan: 'Epiglotis mencegah makanan masuk ke saluran pernapasan.',
  },
  {
    id: 'org-lambung',
    urutan: 3,
    nama: 'Lambung',
    tag: 'lambung',
    warna: '#c678dd',
    jenis: 'Pencernaan Mekanik & Kimiawi',
    ringkasan: 'Kantong otot elastis tempat makanan tinggal sekitar 2 jam atau lebih.',
    detail: [
      'Otot halus dinding lambung mengaduk makanan (mekanik).',
      'Enzim PEPSIN mencerna protein menjadi asam amino.',
      'Asam klorida (HCl) membunuh kuman yang masuk bersama makanan dan membantu kerja pepsin.',
      'Makanan berubah menjadi cairan kental.',
    ],
    pertanyaan: 'Fungsi utama asam klorida (HCl) di lambung adalah ...',
    opsi: ['Memecah pati', 'Membunuh kuman bersama makanan', 'Menyerap air', 'Membuat vitamin K'],
    kunci: 'Membunuh kuman bersama makanan',
    penjelasan: 'HCl membunuh kuman sekaligus membantu enzim pepsin bekerja.',
  },
  {
    id: 'org-hati-pankreas',
    urutan: 4,
    nama: 'Hati, Empedu & Pankreas',
    tag: 'usus_halus',
    warna: '#98c379',
    jenis: 'Organ Aksesori Pencernaan',
    ringkasan: 'Menghasilkan cairan dan enzim penting yang disalurkan ke usus halus.',
    detail: [
      'HATI membuat EMPEDU (disimpan di kantung empedu) untuk memecah lemak menjadi butiran kecil.',
      'PANKREAS menghasilkan AMILASE (karbohidrat -> gula), PROTEASE (protein -> asam amino), dan LIPASE (lemak -> asam lemak).',
    ],
    pertanyaan: 'Organ yang MEMBUAT empedu untuk memecah lemak adalah ...',
    opsi: ['Lambung', 'Hati', 'Usus besar', 'Esofagus'],
    kunci: 'Hati',
    penjelasan: 'Hati membuat empedu, lalu disimpan di kantung empedu sebelum masuk usus halus.',
  },
  {
    id: 'org-usus-halus',
    urutan: 5,
    nama: 'Usus Halus',
    tag: 'usus_halus',
    warna: '#e5c07b',
    jenis: 'Pencernaan Kimiawi & Penyerapan',
    ringkasan: 'Panjang sekitar 6 meter, diameter 2-3 cm; pencernaan kimiawi paling lama.',
    detail: [
      'Dinding dalam berlipat-lipat seperti jari bernama VILI untuk memperluas area penyerapan.',
      'Nutrisi diserap masuk ke darah lalu diedarkan ke seluruh tubuh.',
    ],
    pertanyaan: 'Lipatan seperti jari di usus halus yang memperluas penyerapan disebut ...',
    opsi: ['Epiglotis', 'Peristalsis', 'Vili', 'Saliva'],
    kunci: 'Vili',
    penjelasan: 'Vili memperluas permukaan dinding usus halus agar penyerapan optimal.',
  },
  {
    id: 'org-usus-besar',
    urutan: 6,
    nama: 'Usus Besar',
    tag: 'usus_besar',
    warna: '#56b6c2',
    jenis: 'Penyerapan Air & Pembuangan',
    ringkasan: 'Panjang sekitar 1,5 meter, diameter sekitar 6,5 cm.',
    detail: [
      'Menyerap air dari sisa makanan yang tidak tercerna (misalnya serat).',
      'Bakteri baik di usus besar membantu pembentukan vitamin K.',
    ],
    pertanyaan: 'Vitamin yang dibantu pembentukannya oleh bakteri baik di usus besar adalah ...',
    opsi: ['Vitamin A', 'Vitamin C', 'Vitamin D', 'Vitamin K'],
    kunci: 'Vitamin K',
    penjelasan: 'Bakteri baik usus besar membantu pembentukan vitamin K (pembekuan darah & tulang).',
  },
  {
    id: 'org-rektum-anus',
    urutan: 7,
    nama: 'Rektum & Anus',
    tag: 'usus_besar',
    warna: '#61afef',
    jenis: 'Pembuangan Akhir',
    ringkasan: 'Tahap akhir saluran pencernaan untuk mengeluarkan sisa padat.',
    detail: [
      'REKTUM memadatkan dan menampung sementara sisa makanan menjadi tinja.',
      'Tinja dikeluarkan dari tubuh melalui ANUS.',
    ],
    pertanyaan: 'Bagian yang memadatkan sisa makanan menjadi tinja sebelum keluar lewat anus adalah ...',
    opsi: ['Rektum', 'Pankreas', 'Esofagus', 'Kantung empedu'],
    kunci: 'Rektum',
    penjelasan: 'Rektum memadatkan sisa menjadi tinja lalu dikeluarkan lewat anus.',
  },
];

export const FAKTA_SAINS: string[] = [
  'Manusia memproduksi air liur sekitar dua kaleng soda per hari.',
  'Sistem pencernaan tidak dipengaruhi gravitasi; berdiri terbalik pun makanan tetap menuju lambung berkat dorongan otot (peristalsis).',
  'Lambung sangat elastis, mampu menampung sekitar dua kilogram makanan.',
  'Sendawa mengeluarkan udara berlebih yang tertelan saat makan terlalu cepat atau minum air soda.',
  'Olahraga aerobik baik untuk menjaga kesehatan sistem pencernaan.',
  'Panjang sistem pencernaan manusia dari mulut sampai rektum sekitar 9 meter!',
  'Serat BUKAN termasuk nutrien karena tidak dapat dicerna tubuh, tetapi sangat penting untuk memperlancar pencernaan.',
  'Lemak menghasilkan energi dua kali lipat dibandingkan karbohidrat.',
  'Sekitar 70% tubuh manusia terdiri atas air; dianjurkan minum sekitar 2 liter per hari.',
  'Vitamin A, D, E, K larut dalam lemak (disimpan tubuh), sedangkan vitamin B dan C larut dalam air (harus dikonsumsi tiap hari).',
];

export const FAKTA_PER_TAG: Record<QuestionTag, string[]> = {
  nutrien: [
    'Enam kategori nutrien: karbohidrat, protein, lemak, vitamin, mineral, dan air. Serat bukan nutrien.',
    'Remaja membutuhkan sekitar 2.000-2.500 kal per hari. Sekitar 50% kalori harian berasal dari karbohidrat.',
    'Protein tersusun dari ~20 asam amino: 11 dibuat tubuh dan 9 asam amino esensial harus dari makanan.',
    'Lemak menghasilkan energi 2x lipat karbohidrat. Lemak trans maksimal 2% dan total lemak < 30% kalori harian.',
  ],
  mulut: [
    'Di mulut terjadi pencernaan mekanik (gigi & lidah) dan kimiawi (enzim amilase memecah pati menjadi glukosa).',
    'Manusia memproduksi air liur sekitar dua kaleng soda setiap hari!',
  ],
  esofagus: [
    'Epiglotis menutup tenggorokan saat menelan agar makanan tidak masuk saluran pernapasan.',
    'Gerak peristalsis otot esofagus mendorong makanan ke lambung meski tanpa bantuan gravitasi.',
  ],
  lambung: [
    'Di lambung, enzim pepsin mencerna protein menjadi asam amino dan HCl membunuh kuman.',
    'Makanan berada di lambung sekitar dua jam atau lebih hingga menjadi cairan kental.',
  ],
  usus_halus: [
    'Usus halus panjangnya sekitar 6 meter; vili (lipatan seperti jari) memperluas area penyerapan nutrisi.',
    'Hati membuat empedu untuk memecah lemak; pankreas menghasilkan amilase, protease, dan lipase.',
  ],
  usus_besar: [
    'Usus besar (~1,5 m) menyerap air dan bakteri baik di dalamnya membantu pembentukan vitamin K.',
    'Rektum memadatkan sisa makanan menjadi tinja sebelum dikeluarkan lewat anus.',
  ],
  gangguan: [
    'GERD terjadi saat asam lambung naik ke esofagus. Borok lambung disebabkan bakteri Helicobacter pylori atau obat antiinflamasi berlebihan.',
    'Penyakit celiac adalah autoimun terhadap gluten; intoleransi laktosa akibat kurang enzim laktase.',
    'Sembelit dicegah dengan makan makanan tinggi serat dan cukup minum air putih.',
  ],
};

export interface MissionMeta {
  id: string;
  number: number;
  title: string;
  building: string;
  shortDesc: string;
  xpReward: number;
  tag: QuestionTag;
}

export const MISSIONS_META: MissionMeta[] = [
  { id: 'm1', number: 1, title: 'Tujuan & Peta Konsep', building: 'Balai Informasi', shortDesc: 'Baca kartu materi & jawab 2 soal pengantar', xpReward: 100, tag: 'nutrien' },
  { id: 'm2', number: 2, title: 'Sortir Enam Nutrien', building: 'Pasar Nutrisi', shortDesc: 'Kelompokkan 10 bahan makanan dalam 60 detik', xpReward: 150, tag: 'nutrien' },
  { id: 'm3', number: 3, title: 'Hitung Kalori Sarapan', building: 'Warung Sarapan', shortDesc: 'Racik menu sesuai target kalori NPC (±10%)', xpReward: 150, tag: 'nutrien' },
  { id: 'm4', number: 4, title: 'Susun Isi Piringku', building: 'Dapur Isi Piringku', shortDesc: 'Atur proporsi piring gizi seimbang', xpReward: 140, tag: 'nutrien' },
  { id: 'm5', number: 5, title: 'Bandingkan Label Gizi', building: 'Minimarket Label Gizi', shortDesc: 'Pilih camilan lebih sehat lewat %AKG', xpReward: 150, tag: 'nutrien' },
  { id: 'm6', number: 6, title: 'Tur Saluran Pencernaan', building: 'Museum Tubuh Manusia', shortDesc: 'Kunjungi 7 stasiun organ & kumpulkan kartu', xpReward: 180, tag: 'usus_halus' },
  { id: 'm7', number: 7, title: 'Diagnosa Pasien Kota', building: 'Puskesmas Kota', shortDesc: 'Bantu 5 pasien dengan gangguan pencernaan', xpReward: 160, tag: 'gangguan' },
  { id: 'm8', number: 8, title: 'Rakit Organ & Enzim', building: 'Lab Rakit Pencernaan', shortDesc: 'Urutkan jalur makanan & cocokkan 6 enzim/zat', xpReward: 170, tag: 'lambung' },
];

export function getCosmeticTitle(xp: number): string {
  if (xp >= 900) return 'Profesor Usus';
  if (xp >= 550) return 'Ahli Gizi Junior';
  if (xp >= 250) return 'Pemburu Apel';
  return 'Cacing Kecil';
}

export const TAG_LABELS: Record<QuestionTag, string> = {
  nutrien: 'Makanan & Nutrisi',
  mulut: 'Mulut',
  esofagus: 'Esofagus',
  lambung: 'Lambung',
  usus_halus: 'Usus Halus',
  usus_besar: 'Usus Besar',
  gangguan: 'Gangguan Pencernaan',
};
