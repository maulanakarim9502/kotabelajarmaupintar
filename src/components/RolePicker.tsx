import { useEffect, useState } from 'react';
import { GraduationCap, Lock, LogOut, User, Maximize, Minimize } from 'lucide-react';
import type { AuthUser } from '../types';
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
  webGuruHash: string;
  onPickStudent: () => void;
  onPickTeacher: () => void;
  onSignOut: () => void;
}

export default function RolePicker({
  user,
  backendMode,
  webGuruHash,
  onPickStudent,
  onPickTeacher,
  onSignOut,
}: Props) {
  const [askPass, setAskPass] = useState(false);
  const [passInput, setPassInput] = useState('');
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [lockSec, setLockSec] = useState(() => getLockRemainingSeconds('webGuru'));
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

  useEffect(() => {
    if (lockSec <= 0) return;
    const t = window.setInterval(() => {
      const rem = getLockRemainingSeconds('webGuru');
      setLockSec(rem);
      if (rem <= 0) clearInterval(t);
    }, 1000);
    return () => clearInterval(t);
  }, [lockSec]);

  const handleTeacherSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const rem = getLockRemainingSeconds('webGuru');
    if (rem > 0) {
      setLockSec(rem);
      setErrMsg(`Terlalu banyak percobaan salah. Tunggu ${rem} detik.`);
      return;
    }
    setChecking(true);
    setErrMsg(null);
    const ok = await verifyPasswordHash(passInput, webGuruHash);
    setChecking(false);
    if (ok) {
      clearFailedAttempts('webGuru');
      gameAudio.correct();
      onPickTeacher();
    } else {
      gameAudio.wrong();
      const res = recordFailedAttempt('webGuru');
      if (res.lockedSeconds > 0) {
        setLockSec(res.lockedSeconds);
        setErrMsg(`5 kali salah! Akses dikunci selama ${res.lockedSeconds} detik.`);
      } else {
        setErrMsg(`Kata sandi Web Guru salah. Sisa percobaan: ${res.attemptsLeft} kali.`);
      }
      setPassInput('');
    }
  };

  return (
    <div className="w-full h-full overflow-y-auto bg-[#1b2920] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-2xl voxel-panel p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#36493b]">
          <div className="flex items-center gap-3">
            <img
              src={user.photo}
              alt={user.name}
              referrerPolicy="no-referrer"
              className="w-12 h-12 border-2 border-[#101612] object-cover bg-[#2c3830]"
            />
            <div>
              <div className="text-sm font-extrabold text-white">{user.name}</div>
              <div className="text-xs text-[#9cb09f]">
                {user.email}
                {backendMode === 'demo' && ' · MODE DEMO LOKAL'}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleFullscreen}
              className="voxel-btn px-3 py-1.5 bg-[#2c3830] text-xs text-white font-bold flex items-center gap-1.5"
              title={isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}
            >
              {isFullscreen ? <Minimize className="w-3.5 h-3.5" /> : <Maximize className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{isFullscreen ? 'Keluar' : 'Layar Penuh'}</span>
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="voxel-btn px-3 py-1.5 bg-[#334137] text-xs text-white font-bold flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              Keluar
            </button>
          </div>
        </div>

        <div className="text-center space-y-1">
          <h1 className="font-pixel text-sm sm:text-base text-[#fde047]">PILIH PERAN KAMU</h1>
          <p className="text-xs sm:text-sm text-[#c7d6c9]">
            Masuk sebagai siswa untuk menjelajah Kota Nutrisi, atau guru untuk mengelola sesi kelas.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => {
              gameAudio.click();
              onPickStudent();
            }}
            className="voxel-btn p-6 bg-[#2e7d32] text-white text-left space-y-3"
          >
            <User className="w-9 h-9 text-[#fef08a]" />
            <div>
              <div className="text-lg font-extrabold">Saya Siswa</div>
              <p className="text-xs text-[#dcfce7] mt-1 leading-relaxed">
                Jelajahi Kota Nutrisi 3D, kerjakan 8 misi belajar, kumpulkan stempel & masuk Gedung
                Ular.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              gameAudio.click();
              setAskPass(true);
              setErrMsg(null);
            }}
            className="voxel-btn p-6 bg-[#1e3a5f] text-white text-left space-y-3"
          >
            <GraduationCap className="w-9 h-9 text-[#fde047]" />
            <div>
              <div className="text-lg font-extrabold">Saya Guru</div>
              <p className="text-xs text-[#dbeafe] mt-1 leading-relaxed">
                Buka Web Guru (sandi tahap 1) untuk melihat progres siswa, atur soal, dan buka
                Ruang Guru.
              </p>
            </div>
          </button>
        </div>

        {askPass && (
          <form
            onSubmit={handleTeacherSubmit}
            className="p-4 bg-[#151c17] border-2 border-[#facc15] space-y-3"
          >
            <div className="flex items-center gap-2 text-sm font-bold text-[#fde047]">
              <Lock className="w-4 h-4" />
              <span>Verifikasi Sandi Tahap 1 — Web Guru</span>
            </div>
            <input
              type="password"
              autoFocus
              disabled={lockSec > 0 || checking}
              placeholder="Masukkan kata sandi Web Guru"
              value={passInput}
              onChange={(e) => setPassInput(e.target.value)}
              className="w-full px-3 py-2.5 bg-[#212a24] border-2 border-[#465a4c] text-sm text-white focus:outline-none focus:border-[#facc15]"
            />
            {errMsg && <p className="text-xs font-semibold text-[#fca5a5]">{errMsg}</p>}
            {lockSec > 0 && (
              <p className="text-xs font-mono-num text-[#fde047]">
                Terkunci: tunggu {lockSec} detik lagi.
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setAskPass(false);
                  setPassInput('');
                  setErrMsg(null);
                }}
                className="voxel-btn px-4 py-2 bg-[#334137] text-white text-xs font-bold"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={!passInput || lockSec > 0 || checking}
                className="voxel-btn px-5 py-2 bg-[#ca8a04] text-[#101612] text-xs font-extrabold"
              >
                {checking ? 'Memeriksa...' : 'Masuk Web Guru'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
