/** Questions per level, by block of 10 levels: 1-10, 11-20, 21-30, 31-40, 41-50. */
export const QUESTIONS_BY_LEVEL_BLOCK = [6, 12, 20, 30, 40] as const;
export const LEVELS_PER_BLOCK = 10;
export function questionsForLevel(level: number): number {
  const block = Math.min(
    Math.max(Math.floor((level - 1) / LEVELS_PER_BLOCK), 0),
    QUESTIONS_BY_LEVEL_BLOCK.length - 1,
  );
  return QUESTIONS_BY_LEVEL_BLOCK[block];
}
export const SECONDS_PER_QUESTION = 15;
export const LIVES_PER_LEVEL = 3;
export const COINS_PER_CORRECT = 10;
export const START_COINS = 100;
export const DAILY_REWARD = 100;
export const DAILY_COOLDOWN_MS = 24 * 60 * 60 * 1000;
export const HINT_COST = { fifty: 40, skip: 60 } as const;
export const MAX_SCORES = 20;
/** Share of questions that must be correct to pass (6 of 10 before). */
export const PASS_RATIO = 0.6;
export const REWARDED_INTERSTITIAL_BONUS = 50;
/** Coins for watching an opt-in rewarded ad on the Coins tab. */
export const REWARDED_COINS = 25;

/** Coin decay: a player who plays nothing for a full 24 hours loses coins for each full day missed. */
export const DECAY_PERIOD_MS = 24 * 60 * 60 * 1000;
/** At most this many missed days are charged for one absence, so coming back is never brutal. */
export const DECAY_MAX_DAYS = 7;
/** Player ranks by levels won; `decayPerDay` is the coins lost for each full 24h without playing. */
export const PLAYER_RANKS = [
  { name: 'Beginner', minWins: 0, decayPerDay: 5 },
  { name: 'Explorer', minWins: 5, decayPerDay: 10 },
  { name: 'Pro', minWins: 15, decayPerDay: 20 },
  { name: 'Expert', minWins: 30, decayPerDay: 35 },
  { name: 'Master', minWins: 50, decayPerDay: 50 },
] as const;
