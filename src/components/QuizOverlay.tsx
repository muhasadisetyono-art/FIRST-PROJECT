import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  HelpCircle,
  RotateCcw,
  Star,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import { OSASCOMP_MAP } from '../data/osascompData';
import { QuizQuestion } from '../types/game';

interface QuizOverlayProps {
  questions: QuizQuestion[];
  currentIndex: number;
  placedBlockIds: string[];
  showHint: boolean;
  feedback: 'idle' | 'correct' | 'wrong';
  quizScore: number;
  correctCount: number;
  secondsLeft: number;
  hearts: number;
  finished: boolean;
  onToggleBlock: (blockId: string) => void;
  onRemoveSlot: (slotIndex: number) => void;
  onResetArrangement: () => void;
  onToggleHint: () => void;
  onCheckAnswer: () => void;
  onNextQuestion: () => void;
  onRestartQuiz: () => void;
  onExitToBeach: () => void;
  onSpeakPhrase: (text: string) => void;
}

export function QuizOverlay({
  questions,
  currentIndex,
  placedBlockIds,
  showHint,
  feedback,
  quizScore,
  correctCount,
  secondsLeft,
  hearts,
  finished,
  onToggleBlock,
  onRemoveSlot,
  onResetArrangement,
  onToggleHint,
  onCheckAnswer,
  onNextQuestion,
  onRestartQuiz,
  onExitToBeach,
  onSpeakPhrase,
}: QuizOverlayProps) {
  if (finished) {
    const accuracy = Math.round((correctCount / questions.length) * 100);
    const starsEarned = accuracy >= 90 ? 3 : accuracy >= 70 ? 2 : accuracy >= 40 ? 1 : 0;

    return (
      <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-slate-950/45 p-4 pt-16">
        <div className="w-full max-w-lg rounded-2xl border border-slate-900/15 bg-[#fffdf7] p-6 shadow-2xl sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <Trophy className="h-6 w-6" />
            </div>
            <div>
              <span className="text-xs font-semibold text-sky-700">
                Hasil Kuis Balok Kata 3D
              </span>
              <h2 className="font-display text-2xl font-extrabold text-slate-900">
                {hearts <= 0 ? 'Nyawa Habis — Coba Lagi!' : 'Kuis 10 Soal Selesai!'}
              </h2>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-center gap-2 py-2">
            {[1, 2, 3].map((s) => (
              <Star
                key={s}
                className={`h-9 w-9 ${
                  s <= starsEarned
                    ? 'fill-amber-400 text-amber-500'
                    : 'fill-slate-200 text-slate-300'
                }`}
              />
            ))}
          </div>

          <div className="mt-4 grid grid-cols-3 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
            <div>
              <span className="block text-xs text-slate-500">Skor Kuis</span>
              <span className="font-mono-num text-xl font-extrabold text-sky-700">
                {quizScore}
              </span>
            </div>
            <div>
              <span className="block text-xs text-slate-500">Jawaban Benar</span>
              <span className="font-mono-num text-xl font-extrabold text-emerald-700">
                {correctCount}/{questions.length}
              </span>
            </div>
            <div>
              <span className="block text-xs text-slate-500">Akurasi</span>
              <span className="font-mono-num text-xl font-extrabold text-slate-900">
                {accuracy}%
              </span>
            </div>
          </div>

          <p className="mt-4 text-center text-xs text-slate-600">
            Progres dan skor terbaikmu telah otomatis disimpan ke Leaderboard Lokal.
          </p>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={onRestartQuiz}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-3 text-sm font-bold text-white hover:bg-amber-700"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Mainkan Ulang Kuis</span>
            </button>
            <button
              type="button"
              onClick={onExitToBeach}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-800 hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Kembali ke Pantai 3D</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const q = questions[currentIndex];
  const progressPct = ((currentIndex + (feedback !== 'idle' ? 1 : 0)) / questions.length) * 100;
  const allPlaced = placedBlockIds.length === q.blocks.length;
  const correctPhrase =
    q.correctOrderIds
      .map((id) => q.blocks.find((b) => b.id === id)?.word ?? '')
      .join(' ') +
    ' ' +
    q.noun;

  return (
    <>
      {/* Top Question Prompt Bar (Positioned cleanly below TopHud, leaving 3D center open) */}
      <div className="pointer-events-none fixed top-14 left-1/2 z-20 w-[min(95vw,820px)] -translate-x-1/2 sm:top-16">
        <div className="pointer-events-auto rounded-2xl border border-slate-900/15 bg-[#fffdf7]/95 px-4 py-3 shadow-md">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-semibold text-slate-700">
              <span className="font-mono-num font-bold text-sky-800">
                Soal {currentIndex + 1}/{questions.length}
              </span>
              <span aria-hidden="true">·</span>
              <span>Level {q.level}</span>
            </div>

            <div className="flex items-center gap-3">
              <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-200 sm:w-32">
                <div
                  className="h-full rounded-full bg-sky-600 transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <span
                className={`flex items-center gap-1 font-mono-num font-bold ${
                  secondsLeft <= 10 ? 'text-rose-600' : 'text-slate-700'
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                {secondsLeft}d
              </span>
            </div>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
            <p className="font-display text-sm font-bold text-slate-900 sm:text-base">
              {q.indonesianPrompt}
            </p>
            <span className="text-xs font-medium text-slate-500">
              Klik balok 3D atau tekan angka 1–{q.blocks.length}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Interactive Dock & Pembahasan */}
      <div className="pointer-events-none fixed bottom-3 left-1/2 z-20 w-[min(95vw,860px)] -translate-x-1/2">
        <div className="pointer-events-auto rounded-2xl border border-slate-900/15 bg-[#fffdf7]/95 p-3 shadow-xl sm:p-4">
          {/* Interactive Slot Preview & Word Chips (Syncs with 3D blocks for touch & clarity) */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {q.blocks.map((_, slotIdx) => {
                const blkId = placedBlockIds[slotIdx];
                const blk = q.blocks.find((b) => b.id === blkId);
                return (
                  <button
                    key={slotIdx}
                    type="button"
                    disabled={!blk || feedback !== 'idle'}
                    onClick={() => blk && onRemoveSlot(slotIdx)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors ${
                      blk
                        ? 'border-sky-600 bg-sky-50 text-sky-900 hover:bg-sky-100'
                        : 'border-dashed border-slate-300 bg-slate-50 text-slate-400'
                    }`}
                  >
                    {blk ? blk.word : `#${slotIdx + 1}`}
                  </button>
                );
              })}
              <span className="rounded-lg border border-amber-400 bg-slate-900 px-2.5 py-1.5 text-xs font-extrabold text-amber-300">
                {q.noun}
              </span>
            </div>

            {/* Quick Keyboard/Tap Mirror Chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              {q.blocks.map((blk, idx) => {
                const isUsed = placedBlockIds.includes(blk.id);
                const catInfo = OSASCOMP_MAP[blk.category];
                return (
                  <button
                    key={blk.id}
                    type="button"
                    disabled={feedback !== 'idle'}
                    onClick={() => onToggleBlock(blk.id)}
                    className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors ${
                      isUsed
                        ? 'border-sky-700 bg-sky-700 text-white'
                        : 'border-slate-300 bg-white text-slate-900 hover:bg-amber-50'
                    }`}
                  >
                    <span className="font-mono-num text-[11px] opacity-75">{idx + 1}.</span>
                    <span>{blk.word}</span>
                    {showHint && (
                      <span
                        className="rounded px-1 py-0.5 text-[10px] font-bold text-white"
                        style={{ backgroundColor: catInfo.colorHex }}
                      >
                        {catInfo.shortLabel}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Feedback & Pembahasan Panel OR Action Buttons */}
          {feedback !== 'idle' ? (
            <div className="mt-3">
              <div
                className={`rounded-xl border p-3 ${
                  feedback === 'correct'
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                    : 'border-rose-300 bg-rose-50 text-rose-950'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-display text-sm font-extrabold">
                    {feedback === 'correct' ? (
                      <>
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                        <span>Benar! Urutan kata sifat tepat (+100 Poin)</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="h-5 w-5 text-rose-600" />
                        <span>Kurang Tepat! (-1 Nyawa)</span>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onSpeakPhrase(correctPhrase)}
                    className="flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-sky-700" />
                    <span>Dengarkan</span>
                  </button>
                </div>

                <p className="mt-1.5 text-xs leading-relaxed text-slate-800 sm:text-sm">
                  {q.explanationId}
                </p>

                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {q.correctOrderIds.map((cid) => {
                    const blk = q.blocks.find((b) => b.id === cid)!;
                    const cat = OSASCOMP_MAP[blk.category];
                    return (
                      <span
                        key={cid}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-bold text-slate-900"
                      >
                        <span
                          className="font-mono-num"
                          style={{ color: cat.colorHex }}
                        >
                          {cat.label}:
                        </span>
                        <span>{blk.word}</span>
                      </span>
                    );
                  })}
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                    NOUN: {q.noun}
                  </span>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={onExitToBeach}
                  className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Pantai 3D</span>
                </button>
                <button
                  type="button"
                  onClick={onNextQuestion}
                  className="flex items-center gap-2 rounded-xl bg-sky-700 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-sky-800"
                >
                  <span>
                    {currentIndex + 1 >= questions.length || hearts <= 0
                      ? 'Lihat Skor Akhir'
                      : 'Soal Berikutnya (Enter)'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onExitToBeach}
                  className="flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Pantai 3D</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleHint}
                  className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                    showHint
                      ? 'border-violet-600 bg-violet-600 text-white'
                      : 'border-slate-300 bg-white text-slate-800 hover:bg-violet-50'
                  }`}
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  <span>{showHint ? 'Petunjuk Aktif' : 'Petunjuk'}</span>
                </button>
                <button
                  type="button"
                  onClick={onResetArrangement}
                  disabled={placedBlockIds.length === 0}
                  className="flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-45 whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Ulangi</span>
                </button>
              </div>

              <button
                type="button"
                disabled={!allPlaced}
                onClick={onCheckAnswer}
                className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 sm:text-sm whitespace-nowrap"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Periksa Jawaban (Enter)</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
