import { useEffect, useState } from 'react';
import { Smartphone, Maximize2 } from 'lucide-react';
import { isLandscapeViewport, tryLockLandscapeAndFullscreen } from '../lib/orientation';
import { gameAudio } from '../lib/audio';

interface Props {
  onReady: () => void;
  onCancel: () => void;
}

export default function RotateOverlay({ onReady, onCancel }: Props) {
  const [landscape, setLandscape] = useState(() => isLandscapeViewport());

  useEffect(() => {
    tryLockLandscapeAndFullscreen().catch(() => {});
    const onResize = () => setLandscape(isLandscapeViewport());
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-[#0d1f12] flex items-center justify-center p-5">
      <div className="w-full max-w-md voxel-panel p-6 text-center space-y-5 bg-[#15291a]">
        <div className="flex justify-center">
          <div
            className="p-4 bg-[#1f3a25] border-2 border-[#84cc16] transition-transform duration-500"
            style={{ transform: landscape ? 'rotate(90deg)' : 'rotate(0deg)' }}
          >
            <Smartphone className="w-12 h-12 text-[#bef264]" />
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="font-pixel text-sm text-[#bef264] leading-relaxed">
            {landscape ? 'LAYAR SIAP (LANDSCAPE)' : 'MIRINGKAN HP KAMU'}
          </h2>
          <p className="text-sm text-[#d4e2d6] leading-relaxed">
            {landscape
              ? 'Posisi layar sudah mendatar (landscape). Tekan tombol di bawah untuk masuk ke ruang tunggu Gedung Ular.'
              : 'Arena Rebutan Apel wajib dimainkan dalam mode mendatar (landscape) agar arena dan tombol kontrol nyaman dilihat.'}
          </p>
        </div>

        {!landscape && (
          <button
            type="button"
            onClick={() => tryLockLandscapeAndFullscreen()}
            className="voxel-btn w-full py-2.5 px-4 bg-[#2c3830] text-[#fde047] text-xs font-bold flex items-center justify-center gap-2"
          >
            <Maximize2 className="w-4 h-4" />
            Coba Layar Penuh & Kunci Landscape
          </button>
        )}

        <div className="flex gap-3 justify-center pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="voxel-btn px-4 py-2.5 bg-[#334137] text-white text-xs font-bold"
          >
            Kembali ke Kota
          </button>
          <button
            type="button"
            disabled={!landscape}
            onClick={() => {
              gameAudio.click();
              onReady();
            }}
            className="voxel-btn px-6 py-2.5 bg-[#4d7c0f] text-white text-sm font-extrabold"
          >
            Saya Siap!
          </button>
        </div>
      </div>
    </div>
  );
}
