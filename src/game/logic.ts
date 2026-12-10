import {
  COINS_PER_CORRECT,
  DECAY_MAX_DAYS,
  DECAY_PERIOD_MS,
  PASS_RATIO,
  PLAYER_RANKS,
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

/** Player rank (and its daily coin decay) from the number of levels won. */
export function playerRank(levelsWon: number) {
  let rank: (typeof PLAYER_RANKS)[number] = PLAYER_RANKS[0];
  for (const r of PLAYER_RANKS) if (levelsWon >= r.minWins) rank = r;
  return rank;
}

/**
 * Coins owed for inactivity right now. Only FULL 24h periods without a finished game count, each one
 * is charged once (`decayDaysCharged`), and the balance never goes below 0.
 */
export function decayDue(
  s: { lastPlayedAt: number | null; decayDaysCharged: number; levelsCompleted: number; coins: number },
  now: number,
): { days: number; amount: number; rank: string } {
  const rank = playerRank(s.levelsCompleted);
  if (s.lastPlayedAt === null) return { days: 0, amount: 0, rank: rank.name };
  const missed = Math.min(Math.floor(Math.max(0, now - s.lastPlayedAt) / DECAY_PERIOD_MS), DECAY_MAX_DAYS);
  const days = Math.max(0, missed - s.decayDaysCharged);
  return { days, amount: Math.min(s.coins, days * rank.decayPerDay), rank: rank.name };
}
