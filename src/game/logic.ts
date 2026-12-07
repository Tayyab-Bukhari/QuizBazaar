import {
  COINS_PER_CORRECT,
  PASS_RATIO,
} from './constants';
import type { Question } from './types';

/** +10 per correct answer, plus a growing bonus from the 3rd correct answer in a row (max +10). */
export function coinsForCorrect(streakAfterAnswer: number): number {
  const bonus = Math.min(Math.max(streakAfterAnswer - 2, 0), 5) * 2;
  return COINS_PER_CORRECT + bonus;
}

export function starsFor(correct: number, total: number, livesLeft: number): number {
  const ratio = total > 0 ? correct / total : 0;
  if (livesLeft <= 0 || ratio < PASS_RATIO - 1e-9) return 0;
  if (ratio >= 0.9 - 1e-9) return 3;
  if (ratio >= 0.7 - 1e-9) return 2;
  return 1;
}

export function scoreFor(correct: number, secondsLeftTotal: number, livesLeft: number): number {
  return correct * 100 + Math.round(secondsLeftTotal) * 2 + livesLeft * 50;
}

/** Picks two wrong option indexes to hide for the 50/50 hint. */
export function pickFiftyFiftyRemovals(question: Question): number[] {
  const wrong = question.options.map((_, i) => i).filter((i) => i !== question.correctIndex);
  return wrong.sort(() => Math.random() - 0.5).slice(0, 2);
}

export function formatCountdown(ms: number): string {
  const totalMin = Math.max(0, Math.ceil(ms / 60000));
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}
