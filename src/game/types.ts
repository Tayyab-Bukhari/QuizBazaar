/** Firestore category doc id (slug), e.g. "islamic-studies". */
export type CategoryId = string;

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface Question {
  id: string;
  text: string;
  /** Always exactly 4 options. */
  options: string[];
  correctIndex: number;
  explanation?: string;
  difficulty?: Difficulty;
}

export interface Category {
  id: CategoryId;
  name: string;
  icon: string;
  color: string;
  order: number;
  totalLevels: number;
}

export interface CategoryProgress {
  /** Highest unlocked level (1-based). */
  unlocked: number;
  /** stars[level-1] = best stars earned (0-3). */
  stars: number[];
}

export interface ScoreEntry {
  id: string;
  category: CategoryId;
  level: number;
  score: number;
  date: number;
}

export interface GameState {
  hydrated: boolean;
  coins: number;
  progress: Partial<Record<CategoryId, CategoryProgress>>;
  scores: ScoreEntry[];
  levelsCompleted: number;
  lastDailyClaim: number | null;
  soundOn: boolean;
  /** Epoch ms of the last finished game (win or lose). null until the first launch sets it. */
  lastPlayedAt: number | null;
  /** Full missed days already charged since the last game (resets when a game is played). */
  decayDaysCharged: number;
  /** Set when coins were just taken for inactivity, so the UI can explain it. Never persisted. */
  decayNotice: { amount: number; days: number; rank: string } | null;
  /** Epoch ms of the last change; used to pick the newer copy when syncing with Firestore. */
  updatedAt: number;
}

/** What gets saved (everything except `hydrated`). */
export type PersistedState = Omit<GameState, 'hydrated' | 'decayNotice'>;
