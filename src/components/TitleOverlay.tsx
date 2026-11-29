import { useState } from 'react';
import { BookOpen, Compass, Gamepad2, Play, Sparkles } from 'lucide-react';
import { LEARNING_IDENTITY } from '../data/osascompData';

interface TitleOverlayProps {
  initialName: string;
  hasSavedProgress: boolean;
  onStartExplore: (playerName: string) => void;
  onStartQuiz: (playerName: string) => void;
  onOpenLearn: (playerName: string) => void;
}

export function TitleOverlay({
  initialName,
  hasSavedProgress,
  onStartExplore,
  onStartQuiz,
  onOpenLearn,
}: TitleOverlayProps) {
  const [name, setName] = useState(initialName || 'Penjelajah Pantai');

  return (
    <div className="pointer-events-auto fixed inset-0 z-20 flex items-center justify-center bg-slate-950/35 p-4 pt-16">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-900/15 bg-[#fffdf7]/95 p-6 shadow-2xl sm:p-8">
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-semibold text-sky-800">
          <span>{LEARNING_IDENTITY.mataPelajaran}</span>
          <span aria-hidden="true">·</span>
          <span>{LEARNING_IDENTITY.jenjang}</span>
          <span aria-hidden="true">·</span>
          <span>{LEARNING_IDENTITY.kurikulum}</span>
        </div>

        <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]">
          Order Of Adjective Adventure 3D
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-slate-700 sm:text-base">
          Jelajahi pulau pantai 3D bersama Profesor Koral, kumpulkan kerang dan mutiara kata,
          dan susun balok kata sifat Bahasa Inggris sesuai pola{' '}
          <strong className="font-bold text-sky-800">OSASCOMP</strong>.
        </p>

        {/* Identitas Pembelajaran strip */}
        <div className="mt-5 grid grid-cols-2 gap-2.5 rounded-xl border border-slate-200 bg-sky-50/80 p-3.5 text-xs sm:grid-cols-3">
          <div>
            <span className="block text-slate-500">Materi Inti</span>
            <span className="font-semibold text-slate-900">Pola OSASCOMP (11 Urutan)</span>
          </div>
          <div>
            <span className="block text-slate-500">Target Pengguna</span>
            <span className="font-semibold text-slate-900">{LEARNING_IDENTITY.targetPengguna}</span>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <span className="block text-slate-500">Mode Bermain</span>
            <span className="font-semibold text-slate-900">Petualangan 3D & Kuis 10 Soal</span>
          </div>
        </div>

        {/* Name Input */}
        <div className="mt-5">
          <label
            htmlFor="explorer-name"
            className="mb-1.5 block text-xs font-semibold text-slate-700"
          >
            Nama Penjelajah (untuk simpan progres & leaderboard lokal)
          </label>
          <input
            id="explorer-name"
            type="text"
            maxLength={24}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Masukkan namamu..."
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-900 focus:border-sky-600 focus:outline-none"
          />
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={() => onStartExplore(name.trim() || 'Penjelajah Pantai')}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-sky-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-sky-800 whitespace-nowrap"
          >
            <Compass className="h-4 w-4" />
            <span>{hasSavedProgress ? 'Lanjutkan Petualangan 3D' : 'Mulai Petualangan 3D'}</span>
          </button>

          <button
            type="button"
            onClick={() => onStartQuiz(name.trim() || 'Penjelajah Pantai')}
            className="flex items-center justify-center gap-2 rounded-xl bg-amber-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-amber-700 whitespace-nowrap"
          >
            <Gamepad2 className="h-4 w-4" />
            <span>Kuis 10 Soal 3D</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenLearn(name.trim() || 'Penjelajah Pantai')}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <BookOpen className="h-4 w-4 text-sky-700" />
            <span>Materi 3D</span>
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 text-xs text-slate-500">
          <span className="flex items-center gap-1.5">
            <Play className="h-3.5 w-3.5 text-sky-700" />
            Desktop: WASD / Panah · Spasi Lompat · E Bicara
          </span>
          <span className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-amber-600" />
            Layar Sentuh: Joystick Virtual & Tap
          </span>
        </div>
      </div>
    </div>
  );
}
