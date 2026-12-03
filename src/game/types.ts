export type CategoryId =
  | 'general' | 'islamic' | 'pakistan' | 'science'
  | 'sports' | 'geography' | 'movies' | 'math';

export interface Question {
  id: string;
  text: string;
  options: string[];
  correctIndex: number;
}

export interface Category {
  id: CategoryId;
  name: string;
  emoji: string;
  color: string;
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
}

/** What gets saved (everything except `hydrated`). */
export type PersistedState = Omit<GameState, 'hydrated'>;
