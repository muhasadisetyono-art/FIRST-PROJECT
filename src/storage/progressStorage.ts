import { LeaderboardEntry, PlayerProgress } from '../types/game';

const PROGRESS_KEY = 'order_adj_adventure_progress_v1';
const LEADERBOARD_KEY = 'order_adj_adventure_leaderboard_v1';

export const DEFAULT_PROGRESS: PlayerProgress = {
  playerName: 'Penjelajah Pantai',
  score: 0,
  stars: 0,
  hearts: 5,
  maxHearts: 5,
  unlockedLevel: 1,
  currentLevel: 1,
  collectedIds: [],
  talkedNpcIds: [],
  completedQuestIds: [],
  unlockedBadgeIds: [],
  bestQuizScore: 0,
  bestQuizAccuracy: 0,
  quizzesCompleted: 0,
  learnedCategories: [],
};

const SEED_LEADERBOARD: LeaderboardEntry[] = [
  {
    id: 'seed_1',
    playerName: 'Nadia S.',
    score: 1420,
    stars: 3,
    accuracy: 90,
    date: '2026-11-20',
  },
  {
    id: 'seed_2',
    playerName: 'Rafi Pratama',
    score: 1180,
    stars: 3,
    accuracy: 80,
    date: '2026-11-22',
  },
  {
    id: 'seed_3',
    playerName: 'Alya Kirana',
    score: 940,
    stars: 2,
    accuracy: 70,
    date: '2026-11-25',
  },
];

export function loadProgress(): PlayerProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      collectedIds: Array.isArray(parsed.collectedIds) ? parsed.collectedIds : [],
      talkedNpcIds: Array.isArray(parsed.talkedNpcIds) ? parsed.talkedNpcIds : [],
      completedQuestIds: Array.isArray(parsed.completedQuestIds) ? parsed.completedQuestIds : [],
      unlockedBadgeIds: Array.isArray(parsed.unlockedBadgeIds) ? parsed.unlockedBadgeIds : [],
      learnedCategories: Array.isArray(parsed.learnedCategories) ? parsed.learnedCategories : [],
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveProgress(progress: PlayerProgress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetProgressStorage(): PlayerProgress {
  const fresh = { ...DEFAULT_PROGRESS };
  saveProgress(fresh);
  return fresh;
}

export function loadLeaderboard(): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(LEADERBOARD_KEY);
    if (!raw) {
      localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(SEED_LEADERBOARD));
      return [...SEED_LEADERBOARD];
    }
    const parsed = JSON.parse(raw) as LeaderboardEntry[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [...SEED_LEADERBOARD];
    }
    return parsed.sort((a, b) => b.score - a.score).slice(0, 12);
  } catch {
    return [...SEED_LEADERBOARD];
  }
}

export function saveLeaderboardEntry(
  entry: Omit<LeaderboardEntry, 'id' | 'date'>
): LeaderboardEntry[] {
  const current = loadLeaderboard().map((item) => ({ ...item, isCurrentUser: false }));
  const today = new Date().toISOString().slice(0, 10);
  const newEntry: LeaderboardEntry = {
    ...entry,
    id: `run_${Date.now()}`,
    date: today,
    isCurrentUser: true,
  };
  const updated = [...current, newEntry]
    .sort((a, b) => b.score - a.score)
    .slice(0, 12);
  try {
    localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
  return updated;
}
