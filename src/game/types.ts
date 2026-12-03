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
  /** Epoch ms of the last change; used to pick the newer copy when syncing with Firestore. */
  updatedAt: number;
}

/** What gets saved (everything except `hydrated`). */
export type PersistedState = Omit<GameState, 'hydrated'>;
