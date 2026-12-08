import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  DoorOpen,
  Download,
  Lock,
  LogOut,
  Plus,
  Settings,
  Trash2,
  Upload,
  Users,
  BarChart3,
  ArrowLeftRight,
} from 'lucide-react';
import type {
  AuthUser,
  CityPresence,
  GameSettings,
  LearningObjective,
  LobbyEntry,
  PlayerRecord,
  QuestionDifficulty,
  QuestionItem,
  QuestionTag,
  SessionState,
} from '../types';
import { TAG_LABELS } from '../data/materi';
import {
  clearFailedAttempts,
  getLockRemainingSeconds,
  recordFailedAttempt,
  verifyPasswordHash,
} from '../lib/hash';
import { gameAudio } from '../lib/audio';

interface Props {
  user: AuthUser;
  backendMode: 'firebase' | 'demo';
  players: Record<string, PlayerRecord>;
  presence: Record<string, CityPresence>;
  lobby: Record<string, LobbyEntry>;
  session: SessionState;
  settings: GameSettings;
  objectives: LearningObjective[];
  bankSoal: QuestionItem[];
  ruangGuruHash: string;
  onSaveSettings: (s: GameSettings) => Promise<void>;
  onSaveObjectives: (objs: LearningObjective[]) => Promise<void>;
  onSaveBankSoal: (soal: QuestionItem[]) => Promise<void>;
  onOpenGedung: () => Promise<void>;
  onEnterTeacherRoom: () => void;
  onSwitchRole: () => void;
  onSignOut: () => void;
}

const ALL_TAGS: QuestionTag[] = [
  'nutrien', 'mulut', 'esofagus', 'lambung', 'usus_halus', 'usus_besar', 'gangguan',
];

