import type { SessionResultRecord } from '../types';

function escapeCsvCell(val: string | number): string {
  const s = String(val ?? '');
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function downloadSessionResultsCsv(
  results: SessionResultRecord[],
  filenamePrefix = 'hasil_cacing_pencernaan',
): void {
  // Bot TIDAK dihitung di laporan nilai sesuai Bagian 2
  const studentsOnly = results.filter((r) => !r.isBot).sort((a, b) => a.rank - b.rank);
  const headers = [
    'Peringkat',
    'Nama',
    'Email',
    'Misi Selesai',
    'XP',
    'Ronde Terakhir',
    'Apel Dimakan',
    'Kuis Benar',
    'Kuis Salah',
    'Persentase Benar (%)',
  ];
  const rows = studentsOnly.map((r) => {
    const totalQuiz = r.quizOk + r.quizBad;
    const pct = totalQuiz > 0 ? Math.round((r.quizOk / totalQuiz) * 100) : 0;
    return [
      r.rank,
      r.name,
      r.email,
      r.missionsDone,
      r.xp,
      r.roundOut,
      r.apples,
      r.quizOk,
      r.quizBad,
      pct,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStr = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `${filenamePrefix}_${dateStr}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
