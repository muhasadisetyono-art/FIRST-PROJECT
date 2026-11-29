import {
  Award,
  BookOpen,
  Heart,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GameMode, PlayerProgress } from '../types/game';

interface TopHudProps {
  mode: GameMode;
  progress: PlayerProgress;
  activeZone: 1 | 2 | 3;
  muted: boolean;
  onToggleMute: () => void;
  onOpenGuide: () => void;
  onOpenQuests: () => void;
  onBackToTitle: () => void;
}

const ZONE_NAMES: Record<1 | 2 | 3, string> = {
  1: 'Level 1 · Teluk Pasir Emas',
  2: 'Level 2 · Dermaga Ombak Biru',
  3: 'Level 3 · Tanjung Mercusuar',
};

export function TopHud({
  mode,
  progress,
  activeZone,
  muted,
  onToggleMute,
  onOpenGuide,
  onOpenQuests,
  onBackToTitle,
}: TopHudProps) {
  const masteryPct = Math.min(
    100,
    Math.round(
      ((progress.collectedIds.length / 12) * 35 +
        (progress.learnedCategories.length / 11) * 30 +
        (progress.bestQuizAccuracy / 100) * 35)
    )
  );

  return (
    <header className="pointer-events-none fixed top-0 left-0 right-0 z-30 flex items-center justify-between gap-2 px-3 py-2.5 sm:px-5 sm:py-3">
      {/* Left: Brand & Mode context */}
      <div className="pointer-events-auto flex items-center gap-3 rounded-xl border border-slate-900/15 bg-[#fffdf7]/95 px-3 py-2 shadow-sm">
        <button
          type="button"
          onClick={onBackToTitle}
          className="text-left focus-visible:outline-2 focus-visible:outline-sky-600"
          title="Kembali ke Layar Utama"
        >
          <span className="font-display block text-sm font-extrabold tracking-tight text-slate-900 whitespace-nowrap sm:text-base">
            Order Of Adjective Adventure 3D
          </span>
        </button>
        {mode !== 'title' && (
          <span className="hidden text-xs font-medium text-slate-600 md:inline whitespace-nowrap">
            · {mode === 'quiz' ? 'Kuis Balok 3D' : mode === 'learn' ? 'Ilustrasi 3D' : ZONE_NAMES[activeZone]}
          </span>
        )}
      </div>

      {/* Center/Right Stats + Action Controls */}
      <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
        {mode !== 'title' && (
          <div className="hidden items-center gap-3 rounded-xl border border-slate-900/15 bg-[#fffdf7]/95 px-3 py-1.5 shadow-sm lg:flex">
            {/* Hearts */}
            <div className="flex items-center gap-1" title="Nyawa">
              <Heart className="h-4 w-4 fill-rose-500 text-rose-600" />
              <span className="font-mono-num text-xs font-bold text-slate-900">
                {progress.hearts}/{progress.maxHearts}
              </span>
            </div>
            <span className="text-slate-300">|</span>
            {/* Stars */}
            <div className="flex items-center gap-1" title="Bintang">
              <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
              <span className="font-mono-num text-xs font-bold text-slate-900">
                {progress.stars}
              </span>
            </div>
            <span className="text-slate-300">|</span>
            {/* Score */}
            <div className="flex items-center gap-1.5" title="Total Poin">
              <span className="text-xs font-medium text-slate-500">Poin</span>
              <span className="font-mono-num text-xs font-bold text-sky-700">
                {progress.score}
              </span>
            </div>
            <span className="text-slate-300">|</span>
            {/* Mastery Progress Bar */}
            <div className="flex items-center gap-2" title="Progres Pembelajaran">
              <div className="h-2 w-16 overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                  style={{ width: `${masteryPct}%` }}
                />
              </div>
              <span className="font-mono-num text-xs font-bold text-slate-700">
                {masteryPct}%
              </span>
            </div>
          </div>
        )}

        {/* Compact mobile stats */}
        {mode !== 'title' && (
          <div className="flex items-center gap-2 rounded-xl border border-slate-900/15 bg-[#fffdf7]/95 px-2.5 py-2 shadow-sm lg:hidden">
            <span className="flex items-center gap-0.5 font-mono-num text-xs font-bold text-rose-600">
              <Heart className="h-3.5 w-3.5 fill-rose-500" />
              {progress.hearts}
            </span>
            <span className="font-mono-num text-xs font-bold text-sky-700">
              {progress.score}
            </span>
          </div>
        )}

        {/* Quests & Leaderboard */}
        <button
          type="button"
          onClick={onOpenQuests}
          className="flex h-10 items-center gap-1.5 rounded-xl border border-slate-900/15 bg-[#fffdf7]/95 px-2.5 text-xs font-semibold text-slate-800 shadow-sm transition-colors hover:bg-amber-50 sm:px-3 whitespace-nowrap shrink-0"
          title="Misi, Lencana & Peringkat"
        >
          <Award className="h-4 w-4 text-amber-600" />
          <span className="hidden sm:inline">Misi & Skor</span>
        </button>

        {/* Mute / Unmute */}
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Nyalakan Suara' : 'Bisukan Suara'}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-900/15 bg-[#fffdf7]/95 text-slate-800 shadow-sm transition-colors hover:bg-sky-50 shrink-0"
          title={muted ? 'Nyalakan Musik & Efek Suara' : 'Bisukan Suara'}
        >
          {muted ? (
            <VolumeX className="h-4 w-4 text-rose-600" />
          ) : (
            <Volume2 className="h-4 w-4 text-sky-700" />
          )}
        </button>

        {/* Required Top-Right "Panduan" button */}
        <button
          type="button"
          onClick={onOpenGuide}
          className="flex h-10 items-center gap-1.5 rounded-xl bg-sky-700 px-3 text-xs font-bold text-white shadow-sm transition-colors hover:bg-sky-800 sm:px-4 whitespace-nowrap shrink-0"
        >
          <BookOpen className="h-4 w-4" />
          <span>Panduan</span>
        </button>
      </div>
    </header>
  );
}
