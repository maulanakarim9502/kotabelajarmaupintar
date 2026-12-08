import { useEffect, useState } from 'react';
import type { BuildingInfo } from '../types';
import { gameAudio } from '../lib/audio';

interface Props {
  building: BuildingInfo;
  actionLabel: string;
  actionDisabled?: boolean;
  disabledReason?: string;
  onAction: () => void;
  onClose: () => void;
}

export default function DialogBox({
  building,
  actionLabel,
  actionDisabled,
  disabledReason,
  onAction,
  onClose,
}: Props) {
  const [lineIdx, setLineIdx] = useState(0);
  const [shownChars, setShownChars] = useState(0);

  const currentLine = building.npcDialog[lineIdx] || '';

  useEffect(() => {
    setShownChars(0);
    const t = window.setInterval(() => {
      setShownChars((c) => {
        if (c >= currentLine.length) {
          clearInterval(t);
          return c;
        }
        return c + 2;
      });
    }, 18);
    return () => clearInterval(t);
  }, [currentLine]);

  const isTyping = shownChars < currentLine.length;
  const hasMoreLines = lineIdx < building.npcDialog.length - 1;

  const handleNextLine = () => {
    gameAudio.click();
    if (isTyping) {
      setShownChars(currentLine.length);
    } else if (hasMoreLines) {
      setLineIdx((i) => i + 1);
    }
  };

  return (
    <div className="fixed inset-x-0 bottom-4 z-40 px-4 flex justify-center pointer-events-none">
      <div className="w-full max-w-2xl voxel-panel p-4 sm:p-5 pointer-events-auto space-y-3">
        <div className="flex items-center justify-between gap-2 border-b border-[#36493b] pb-2">
          <div>
            <span className="text-sm font-extrabold text-[#fde047]">{building.npcName}</span>
            <span className="text-xs text-[#9cb09f] ml-2">· {building.npcRole}</span>
          </div>
          <span className="text-xs text-[#b7c7b9] font-semibold">{building.name}</span>
        </div>

        <p
          onClick={handleNextLine}
          className="text-sm sm:text-base text-white leading-relaxed min-h-[3.2rem] cursor-pointer"
        >
          {currentLine.slice(0, shownChars)}
          {isTyping && <span className="text-[#fde047]">▌</span>}
        </p>

        {actionDisabled && disabledReason && (
          <p className="text-xs font-semibold text-[#fca5a5] bg-[#3b1515] border border-[#ef4444] px-3 py-1.5">
            {disabledReason}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="voxel-btn px-3.5 py-2 bg-[#334137] text-white text-xs font-bold"
          >
            Tutup
          </button>

          <div className="flex items-center gap-2">
            {(isTyping || hasMoreLines) && (
              <button
                type="button"
                onClick={handleNextLine}
                className="voxel-btn px-4 py-2 bg-[#475569] text-white text-xs font-bold"
              >
                {isTyping ? 'Tampilkan' : 'Lanjut Bicara →'}
              </button>
            )}
            <button
              type="button"
              disabled={actionDisabled}
              onClick={() => {
                gameAudio.click();
                onAction();
              }}
              className="voxel-btn px-5 py-2 bg-[#2e7d32] text-white text-xs sm:text-sm font-extrabold"
            >
              {actionLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
