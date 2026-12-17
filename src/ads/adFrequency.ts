import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Interstitial rule: after every 3rd finished game (won OR lost) a full-screen ad is shown automatically
 * on the results screen. The counter is saved on the device so it survives app restarts.
 */
export const INTERSTITIAL_EVERY_N_GAMES = 3;

const KEY = 'qb:ads:finishedGames';

/** Counts one more finished game and returns the new total. */
export async function registerFinishedGame(): Promise<number> {
  let next = 1;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    next = (Number.parseInt(raw ?? '0', 10) || 0) + 1;
    await AsyncStorage.setItem(KEY, String(next));
  } catch {
    // counter is best effort
  }
  return next;
}

/** True for the 3rd, 6th, 9th ... finished game. */
export const isInterstitialGame = (finishedGames: number) =>
  finishedGames > 0 && finishedGames % INTERSTITIAL_EVERY_N_GAMES === 0;
