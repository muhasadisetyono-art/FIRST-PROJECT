export type OsascompCategory =
  | 'DETERMINER'
  | 'OPINION'
  | 'SIZE'
  | 'AGE'
  | 'TEMPERATURE'
  | 'SHAPE'
  | 'COLOR'
  | 'ORIGIN'
  | 'MATERIAL'
  | 'PARTICIPLE'
  | 'NOUN';

export interface OsascompInfo {
  id: OsascompCategory;
  order: number;
  label: string;
  shortLabel: string;
  indonesianTitle: string;
  description: string;
  examples: string[];
  colorHex: string;
  badgeBg: string;
  badgeText: string;
  samplePhrase: string;
  propType: NounPropType;
}

export type NounPropType =
  | 'seashell'
  | 'lantern'
  | 'boat'
  | 'surfboard'
  | 'chest'
  | 'hat'
  | 'cup'
  | 'guitar'
  | 'umbrella'
  | 'pearl';

export interface WordBlockData {
  id: string;
  word: string;
  category: OsascompCategory;
  meaningId: string;
}

export interface QuizQuestion {
  id: number;
  level: 1 | 2 | 3;
  indonesianPrompt: string;
  noun: string;
  nounMeaning: string;
  propType: NounPropType;
  blocks: WordBlockData[]; // Shuffled or source order shown as 1..N
  correctOrderIds: string[]; // Exact sequence of block IDs before noun
  explanationId: string; // Pembahasan lengkap dalam Bahasa Indonesia
}

export interface NpcDefinition {
  id: string;
  name: string;
  role: string;
  zoneLevel: 1 | 2 | 3;
  position: [number, number]; // x, z
  rotationY: number;
  accentColor: string;
  greeting: string;
  dialogs: {
    text: string;
    actionLabel?: string;
    actionType?: 'start_quiz' | 'open_learn' | 'unlock_hint' | 'close';
  }[];
  questId: string;
}

export interface CollectibleDefinition {
  id: string;
  type: 'pearl' | 'shell' | 'bottle';
  zoneLevel: 1 | 2 | 3;
  position: [number, number];
  wordHint: string;
  category: OsascompCategory;
  points: number;
}

export interface QuestDefinition {
  id: string;
  title: string;
  description: string;
  targetCount: number;
  rewardPoints: number;
  iconName: 'shell' | 'compass' | 'blocks' | 'trophy';
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  badgeColor: string;
  conditionText: string;
}

export interface LeaderboardEntry {
  id: string;
  playerName: string;
  score: number;
  stars: number;
  accuracy: number;
  date: string;
  isCurrentUser?: boolean;
}

export type GameMode = 'title' | 'explore' | 'quiz' | 'learn';

export interface PlayerProgress {
  playerName: string;
  score: number;
  stars: number;
  hearts: number;
  maxHearts: number;
  unlockedLevel: 1 | 2 | 3;
  currentLevel: 1 | 2 | 3;
  collectedIds: string[];
  talkedNpcIds: string[];
  completedQuestIds: string[];
  unlockedBadgeIds: string[];
  bestQuizScore: number;
  bestQuizAccuracy: number;
  quizzesCompleted: number;
  learnedCategories: OsascompCategory[];
}
