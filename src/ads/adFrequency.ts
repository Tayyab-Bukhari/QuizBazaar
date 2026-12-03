/**
 * All ad frequency-capping rules live here.
 * State is in-memory on purpose: caps reset per app session, which is the safe (less aggressive) side
 * only for the timestamps; the "every 3rd level" rule uses the persisted completed-level counter.
 */
export const INTERSTITIAL_EVERY_N_LEVELS = 3;
export const INTERSTITIAL_MIN_GAP_MS = 2 * 60 * 1000;
export const AFTER_APP_OPEN_COOLDOWN_MS = 60 * 1000;

let lastInterstitialAt = 0;
let lastAppOpenAt = 0;

export const markInterstitialShown = (now = Date.now()) => { lastInterstitialAt = now; };
export const markAppOpenShown = (now = Date.now()) => { lastAppOpenAt = now; };

/** True when this completed-level count is one that should trigger an interstitial (3, 6, 9, ...). */
export const isInterstitialLevel = (levelsCompleted: number) =>
  levelsCompleted > 0 && levelsCompleted % INTERSTITIAL_EVERY_N_LEVELS === 0;

export function canShowInterstitial(levelsCompleted: number, now = Date.now()): boolean {
  return (
    isInterstitialLevel(levelsCompleted) &&
    now - lastInterstitialAt >= INTERSTITIAL_MIN_GAP_MS &&
    now - lastAppOpenAt >= AFTER_APP_OPEN_COOLDOWN_MS
  );
}
