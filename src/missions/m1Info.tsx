import { useMemo, useState } from 'react';
import type { LearningObjective, QuestionItem } from '../types';
import { KARTU_MATERI, SUMBER_MATERI } from '../data/materi';
import { shuffleArray } from '../data/soal';
import { gameAudio } from '../lib/audio';

interface Props {
  objectives: LearningObjective[];
  bankSoal: QuestionItem[];
  onComplete: (score: number, passed: boolean) => void;
}

export default function M1Info({ objectives, bankSoal, onComplete }: Props) {
  const [step, setStep] = useState<'cards' | 'quiz'>('cards');
  const [cardIdx, setCardIdx] = useState(0);
  const [readSet, setReadSet] = useState<Set<number>>(() => new Set([0]));

  const totalCards = KARTU_MATERI.length + 1; // +1 kartu TP & Peta Konsep

  const quizQuestions = useMemo(() => {
    const easy = bankSoal.filter((q) => q.tingkat === 'mudah');
    const pool = easy.length >= 2 ? easy : bankSoal;
    return shuffleArray(pool).slice(0, 2).map((q) => ({
      ...q,
      shuffled: shuffleArray(q.opsi),
    }));
  }, [bankSoal]);

  const [qIdx, setQIdx] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);

  const goCard = (next: number) => {
    const clamped = Math.max(0, Math.min(totalCards - 1, next));
    setCardIdx(clamped);
    setReadSet((prev) => new Set(prev).add(clamped));
    gameAudio.click();
  };

  const allRead = readSet.size >= totalCards;

  const handleAnswer = (opt: string) => {
    if (selected) return;
    setSelected(opt);
    const q = quizQuestions[qIdx];
    const ok = opt === q.kunci;
    if (ok) {
      setCorrectCount((c) => c + 1);
      gameAudio.correct();
    } else {
      gameAudio.wrong();
    }
  };

  const handleNextQuiz = () => {
    if (qIdx + 1 < quizQuestions.length) {
      setQIdx((i) => i + 1);
      setSelected(null);
    } else {
      const score = Math.round((correctCount / quizQuestions.length) * 100);
      onComplete(Math.max(50, score), true);
    }
  };

  if (step === 'quiz') {
    const q = quizQuestions[qIdx];
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs text-[#b7c7b9]">
          <span>Kuis Pengantar · Soal {qIdx + 1} dari {quizQuestions.length}</span>
          <span className="font-mono-num">Benar: {correctCount}</span>
        </div>
        <h3 className="text-lg font-bold text-white leading-snug">{q.pertanyaan}</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {q.shuffled.map((opt) => {
            const isSel = selected === opt;
            const isKey = opt === q.kunci;
            let cls = 'bg-[#2c3830] hover:bg-[#38483d] text-white';
            if (selected) {
              if (isKey) cls = 'bg-[#2e7d32] text-white';
              else if (isSel) cls = 'bg-[#b91c1c] text-white';
              else cls = 'bg-[#1c241f] text-[#8d9d90]';
            }
            return (
              <button
                key={opt}
                type="button"
                onClick={() => handleAnswer(opt)}
                className={`voxel-btn px-4 py-3 text-left text-sm font-semibold ${cls}`}
              >
                {opt}
              </button>
            );
          })}
        </div>
        {selected && (
          <div className="p-3 bg-[#151c17] border-2 border-[#465a4c] text-sm text-[#dbe7dc] space-y-2">
            <p className="font-bold text-[#a3e635]">
              {selected === q.kunci ? 'Tepat sekali!' : `Kurang tepat. Jawaban benar: ${q.kunci}`}
            </p>
            <p>{q.penjelasan}</p>
            <p className="text-xs text-[#94a697]">Referensi: {q.ref}</p>
            <button
              type="button"
              onClick={handleNextQuiz}
              className="voxel-btn mt-2 px-5 py-2 bg-[#4d7c0f] text-white font-bold text-sm"
            >
              {qIdx + 1 < quizQuestions.length ? 'Soal Berikutnya' : 'Selesaikan Misi 1'}
            </button>
          </div>
        )}
      </div>
    );
  }

  const isFirst = cardIdx === 0;
  const materi = isFirst ? null : KARTU_MATERI[cardIdx - 1];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs text-[#b7c7b9]">
        <span>Kartu {cardIdx + 1} dari {totalCards}</span>
        <span>Dibaca: {readSet.size}/{totalCards}</span>
      </div>

      {/* Progress dots bar */}
      <div className="grid grid-cols-6 gap-1.5">
        {Array.from({ length: totalCards }).map((_, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => goCard(idx)}
            className={`h-2.5 border border-[#101612] ${
              idx === cardIdx
                ? 'bg-[#facc15]'
                : readSet.has(idx)
                  ? 'bg-[#4ade80]'
                  : 'bg-[#334137]'
            }`}
            aria-label={`Kartu ${idx + 1}`}
          />
        ))}
      </div>

      {isFirst ? (
        <div className="space-y-4 bg-[#171f1a] border-2 border-[#3a4a3f] p-4 max-h-[52vh] overflow-y-auto voxel-scroll">
          <div>
            <h3 className="text-base font-extrabold text-[#fef08a] mb-2">
              Peta Konsep Bab Sistem Pencernaan
            </h3>
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-bold">
              <span className="px-3 py-1.5 bg-[#2e7d32] border-2 border-[#101612] text-white">
                1. Makanan & Nutrisi
              </span>
              <span className="text-[#facc15]">→</span>
              <span className="px-3 py-1.5 bg-[#0284c7] border-2 border-[#101612] text-white">
                2. Organ & Enzim Pencernaan
              </span>
              <span className="text-[#facc15]">→</span>
              <span className="px-3 py-1.5 bg-[#dc2626] border-2 border-[#101612] text-white">
                3. Gangguan & Pencegahan
              </span>
            </div>
          </div>
          <div>
            <h4 className="text-sm font-bold text-[#a3e635] mb-2">Tujuan Pembelajaran</h4>
            <ul className="space-y-2 text-sm text-[#e4ece5]">
              {objectives.map((tp) => (
                <li key={tp.id} className="leading-relaxed">
                  <span className="font-mono-num font-bold text-[#fde047] mr-2">{tp.code}.</span>
                  {tp.text}
                </li>
              ))}
            </ul>
          </div>
          <div className="pt-2 border-t border-[#324036] text-xs text-[#9cb09f] space-y-1">
            <p className="font-bold text-[#c7d6c9]">Sumber Resmi Materi:</p>
            {SUMBER_MATERI.map((s, i) => (
              <p key={i}>{s}</p>
            ))}
          </div>
        </div>
      ) : (
        materi && (
          <div className="space-y-3 bg-[#171f1a] border-2 border-[#3a4a3f] p-4 max-h-[52vh] overflow-y-auto voxel-scroll">
            <div className="text-xs text-[#9cb09f]">
              Subbab {materi.bagian} · Ref: {materi.ref}
            </div>
            <h3 className="text-lg font-extrabold text-[#fef08a]">{materi.judul}</h3>
            <p className="text-sm text-white font-medium">{materi.ringkasan}</p>
            <ul className="space-y-2 text-sm text-[#dce7dd] list-disc pl-5">
              {materi.poin.map((p, i) => (
                <li key={i} className="leading-relaxed">{p}</li>
              ))}
            </ul>
          </div>
        )
      )}

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={cardIdx === 0}
          onClick={() => goCard(cardIdx - 1)}
          className="voxel-btn px-4 py-2 bg-[#334137] text-white text-sm font-bold"
        >
          ← Sebelumnya
        </button>

        {cardIdx < totalCards - 1 ? (
          <button
            type="button"
            onClick={() => goCard(cardIdx + 1)}
            className="voxel-btn px-5 py-2 bg-[#2e7d32] text-white text-sm font-bold"
          >
            Kartu Berikutnya →
          </button>
        ) : (
          <button
            type="button"
            disabled={!allRead}
            onClick={() => setStep('quiz')}
            className="voxel-btn px-5 py-2 bg-[#ca8a04] text-[#101612] text-sm font-extrabold"
          >
            {allRead ? 'Mulai 2 Soal Mudah →' : 'Baca semua kartu dulu'}
          </button>
        )}
      </div>
    </div>
  );
}
