import { useEffect, useMemo, useRef, useState } from 'react';
import type { QuestionItem } from '../types';
import { shuffleArray } from '../data/soal';
import { gameAudio } from '../lib/audio';

interface Props {
  appleLabel: string;
  question: QuestionItem;
  durationSeconds: number;
  onResolve: (correct: boolean) => void;
}

export default function QuizCard({
  appleLabel,
  question,
  durationSeconds,
  onResolve,
}: Props) {
  const options = useMemo(() => shuffleArray(question.opsi), [question]);
  const [remainingMs, setRemainingMs] = useState(durationSeconds * 1000);
  const [selected, setSelected] = useState<string | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const resolvedRef = useRef(false);

  const finish = (ok: boolean) => {
    if (resolvedRef.current) return;
    resolvedRef.current = true;
    setTimeout(() => {
      onResolve(ok);
    }, 1500);
  };

  useEffect(() => {
    const start = performance.now();
    const total = durationSeconds * 1000;
    const t = window.setInterval(() => {
      if (resolvedRef.current) {
        clearInterval(t);
        return;
      }
      const left = Math.max(0, total - (performance.now() - start));
      setRemainingMs(left);
      if (left <= 0) {
        clearInterval(t);
        setTimedOut(true);
        gameAudio.wrong();
        finish(false);
      }
    }, 60);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question.id, durationSeconds]);

  const handlePick = (opt: string) => {
    if (selected || timedOut || resolvedRef.current) return;
    setSelected(opt);
    const ok = opt === question.kunci;
    if (ok) gameAudio.correct();
    else gameAudio.wrong();
    finish(ok);
  };

  const pct = Math.max(0, Math.min(100, (remainingMs / (durationSeconds * 1000)) * 100));
  const isDone = Boolean(selected) || timedOut;
  const isOk = selected === question.kunci;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3">
      <div className="w-full max-w-xl voxel-panel p-4 sm:p-5 space-y-3 bg-[#1a241d]">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-bold text-[#fde047]">
            KUIS CEPAT · Apel "{appleLabel}"
          </span>
          <span
            className={`font-mono-num font-extrabold text-sm ${
              remainingMs < 2000 ? 'text-[#f87171]' : 'text-[#86efac]'
            }`}
          >
            {(remainingMs / 1000).toFixed(1)} dtk
          </span>
        </div>

        {/* Bar waktu */}
        <div className="h-3 bg-[#0f1410] border border-[#3a4a3f] overflow-hidden">
          <div
            className="h-full"
            style={{
              width: `${pct}%`,
              backgroundColor: pct < 30 ? '#ef4444' : pct < 60 ? '#f59e0b' : '#22c55e',
            }}
          />
        </div>

        <p className="text-sm sm:text-base font-extrabold text-white leading-snug">
          {question.pertanyaan}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {options.map((opt) => {
            let cls = 'bg-[#2c3830] hover:bg-[#38483d] text-white';
            if (isDone) {
              if (opt === question.kunci) cls = 'bg-[#2e7d32] text-white';
              else if (opt === selected) cls = 'bg-[#b91c1c] text-white';
              else cls = 'bg-[#171f1a] text-[#8d9d90]';
            }
            return (
              <button
                key={opt}
                type="button"
                disabled={isDone}
                onClick={() => handlePick(opt)}
                className={`voxel-btn px-3.5 py-3 text-left text-xs sm:text-sm font-bold ${cls}`}
              >
                {opt}
              </button>
            );
          })}
        </div>

        {isDone && (
          <div
            className={`p-2.5 border-2 text-xs font-semibold ${
              isOk
                ? 'bg-[#14331d] border-[#22c55e] text-[#bbf7d0]'
                : 'bg-[#3b1515] border-[#ef4444] text-[#fecaca]'
            }`}
          >
            <span className="font-extrabold">
              {isOk
                ? 'BENAR! Kamu LOLOS ronde ini! '
                : timedOut
                  ? 'WAKTU HABIS! Apel terlepas, lanjut cari apel! '
                  : `SALAH! Jawaban: ${question.kunci}. Apel terlepas! `}
            </span>
            {question.penjelasan}
          </div>
        )}
      </div>
    </div>
  );
}
