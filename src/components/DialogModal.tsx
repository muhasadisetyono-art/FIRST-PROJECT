import { useState } from 'react';
import { ArrowRight, BookOpen, Gamepad2, MessageCircle, X } from 'lucide-react';
import { NpcDefinition } from '../types/game';

interface DialogModalProps {
  npc: NpcDefinition | null;
  onClose: () => void;
  onStartQuiz: () => void;
  onOpenLearn: () => void;
}

export function DialogModal({
  npc,
  onClose,
  onStartQuiz,
  onOpenLearn,
}: DialogModalProps) {
  const [step, setStep] = useState(0);

  if (!npc) return null;

  const dialog = npc.dialogs[Math.min(step, npc.dialogs.length - 1)];
  const hasNext = step < npc.dialogs.length - 1;

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-end justify-center bg-slate-950/35 p-4 sm:items-center">
      <div className="w-full max-w-xl rounded-2xl border border-slate-900/15 bg-[#fffdf7] p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="flex h-11 w-11 items-center justify-center rounded-xl text-white shadow-sm"
              style={{ backgroundColor: npc.accentColor }}
            >
              <MessageCircle className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-lg font-extrabold text-slate-900">
                {npc.name}
              </h3>
              <p className="text-xs font-medium text-slate-500">{npc.role}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setStep(0);
              onClose();
            }}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100"
            aria-label="Tutup Dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 rounded-xl border border-slate-200 bg-sky-50/70 p-4">
          <p className="text-sm leading-relaxed text-slate-800">{dialog.text}</p>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono-num text-xs text-slate-400">
            Dialog {step + 1} / {npc.dialogs.length}
          </span>

          <div className="flex flex-wrap items-center gap-2">
            {dialog.actionType === 'open_learn' && (
              <button
                type="button"
                onClick={() => {
                  setStep(0);
                  onClose();
                  onOpenLearn();
                }}
                className="flex items-center gap-1.5 rounded-xl border border-sky-700 bg-white px-3.5 py-2 text-xs font-bold text-sky-800 hover:bg-sky-50"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>{dialog.actionLabel}</span>
              </button>
            )}

            {dialog.actionType === 'start_quiz' && (
              <button
                type="button"
                onClick={() => {
                  setStep(0);
                  onClose();
                  onStartQuiz();
                }}
                className="flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-amber-700"
              >
                <Gamepad2 className="h-3.5 w-3.5" />
                <span>{dialog.actionLabel}</span>
              </button>
            )}

            {hasNext ? (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="flex items-center gap-1.5 rounded-xl bg-sky-700 px-4 py-2 text-xs font-bold text-white hover:bg-sky-800"
              >
                <span>Lanjut</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setStep(0);
                  onClose();
                }}
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                Selesai
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
