import type { Icon3DName } from '@/components/Icon3D';
import type { GameState } from './types';

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: Icon3DName;
  unlocked: (s: GameState) => boolean;
}

export const totalStars = (s: GameState) =>
  Object.values(s.progress).reduce((sum, p) => sum + (p?.stars.reduce((a, b) => a + (b ?? 0), 0) ?? 0), 0);

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first-win', title: 'First Win', description: 'Win your first level', icon: 'medal', unlocked: (s) => s.levelsCompleted >= 1 },
  { id: 'star-10', title: 'Star Collector', description: 'Collect 10 stars', icon: 'star', unlocked: (s) => totalStars(s) >= 10 },
  { id: 'coins-500', title: 'Coin Saver', description: 'Have 500 coins', icon: 'coin', unlocked: (s) => s.coins >= 500 },
  { id: 'wins-10', title: 'Quiz Champion', description: 'Win 10 levels', icon: 'trophy', unlocked: (s) => s.levelsCompleted >= 10 },
  { id: 'score-1000', title: 'High Flyer', description: 'Score 1000 in a level', icon: 'rocket', unlocked: (s) => (s.scores[0]?.score ?? 0) >= 1000 },
  { id: 'wins-25', title: 'Brainiac', description: 'Win 25 levels', icon: 'bulb', unlocked: (s) => s.levelsCompleted >= 25 },
];