export default function TeacherWeb({
  user,
  backendMode,
  players,
  presence,
  lobby,
  session,
  settings,
  objectives,
  bankSoal,
  ruangGuruHash,
  onSaveSettings,
  onSaveObjectives,
  onSaveBankSoal,
  onOpenGedung,
  onEnterTeacherRoom,
  onSwitchRole,
  onSignOut,
}: Props) {
  const [tab, setTab] = useState<'dashboard' | 'settings' | 'materi' | 'soal'>('dashboard');
  const [draftSettings, setDraftSettings] = useState<GameSettings>(settings);
  const [draftObj, setDraftObj] = useState<LearningObjective[]>(objectives);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Modal sandi tahap 2 (Ruang Guru)
  const [askRoomPass, setAskRoomPass] = useState(false);
  const [roomPass, setRoomPass] = useState('');
  const [roomErr, setRoomErr] = useState<string | null>(null);
  const [lockSec, setLockSec] = useState(() => getLockRemainingSeconds('ruangGuru'));

  // Form tambah soal baru
  const [newQ, setNewQ] = useState<{
    pertanyaan: string;
    a: string;
    b: string;
    c: string;
    d: string;
    kunciIdx: number;
    penjelasan: string;
    tag: QuestionTag;
    tingkat: QuestionDifficulty;
    ref: string;
  }>({
    pertanyaan: '',
    a: '',
    b: '',
    c: '',
    d: '',
    kunciIdx: 0,
    penjelasan: '',
    tag: 'nutrien',
    tingkat: 'mudah',
    ref: 'S1',
  });

  useEffect(() => {
    setDraftSettings(settings);
  }, [settings]);

  useEffect(() => {
    setDraftObj(objectives);
  }, [objectives]);

  useEffect(() => {
    if (lockSec <= 0) return;
    const t = window.setInterval(() => {
      const rem = getLockRemainingSeconds('ruangGuru');
      setLockSec(rem);
      if (rem <= 0) clearInterval(t);
    }, 1000);
    return () => clearInterval(t);
  }, [lockSec]);

  const flash = (msg: string) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(null), 2600);
  };

  const onlineInCity = useMemo(
    () =>
      Object.values(presence).filter(
        (p) => p && Date.now() - (p.updatedAt || 0) < 25_000 && p.zone !== 'lobby',
      ).length,
    [presence],
  );
  const lobbyCount = Object.keys(lobby).length;

  const studentRows = useMemo(() => {
    return Object.values(players)
      .filter((p) => p && p.role !== 'teacher')
      .map((p) => {
        const progVals = Object.values(p.progress || {});
        const done = progVals.filter((x) => x?.done).length;
        const best = progVals.reduce((m, x) => Math.max(m, x?.score || 0), 0);
        return { ...p, done, best };
      })
      .sort((a, b) => (b.xp || 0) - (a.xp || 0));
  }, [players]);

  // Diagnostik topik yang paling sering salah (Bagian 9)
  const diagnostics = useMemo(() => {
    const agg: Record<string, { ok: number; bad: number }> = {};
    for (const t of ALL_TAGS) agg[t] = { ok: 0, bad: 0 };
    for (const p of Object.values(players)) {
      if (!p?.quizStats) continue;
      for (const [tag, st] of Object.entries(p.quizStats)) {
        if (!agg[tag]) agg[tag] = { ok: 0, bad: 0 };
        agg[tag].ok += st.ok || 0;
        agg[tag].bad += st.bad || 0;
      }
    }
    return ALL_TAGS.map((tag) => {
      const { ok, bad } = agg[tag];
      const total = ok + bad;
      const wrongPct = total > 0 ? Math.round((bad / total) * 100) : 0;
      return { tag, label: TAG_LABELS[tag], ok, bad, total, wrongPct };
    }).sort((a, b) => b.bad - a.bad || b.wrongPct - a.wrongPct);
  }, [players]);

  const handleVerifyRoomPass = async (e: React.FormEvent) => {
    e.preventDefault();
    const rem = getLockRemainingSeconds('ruangGuru');
    if (rem > 0) {
      setLockSec(rem);
      setRoomErr(`Terkunci! Tunggu ${rem} detik.`);
      return;
    }
    const ok = await verifyPasswordHash(roomPass, ruangGuruHash);
    if (ok) {
      clearFailedAttempts('ruangGuru');
      gameAudio.correct();
      setAskRoomPass(false);
      setRoomPass('');
      onEnterTeacherRoom();
    } else {
      gameAudio.wrong();
      const res = recordFailedAttempt('ruangGuru');
      if (res.lockedSeconds > 0) {
        setLockSec(res.lockedSeconds);
        setRoomErr(`5 kali salah! Dikunci selama ${res.lockedSeconds} detik.`);
      } else {
        setRoomErr(`Sandi Ruang Guru salah. Sisa percobaan: ${res.attemptsLeft} kali.`);
      }
      setRoomPass('');
    }
  };

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQ.pertanyaan.trim() || !newQ.a.trim() || !newQ.b.trim() || !newQ.c.trim() || !newQ.d.trim()) {
      return;
    }
    const opsi: [string, string, string, string] = [
      newQ.a.trim(),
      newQ.b.trim(),
      newQ.c.trim(),
      newQ.d.trim(),
    ];
    const item: QuestionItem = {
      id: `Q${Date.now().toString().slice(-4)}`,
      tingkat: newQ.tingkat,
      tag: newQ.tag,
      pertanyaan: newQ.pertanyaan.trim(),
      opsi,
      kunci: opsi[newQ.kunciIdx],
      penjelasan: newQ.penjelasan.trim() || 'Sesuai materi IPA SMP Kelas VIII.',
      ref: newQ.ref.trim() || 'Guru',
    };
    await onSaveBankSoal([item, ...bankSoal]);
    setNewQ({
      pertanyaan: '',
      a: '',
      b: '',
      c: '',
      d: '',
      kunciIdx: 0,
      penjelasan: '',
      tag: 'nutrien',
      tingkat: 'mudah',
      ref: 'S1',
    });
    flash('Soal baru berhasil ditambahkan.');
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(bankSoal, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bank_soal_cacing_pencernaan.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const importJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) throw new Error('Format harus berupa array JSON soal.');
        const valid = parsed.filter(
          (q) =>
            q &&
            typeof q.pertanyaan === 'string' &&
            Array.isArray(q.opsi) &&
            q.opsi.length === 4 &&
            typeof q.kunci === 'string',
        ) as QuestionItem[];
        if (valid.length === 0) throw new Error('Tidak ada soal valid ditemukan.');
        await onSaveBankSoal(valid);
        flash(`Berhasil mengimpor ${valid.length} soal.`);
      } catch (err) {
        flash(`Gagal impor: ${(err as Error).message}`);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="w-full h-full overflow-y-auto bg-[#151e18] text-[#eef2ee] voxel-scroll">
      {/* Header 3-zone bersih */}
      <header className="sticky top-0 z-20 bg-[#1c2820] border-b-2 border-[#101612] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 shrink-0">
          <img
            src="/assets/aistudio/logo_maupintar_282e2273.png"
            alt="Mau Pintar"
            referrerPolicy="no-referrer"
            className="w-9 h-9 bg-white p-0.5 border border-[#101612] object-contain"
          />
          <span className="font-pixel text-xs sm:text-sm text-[#fde047] whitespace-nowrap">
            WEB GURU
          </span>
        </div>

        <nav className="flex items-center gap-4 text-xs sm:text-sm font-bold">
          {(
            [
              { id: 'dashboard', label: 'Dashboard' },
              { id: 'settings', label: 'Pengaturan' },
              { id: 'materi', label: 'Tujuan & Materi' },
              { id: 'soal', label: `Bank Soal (${bankSoal.length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`whitespace-nowrap pb-1 border-b-2 transition-colors ${
                tab === item.id
                  ? 'border-[#84cc16] text-[#bef264]'
                  : 'border-transparent text-[#b7c7b9] hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setAskRoomPass(true);
              setRoomErr(null);
            }}
            className="voxel-btn px-3.5 py-2 bg-[#ca8a04] text-[#101612] text-xs font-extrabold whitespace-nowrap flex items-center gap-1.5"
          >
            <Lock className="w-3.5 h-3.5" />
            Masuk Ruang Guru
          </button>
          <button
            type="button"
            onClick={onSwitchRole}
            className="voxel-btn p-2 bg-[#2c3830] text-white"
            title="Ganti Peran"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="voxel-btn p-2 bg-[#334137] text-white"
            title="Keluar"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#9cb09f]">
          <span>
            Login sebagai <strong className="text-white">{user.name}</strong> ({user.email})
            {backendMode === 'demo' && ' · MODE DEMO LOKAL'}
          </span>
          <button
            type="button"
            onClick={async () => {
              await onOpenGedung();
              flash('GEDUNG ULAR kini DIBUKA! Siswa dapat masuk lobby.');
            }}
            className={`voxel-btn px-4 py-2 text-xs font-extrabold flex items-center gap-1.5 ${
              session.status === 'lobby_open'
                ? 'bg-[#2e7d32] text-white'
                : 'bg-[#4d7c0f] text-white'
            }`}
          >
            <DoorOpen className="w-4 h-4" />
            {session.status === 'lobby_open'
              ? 'Gedung Ular Sudah Terbuka'
              : 'Buka Gedung Ular'}
          </button>
        </div>

        {savedNotice && (
          <div className="p-3 bg-[#14331d] border-2 border-[#22c55e] text-xs font-bold text-[#bbf7d0]">
            {savedNotice}
          </div>
        )}

        {/* TAB DASHBOARD */}
        {tab === 'dashboard' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="voxel-panel p-4">
                <div className="text-xs text-[#9cb09f] flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" /> Online di Kota
                </div>
                <div className="font-mono-num text-2xl font-extrabold text-white mt-1">
                  {onlineInCity}
                </div>
              </div>
              <div className="voxel-panel p-4">
                <div className="text-xs text-[#9cb09f]">Siap di Lobby</div>
                <div className="font-mono-num text-2xl font-extrabold text-[#bef264] mt-1">
                  {lobbyCount}
                </div>
              </div>
              <div className="voxel-panel p-4">
                <div className="text-xs text-[#9cb09f]">Total Siswa Tercatat</div>
                <div className="font-mono-num text-2xl font-extrabold text-[#7dd3fc] mt-1">
                  {studentRows.length}
                </div>
              </div>
              <div className="voxel-panel p-4">
                <div className="text-xs text-[#9cb09f]">Status Sesi</div>
                <div className="text-base font-extrabold text-[#fde047] mt-2 uppercase">
                  {session.status}
                </div>
              </div>
            </div>

            {/* Tabel Kemajuan Siswa */}
            <div className="voxel-panel p-4 sm:p-5 space-y-3">
              <h2 className="text-base font-extrabold text-white">Ringkasan Kemajuan Misi Siswa</h2>
              {studentRows.length === 0 ? (
                <p className="text-xs text-[#9cb09f] py-4">
                  Belum ada siswa yang masuk. Buka tab baru untuk uji coba siswa di Mode Demo Lokal.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs sm:text-sm text-left">
                    <thead className="text-[#9cb09f] border-b border-[#36493b]">
                      <tr>
                        <th className="py-2 pr-3">Nama</th>
                        <th className="py-2 pr-3">Email</th>
                        <th className="py-2 pr-3 font-mono-num">Misi Selesai</th>
                        <th className="py-2 pr-3 font-mono-num">XP</th>
                        <th className="py-2 font-mono-num">Skor Terbaik</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#2a362e]">
                      {studentRows.map((s) => (
                        <tr key={s.uid}>
                          <td className="py-2 pr-3 font-bold text-white">{s.name}</td>
                          <td className="py-2 pr-3 text-[#9cb09f]">{s.email}</td>
                          <td className="py-2 pr-3 font-mono-num text-[#86efac]">{s.done} / 8</td>
                          <td className="py-2 pr-3 font-mono-num text-[#fde047]">{s.xp || 0}</td>
                          <td className="py-2 font-mono-num">{s.best}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Diagnostik Topik Paling Sering Salah (Bagian 9) */}
            <div className="voxel-panel p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#fde047]" />
                <h2 className="text-base font-extrabold text-white">
                  Diagnostik: Topik yang Paling Sering Salah (Kuis Cepat)
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {diagnostics.map((d) => (
                  <div key={d.tag} className="p-3 bg-[#171f1a] border border-[#324036] space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="font-bold text-white">{d.label}</span>
                      <span className="font-mono-num text-[#c7d6c9]">
                        Salah {d.bad} / {d.total} ({d.wrongPct}%)
                      </span>
                    </div>
                    <div className="h-2 bg-[#101612] overflow-hidden">
                      <div
                        className="h-full bg-[#ef4444]"
                        style={{ width: `${d.wrongPct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB PENGATURAN */}
        {tab === 'settings' && (
          <div className="voxel-panel p-5 space-y-5 max-w-2xl">
            <div className="flex items-center gap-2">
              <Settings className="w-4 h-4 text-[#fde047]" />
              <h2 className="text-base font-extrabold text-white">Pengaturan Sesi & Arena</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
              <label className="space-y-1">
                <span className="font-bold text-white block">
                  Syarat Minimal Misi Masuk Gedung ({draftSettings.minMisi})
                </span>
                <input
                  type="range"
                  min={0}
                  max={8}
                  value={draftSettings.minMisi}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, minMisi: Number(e.target.value) })
                  }
                  className="w-full accent-[#84cc16]"
                />
                <span className="text-[11px] text-[#9cb09f]">Set 0 jika ingin uji arena langsung</span>
              </label>

              <label className="space-y-1">
                <span className="font-bold text-white block">
                  Kecepatan Cacing ({draftSettings.speed} sel/detik)
                </span>
                <input
                  type="range"
                  min={4}
                  max={12}
                  value={draftSettings.speed}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, speed: Number(e.target.value) })
                  }
                  className="w-full accent-[#84cc16]"
                />
              </label>

              <label className="space-y-1">
                <span className="font-bold text-white block">
                  Durasi Ronde ({draftSettings.roundSeconds} detik)
                </span>
                <input
                  type="range"
                  min={20}
                  max={90}
                  step={5}
                  value={draftSettings.roundSeconds}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, roundSeconds: Number(e.target.value) })
                  }
                  className="w-full accent-[#84cc16]"
                />
              </label>

              <label className="space-y-1">
                <span className="font-bold text-white block">
                  Durasi Kuis Cepat ({draftSettings.quizSeconds} detik)
                </span>
                <input
                  type="range"
                  min={4}
                  max={15}
                  value={draftSettings.quizSeconds}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, quizSeconds: Number(e.target.value) })
                  }
                  className="w-full accent-[#84cc16]"
                />
              </label>

              <label className="space-y-1">
                <span className="font-bold text-white block">Ukuran Arena</span>
                <select
                  value={draftSettings.arenaMode}
                  onChange={(e) =>
                    setDraftSettings({
                      ...draftSettings,
                      arenaMode: e.target.value as GameSettings['arenaMode'],
                    })
                  }
                  className="w-full px-3 py-2 bg-[#141b16] border-2 border-[#465a4c] text-white text-xs"
                >
                  <option value="auto">Otomatis (24 / 32 / 40)</option>
                  <option value="24">Manual 24x24</option>
                  <option value="32">Manual 32x32</option>
                  <option value="40">Manual 40x40</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="font-bold text-white block">Tingkat Kesulitan Soal</span>
                <select
                  value={draftSettings.difficulty}
                  onChange={(e) =>
                    setDraftSettings({
                      ...draftSettings,
                      difficulty: e.target.value as GameSettings['difficulty'],
                    })
                  }
                  className="w-full px-3 py-2 bg-[#141b16] border-2 border-[#465a4c] text-white text-xs"
                >
                  <option value="campuran">Campuran (Semua)</option>
                  <option value="mudah">Mudah</option>
                  <option value="sulit">Sulit</option>
                </select>
              </label>
            </div>

            <div className="space-y-2 pt-2 border-t border-[#324036] text-xs sm:text-sm">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draftSettings.quizOn}
                  onChange={(e) => setDraftSettings({ ...draftSettings, quizOn: e.target.checked })}
                  className="w-4 h-4 accent-[#84cc16]"
                />
                <span>Aktifkan Kuis Cepat saat mengambil apel di arena</span>
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draftSettings.fullName}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, fullName: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#84cc16]"
                />
                <span>Tampilkan nama lengkap siswa (default: nama depan saja)</span>
              </label>
            </div>

            <button
              type="button"
              onClick={async () => {
                await onSaveSettings(draftSettings);
                flash('Pengaturan sesi tersimpan ke database.');
              }}
              className="voxel-btn px-6 py-2.5 bg-[#2e7d32] text-white text-sm font-extrabold"
            >
              Simpan Pengaturan
            </button>
          </div>
        )}

        {/* TAB EDIT TUJUAN PEMBELAJARAN */}
        {tab === 'materi' && (
          <div className="voxel-panel p-5 space-y-4">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#fde047]" />
              <h2 className="text-base font-extrabold text-white">Edit Tujuan Pembelajaran</h2>
            </div>
            <div className="space-y-3">
              {draftObj.map((tp, idx) => (
                <div key={tp.id} className="space-y-1">
                  <label className="text-xs font-bold text-[#fde047]">{tp.code}</label>
                  <textarea
                    rows={2}
                    value={tp.text}
                    onChange={(e) => {
                      const next = [...draftObj];
                      next[idx] = { ...tp, text: e.target.value };
                      setDraftObj(next);
                    }}
                    className="w-full px-3 py-2 bg-[#141b16] border-2 border-[#465a4c] text-xs sm:text-sm text-white"
                  />
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={async () => {
                await onSaveObjectives(draftObj);
                flash('Tujuan Pembelajaran berhasil diperbarui.');
              }}
              className="voxel-btn px-6 py-2.5 bg-[#2e7d32] text-white text-sm font-extrabold"
            >
              Simpan Tujuan Pembelajaran
            </button>
          </div>
        )}

        {/* TAB BANK SOAL */}
        {tab === 'soal' && (
          <div className="space-y-5">
            <div className="voxel-panel p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-white">Tambah Soal Baru</h2>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={exportJson}
                    className="voxel-btn px-3 py-1.5 bg-[#0284c7] text-white text-xs font-bold flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" /> Ekspor JSON
                  </button>
                  <label className="voxel-btn px-3 py-1.5 bg-[#334137] text-white text-xs font-bold flex items-center gap-1 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" /> Impor JSON
                    <input
                      type="file"
                      accept="application/json"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) importJson(f);
                      }}
                    />
                  </label>
                </div>
              </div>

              <form onSubmit={handleAddQuestion} className="space-y-3 text-xs">
                <input
                  type="text"
                  required
                  placeholder="Tulis pertanyaan..."
                  value={newQ.pertanyaan}
                  onChange={(e) => setNewQ({ ...newQ, pertanyaan: e.target.value })}
                  className="w-full px-3 py-2 bg-[#141b16] border-2 border-[#465a4c] text-white"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(['a', 'b', 'c', 'd'] as const).map((k, i) => (
                    <input
                      key={k}
                      type="text"
                      required
                      placeholder={`Opsi ${k.toUpperCase()}`}
                      value={newQ[k]}
                      onChange={(e) => setNewQ({ ...newQ, [k]: e.target.value })}
                      className="px-3 py-2 bg-[#141b16] border-2 border-[#465a4c] text-white"
                    />
                  ))}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <select
                    value={newQ.kunciIdx}
                    onChange={(e) => setNewQ({ ...newQ, kunciIdx: Number(e.target.value) })}
                    className="px-2 py-2 bg-[#141b16] border-2 border-[#465a4c] text-white"
                  >
                    <option value={0}>Kunci: A</option>
                    <option value={1}>Kunci: B</option>
                    <option value={2}>Kunci: C</option>
                    <option value={3}>Kunci: D</option>
                  </select>
                  <select
                    value={newQ.tag}
                    onChange={(e) => setNewQ({ ...newQ, tag: e.target.value as QuestionTag })}
                    className="px-2 py-2 bg-[#141b16] border-2 border-[#465a4c] text-white"
                  >
                    {ALL_TAGS.map((t) => (
                      <option key={t} value={t}>
                        {TAG_LABELS[t]}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newQ.tingkat}
                    onChange={(e) =>
                      setNewQ({ ...newQ, tingkat: e.target.value as QuestionDifficulty })
                    }
                    className="px-2 py-2 bg-[#141b16] border-2 border-[#465a4c] text-white"
                  >
                    <option value="mudah">Mudah</option>
                    <option value="sedang">Sedang</option>
                    <option value="sulit">Sulit</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Ref (mis. S1 hlm. 9)"
                    value={newQ.ref}
                    onChange={(e) => setNewQ({ ...newQ, ref: e.target.value })}
                    className="px-2 py-2 bg-[#141b16] border-2 border-[#465a4c] text-white"
                  />
                </div>
                <input
                  type="text"
                  placeholder="Penjelasan singkat (1 kalimat)"
                  value={newQ.penjelasan}
                  onChange={(e) => setNewQ({ ...newQ, penjelasan: e.target.value })}
                  className="w-full px-3 py-2 bg-[#141b16] border-2 border-[#465a4c] text-white"
                />
                <button
                  type="submit"
                  className="voxel-btn px-4 py-2 bg-[#2e7d32] text-white font-extrabold flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" /> Tambah Soal
                </button>
              </form>
            </div>

            <div className="voxel-panel p-4 space-y-2 max-h-[50vh] overflow-y-auto voxel-scroll">
              {bankSoal.map((q) => (
                <div
                  key={q.id}
                  className="p-3 bg-[#171f1a] border border-[#324036] flex items-start justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="text-[#9cb09f]">
                      <span className="font-mono-num text-[#fde047]">{q.id}</span> · {q.tag} ·{' '}
                      {q.tingkat} · {q.ref}
                    </div>
                    <div className="font-bold text-white">{q.pertanyaan}</div>
                    <div className="text-[#86efac]">Kunci: {q.kunci}</div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await onSaveBankSoal(bankSoal.filter((x) => x.id !== q.id));
                      flash(`Soal ${q.id} dihapus.`);
                    }}
                    className="p-1.5 text-[#f87171] hover:bg-[#3b1515] border border-transparent hover:border-[#ef4444]"
                    aria-label={`Hapus soal ${q.id}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Modal Sandi Tahap 2 - Ruang Guru */}
      {askRoomPass && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <form
            onSubmit={handleVerifyRoomPass}
            className="w-full max-w-md voxel-panel p-6 space-y-4"
          >
            <div className="flex items-center gap-2 text-sm font-extrabold text-[#fde047]">
              <Lock className="w-4 h-4" />
              <span>Verifikasi Sandi Tahap 2 — Ruang Guru</span>
            </div>
            <p className="text-xs text-[#c7d6c9]">
              Ruang Guru bertindak sebagai HOST permainan arena (kontrol mulai, bot, proyektor
              kelas, dan unduh nilai CSV).
            </p>
            <input
              type="password"
              autoFocus
              disabled={lockSec > 0}
              placeholder="Masukkan kata sandi Ruang Guru"
              value={roomPass}
              onChange={(e) => setRoomPass(e.target.value)}
              className="w-full px-3 py-2.5 bg-[#141b16] border-2 border-[#465a4c] text-sm text-white focus:outline-none focus:border-[#facc15]"
            />
            {roomErr && <p className="text-xs font-bold text-[#fca5a5]">{roomErr}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setAskRoomPass(false);
                  setRoomPass('');
                }}
                className="voxel-btn px-4 py-2 bg-[#334137] text-white text-xs font-bold"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={!roomPass || lockSec > 0}
                className="voxel-btn px-5 py-2 bg-[#ca8a04] text-[#101612] text-xs font-extrabold"
              >
                Masuk Ruang Guru
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
