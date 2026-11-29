import { useState } from 'react';
import { Award, CheckCircle2, Compass, Medal, RotateCcw, Star, Trophy, X } from 'lucide-react';
import { ACHIEVEMENTS, QUESTS } from '../data/osascompData';
import { LeaderboardEntry, PlayerProgress } from '../types/game';

interface QuestBadgeModalProps {
  isOpen: boolean;
  progress: PlayerProgress;
  leaderboard: LeaderboardEntry[];
  onClose: () => void;
  onResetProgress: () => void;
}

export function QuestBadgeModal({
  isOpen,
  progress,
  leaderboard,
  onClose,
  onResetProgress,
}: QuestBadgeModalProps) {
  const [tab, setTab] = useState<'quests' | 'badges' | 'leaderboard'>('quests');

  if (!isOpen) return null;

  const getQuestCurrent = (questId: string) => {
    if (questId === 'quest_learn_basics') return progress.learnedCategories.length;
    if (questId === 'quest_collect_pearls') return progress.collectedIds.length;
    if (questId === 'quest_master_quiz') return Math.round((progress.bestQuizAccuracy / 100) * 10);
    if (questId === 'quest_explorer_all') return progress.collectedIds.length;
    return 0;
  };

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-slate-950/55 p-3 sm:p-6">
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-900/20 bg-[#fffdf7] shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Award className="h-5 w-5 text-amber-600" />
            <div>
              <h2 className="font-display text-lg font-extrabold text-slate-900">
                Misi, Lencana & Peringkat Lokal
              </h2>
              <p className="text-xs text-slate-500">
                Penjelajah: <strong className="text-slate-800">{progress.playerName}</strong> · Level Terbuka: {progress.unlockedLevel}/3
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center gap-1 border-b border-slate-200 bg-slate-50 px-5 py-2">
          <button
            type="button"
            onClick={() => setTab('quests')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
              tab === 'quests' ? 'bg-sky-700 text-white' : 'text-slate-600 hover:bg-slate-200/70'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            <span>Misi ({progress.completedQuestIds.length}/{QUESTS.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('badges')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
              tab === 'badges' ? 'bg-sky-700 text-white' : 'text-slate-600 hover:bg-slate-200/70'
            }`}
          >
            <Medal className="h-3.5 w-3.5" />
            <span>Lencana ({progress.unlockedBadgeIds.length}/{ACHIEVEMENTS.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('leaderboard')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
              tab === 'leaderboard' ? 'bg-sky-700 text-white' : 'text-slate-600 hover:bg-slate-200/70'
            }`}
          >
            <Trophy className="h-3.5 w-3.5" />
            <span>Leaderboard Lokal</span>
          </button>
        </div>

        <div className="custom-scroll flex-1 overflow-y-auto p-5">
          {tab === 'quests' && (
            <div className="space-y-3">
              {QUESTS.map((q) => {
                const done = progress.completedQuestIds.includes(q.id);
                const cur = Math.min(q.targetCount, getQuestCurrent(q.id));
                const pct = Math.round((cur / q.targetCount) * 100);
                return (
                  <div
                    key={q.id}
                    className={`rounded-xl border p-4 ${
                      done ? 'border-emerald-300 bg-emerald-50/70' : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-sm font-extrabold text-slate-900">
                          {q.title}
                        </h3>
                        <p className="mt-1 text-xs text-slate-600">{q.description}</p>
                      </div>
                      <span className="font-mono-num text-xs font-bold text-amber-700 whitespace-nowrap">
                        +{q.rewardPoints} Poin
                      </span>
                    </div>

                    <div className="mt-3 flex items-center gap-2.5">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
                        <div
                          className={`h-full rounded-full transition-all ${
                            done ? 'bg-emerald-600' : 'bg-sky-600'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="font-mono-num text-xs font-bold text-slate-700">
                        {done ? 'Selesai' : `${cur}/${q.targetCount}`}
                      </span>
                      {done && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'badges' && (
            <div className="grid gap-3 sm:grid-cols-2">
              {ACHIEVEMENTS.map((b) => {
                const unlocked = progress.unlockedBadgeIds.includes(b.id);
                return (
                  <div
                    key={b.id}
                    className={`rounded-xl border p-4 ${
                      unlocked ? 'border-amber-300 bg-amber-50/50' : 'border-slate-200 bg-slate-50 opacity-70'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-white"
                        style={{ backgroundColor: unlocked ? b.badgeColor : '#94a3b8' }}
                      >
                        <Medal className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="font-display text-sm font-extrabold text-slate-900">
                          {b.title}
                        </h3>
                        <span className="text-[11px] font-semibold text-slate-500">
                          {unlocked ? 'Terbuka' : b.conditionText}
                        </span>
                      </div>
                    </div>
                    <p className="mt-2.5 text-xs text-slate-700">{b.description}</p>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'leaderboard' && (
            <div>
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-3.5 py-2.5 font-bold">#</th>
                      <th className="px-3.5 py-2.5 font-bold">Penjelajah</th>
                      <th className="px-3.5 py-2.5 text-right font-bold">Skor</th>
                      <th className="px-3.5 py-2.5 text-right font-bold">Bintang</th>
                      <th className="px-3.5 py-2.5 text-right font-bold">Akurasi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {leaderboard.map((entry, idx) => (
                      <tr
                        key={entry.id}
                        className={entry.isCurrentUser ? 'bg-sky-50 font-semibold' : ''}
                      >
                        <td className="px-3.5 py-2.5 font-mono-num font-bold text-slate-700">
                          {idx + 1}
                        </td>
                        <td className="px-3.5 py-2.5 text-slate-900">
                          {entry.playerName}
                          <span className="ml-2 text-[11px] text-slate-400">{entry.date}</span>
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono-num font-bold text-sky-700">
                          {entry.score}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono-num text-amber-600">
                          <span className="inline-flex items-center gap-0.5">
                            <Star className="h-3.5 w-3.5 fill-amber-400" />
                            {entry.stars}
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono-num text-slate-700">
                          {entry.accuracy}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={onResetProgress}
                  className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset Progres Tersimpan</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
