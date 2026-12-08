import { useState, useEffect } from 'react';
import { ShieldCheck, AlertCircle, LogIn, Maximize, Minimize } from 'lucide-react';
import { gameAudio } from '../lib/audio';

interface Props {
  backendMode: 'firebase' | 'demo';
  onSignIn: (demoOptions?: { name?: string; email?: string }) => Promise<void>;
  externalNotice?: string | null;
}

export default function LoginPage({ backendMode, onSignIn, externalNotice }: Props) {
  const [demoName, setDemoName] = useState('');
  const [demoEmail, setDemoEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [logoOk, setLogoOk] = useState(true);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);
    if (backendMode === 'demo' && !demoName.trim()) {
      setError('Masukkan nama kamu terlebih dahulu untuk Mode Demo Lokal.');
      return;
    }
    setLoading(true);
    gameAudio.click();
    try {
      await onSignIn(
        backendMode === 'demo'
          ? { name: demoName.trim(), email: demoEmail.trim() || undefined }
          : undefined,
      );
    } catch (err) {
      setError((err as Error)?.message || 'Gagal masuk. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handler);
    return () => document.removeEventListener('fullscreenchange', handler);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    }
  };

  return (
    <div className="w-full h-full overflow-y-auto bg-[#1b2920] flex flex-col items-center justify-center p-4 relative">
      <div className="absolute top-3 right-3 z-20">
        <button
          type="button"
          onClick={toggleFullscreen}
          className="voxel-btn p-2 bg-[#2c3830] text-white flex items-center gap-1.5 text-xs font-bold"
          title={isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}
          aria-label="Layar Penuh"
        >
          {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
          <span className="hidden sm:inline">{isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}</span>
        </button>
      </div>
      {/* Latar kotak pixel halus */}
      <div
        className="pointer-events-none fixed inset-0 opacity-15"
        style={{
          backgroundImage:
            'linear-gradient(to right, #4f7942 1px, transparent 1px), linear-gradient(to bottom, #4f7942 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
      />

      <div className="relative z-10 w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Panel Kiri: Identitas Game & Logo Mau Pintar */}
        <div className="lg:col-span-7 voxel-panel p-6 sm:p-8 flex flex-col justify-between gap-6 bg-[#203025]">
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              {logoOk ? (
                <img
                  src="/assets/aistudio/logo_maupintar_282e2273.png"
                  alt="Logo Mau Pintar Bimbingan Belajar"
                  referrerPolicy="no-referrer"
                  onError={() => setLogoOk(false)}
                  className="w-20 h-20 object-contain shrink-0 bg-white/95 p-1 border-2 border-[#101612]"
                />
              ) : (
                <div className="w-20 h-20 shrink-0 bg-[#facc15] border-2 border-[#101612] flex items-center justify-center font-pixel text-xs text-[#101612] text-center">
                  MP
                </div>
              )}
              <div>
                <p className="text-xs font-bold text-[#fde047]">
                  Mau Pintar Bimbingan Belajar · IPA SMP Kelas VIII
                </p>
                <h1 className="font-pixel text-base sm:text-xl text-white leading-relaxed mt-1">
                  CACING PENCERNAAN
                </h1>
              </div>
            </div>

            <p className="text-lg sm:text-xl font-extrabold text-[#bef264] leading-snug text-balance">
              Kota Petualangan 3D + Arena Rebutan Apel
            </p>
            <p className="text-sm text-[#d4e2d6] leading-relaxed">
              Jelajahi <strong>Kota Nutrisi</strong> bergaya voxel, selesaikan 8 misi materi
              resmi Kemendikbudristek (nutrien, kalori, Isi Piringku, label gizi, organ, enzim, dan
              gangguan pencernaan), lalu bersaing bersama teman di <strong>Gedung Ular</strong>!
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[#36493b] text-center">
            <div>
              <div className="font-mono-num text-xl font-extrabold text-[#fde047]">8</div>
              <div className="text-xs text-[#b7c7b9]">Misi Belajar</div>
            </div>
            <div>
              <div className="font-mono-num text-xl font-extrabold text-[#86efac]">42</div>
              <div className="text-xs text-[#b7c7b9]">Soal Resmi</div>
            </div>
            <div>
              <div className="font-mono-num text-xl font-extrabold text-[#7dd3fc]">N-2</div>
              <div className="text-xs text-[#b7c7b9]">Apel/Ronde</div>
            </div>
          </div>
        </div>

        {/* Panel Kanan: Kotak Login */}
        <div className="lg:col-span-5 voxel-panel p-6 sm:p-7 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold text-white">Masuk ke Game</h2>
              {backendMode === 'demo' && (
                <span className="text-[11px] font-bold px-2 py-0.5 bg-[#854d0e] text-[#fef08a] border border-[#facc15] whitespace-nowrap shrink-0">
                  MODE DEMO LOKAL
                </span>
              )}
            </div>

            {externalNotice && (
              <div className="p-3 bg-[#3f2c12] border-2 border-[#f59e0b] text-xs text-[#fde68a] flex gap-2 items-start">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{externalNotice}</span>
              </div>
            )}

            {error && (
              <div className="p-3 bg-[#3b1515] border-2 border-[#ef4444] text-xs text-[#fecaca] flex gap-2 items-start">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {backendMode === 'firebase' ? (
              <div className="space-y-4 pt-2">
                <p className="text-xs text-[#c7d6c9] leading-relaxed">
                  Gunakan akun Google kamu untuk menyimpan Paspor Belajar, XP, dan bergabung ke sesi
                  multiplayer kelas secara realtime.
                </p>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleSubmit()}
                  className="voxel-btn w-full py-3.5 px-4 bg-white text-[#18211a] font-extrabold text-sm flex items-center justify-center gap-3"
                >
                  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3.2 14.7 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12S6.6 21.8 12 21.8c6.9 0 9.6-4.8 9.6-7.3 0-.5-.1-.9-.1-1.3H12z" />
                  </svg>
                  <span>{loading ? 'Menghubungkan...' : 'Masuk dengan Google'}</span>
                </button>
                <p className="text-[11px] text-[#9cb09f] leading-relaxed">
                  Di HP, jika popup diblokir, login otomatis beralih ke mode halaman penuh Google.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                <p className="text-xs text-[#c7d6c9] leading-relaxed">
                  Variabel Firebase belum diisi, jadi kamu dapat langsung uji coba multiplayer
                  antar-tab browser menggunakan akun demo di bawah.
                </p>
                <div className="space-y-1">
                  <label htmlFor="demo-name" className="block text-xs font-bold text-[#e4ece5]">
                    Nama Lengkap / Panggilan
                  </label>
                  <input
                    id="demo-name"
                    type="text"
                    required
                    maxLength={32}
                    placeholder="Contoh: Budi Santoso"
                    value={demoName}
                    onChange={(e) => setDemoName(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#141b16] border-2 border-[#465a4c] text-sm text-white placeholder-[#6e8072] focus:outline-none focus:border-[#facc15]"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="demo-email" className="block text-xs font-bold text-[#e4ece5]">
                    Email (opsional)
                  </label>
                  <input
                    id="demo-email"
                    type="email"
                    placeholder="budi@sekolah.sch.id"
                    value={demoEmail}
                    onChange={(e) => setDemoEmail(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#141b16] border-2 border-[#465a4c] text-sm text-white placeholder-[#6e8072] focus:outline-none focus:border-[#facc15]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="voxel-btn w-full py-3.5 px-4 bg-[#2e7d32] text-white font-extrabold text-sm flex items-center justify-center gap-2"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{loading ? 'Masuk...' : 'Masuk dengan Google (Demo)'}</span>
                </button>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setDemoName('Andi Pratama');
                      setDemoEmail('andi@demo.maupintar.id');
                    }}
                    className="w-full px-3 py-1.5 text-xs bg-[#2a382e] hover:bg-[#35473a] text-[#c7d6c9] border border-[#465a4c] font-semibold"
                  >
                    Isi Contoh Nama Siswa Demo
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className="pt-3 border-t border-[#36493b] flex items-start gap-2 text-[11px] text-[#9cb09f] leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-[#4ade80] shrink-0 mt-0.5" />
            <span>
              <strong>Privasi & Keamanan Anak:</strong> Hanya menyimpan data minimum (uid, nama,
              foto, email) untuk skor & daftar hadir. Tidak ada fitur chat bebas. Satu akun hanya
              aktif di satu perangkat.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
