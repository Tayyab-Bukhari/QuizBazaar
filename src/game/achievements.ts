import type { Icon3DName } from '@/components/Icon3D';
import type { GameState } from './types';

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: Icon3DName;
  unit: string;
  target: number;
  /** Current value of the thing this badge counts (can exceed `target`). */
  current: (s: GameState) => number;
  unlocked: (s: GameState) => boolean;
}

export const totalStars = (s: GameState) =>
  Object.values(s.progress).reduce((sum, p) => sum + (p?.stars.reduce((a, b) => a + (b ?? 0), 0) ?? 0), 0);

const LEVELS_PER_CATEGORY = 50;
type CatProgress = { stars: number[] };
const cats = (s: GameState) => Object.values(s.progress).filter((p): p is NonNullable<typeof p> => !!p);
const wonCount = (p: CatProgress) => Array.from({ length: LEVELS_PER_CATEGORY }, (_, i) => p.stars[i] ?? 0).filter((x) => x > 0).length;
const threeCount = (p: CatProgress) => Array.from({ length: LEVELS_PER_CATEGORY }, (_, i) => p.stars[i] ?? 0).filter((x) => x >= 3).length;

const make = (id: string, title: string, description: string, icon: Icon3DName, unit: string, target: number, current: (s: GameState) => number): Achievement =>
  ({ id, title, description, icon, unit, target, current, unlocked: (s) => current(s) >= target });

const wins = (id: string, title: string, n: number, icon: Icon3DName) => make(id, title, `Win ${n} level${n > 1 ? 's' : ''}`, icon, 'levels won', n, (s) => s.levelsCompleted);
const stars = (id: string, title: string, n: number, icon: Icon3DName) => make(id, title, `Collect ${n} stars`, icon, 'stars', n, totalStars);
const coins = (id: string, title: string, n: number, icon: Icon3DName) => make(id, title, `Have ${n.toLocaleString('en-US')} coins`, icon, 'coins', n, (s) => s.coins);
const score = (id: string, title: string, n: number, icon: Icon3DName) => make(id, title, `Score ${n.toLocaleString('en-US')} in a level`, icon, 'best score', n, (s) => s.scores[0]?.score ?? 0);
const played = (s: GameState) => cats(s).filter((p) => wonCount(p) > 0).length;
const finished = (s: GameState) => cats(s).filter((p) => wonCount(p) >= LEVELS_PER_CATEGORY).length;

export const ACHIEVEMENTS: Achievement[] = [
  // Levels won
  wins('first-win', 'First Win', 1, 'medal'),
  wins('wins-10', 'Quiz Champion', 10, 'trophy'),
  wins('wins-25', 'Brainiac', 25, 'bulb'),
  wins('wins-50', 'Scholar', 50, 'owl'),
  wins('wins-100', 'Quiz Master', 100, 'trophy'),
  wins('wins-250', 'Legend', 250, 'rocket'),
  // Stars
  stars('star-10', 'Star Collector', 10, 'star'),
  stars('star-50', 'Rising Star', 50, 'star'),
  stars('star-150', 'Star Hoarder', 150, 'medal'),
  stars('star-300', 'Galaxy', 300, 'rocket'),
  // Coins
  coins('coins-500', 'Coin Saver', 500, 'coin'),
  coins('coins-2000', 'Treasure Hunter', 2000, 'gift'),
  coins('coins-10000', 'Tycoon', 10000, 'coin'),
  // Score
  score('score-1000', 'High Flyer', 1000, 'rocket'),
  score('score-2000', 'Sharp Mind', 2000, 'bulb'),
  score('score-3000', 'Genius', 3000, 'flame'),
  // Categories
  make('cats-3', 'Explorer', 'Win a level in 3 categories', 'book', 'categories played', 3, played),
  make('cats-6', 'Globetrotter', 'Win a level in 6 categories', 'gamepad', 'categories played', 6, played),
  make('cat-master', 'Category Master', 'Finish all 50 levels of a category', 'trophy', 'categories finished', 1, finished),
  make('triple-crown', 'Triple Crown', 'Finish all 50 levels in 3 categories', 'medal', 'categories finished', 3, finished),
  make('grand-master', 'Grand Master', 'Finish all 50 levels in 6 categories', 'trophy', 'categories finished', 6, finished),
  // Perfection
  make('perfect-10', 'Perfectionist', 'Earn 3 stars on 10 levels', 'flame', '3-star levels', 10, (s) => cats(s).reduce((sum, p) => sum + threeCount(p), 0)),
  make('perfect-50', 'Shining Star', 'Earn 3 stars on 50 levels', 'star', '3-star levels', 50, (s) => cats(s).reduce((sum, p) => sum + threeCount(p), 0)),
  make('flawless', 'Flawless', 'Earn 3 stars on all 50 levels of a category', 'heart', '3-star levels in one category', LEVELS_PER_CATEGORY, (s) => Math.max(0, ...cats(s).map(threeCount))),
];
