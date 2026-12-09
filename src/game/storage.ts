import AsyncStorage from '@react-native-async-storage/async-storage';
import { START_COINS } from './constants';
import type { PersistedState } from './types';
import { withAccountWrite } from '@/services/accountDeletionGuard';

/** Progress is cached per user so accounts on one device never see each other's data. */
const keyFor = (uid: string) => `quizbazaar:state:v2:${uid}`;

export const initialPersisted = (): PersistedState => ({
  coins: START_COINS,
  progress: {},
  scores: [],
  levelsCompleted: 0,
  lastDailyClaim: null,
  soundOn: true,
  lastPlayedAt: null,
  decayDaysCharged: 0,
  updatedAt: 0,
});

/** Fills missing fields and fixes holes/nulls (Firestore and JSON turn sparse arrays into null). */
export function normalizeState(raw: Partial<PersistedState> | null | undefined): PersistedState {
  const base = initialPersisted();
  if (!raw) return base;
  const progress: PersistedState['progress'] = {};
  for (const [cat, p] of Object.entries(raw.progress ?? {})) {
    if (!p) continue;
    progress[cat] = {
      unlocked: Number.isInteger(p.unlocked) && p.unlocked > 0 ? p.unlocked : 1,
      stars: Array.from(p.stars ?? [], (n) => (typeof n === 'number' ? n : 0)),
    };
  }
  return {
    coins: typeof raw.coins === 'number' && raw.coins >= 0 ? Math.floor(raw.coins) : base.coins,
    progress,
    scores: Array.isArray(raw.scores) ? raw.scores : [],
    levelsCompleted: typeof raw.levelsCompleted === 'number' ? raw.levelsCompleted : 0,
    lastDailyClaim: typeof raw.lastDailyClaim === 'number' ? raw.lastDailyClaim : null,
    soundOn: typeof raw.soundOn === 'boolean' ? raw.soundOn : true,
    lastPlayedAt: typeof raw.lastPlayedAt === 'number' ? raw.lastPlayedAt : null,
    decayDaysCharged:
      typeof raw.decayDaysCharged === 'number' && raw.decayDaysCharged >= 0 ? Math.floor(raw.decayDaysCharged) : 0,
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : 0,
  };
}

export async function loadState(uid: string): Promise<PersistedState> {
  try {
    const raw = await AsyncStorage.getItem(keyFor(uid));
    return normalizeState(raw ? (JSON.parse(raw) as Partial<PersistedState>) : null);
  } catch {
    return initialPersisted();
  }
}

export async function saveState(uid: string, state: PersistedState): Promise<void> {
  try {
    await withAccountWrite(uid, () => AsyncStorage.setItem(keyFor(uid), JSON.stringify(state)));
  } catch {
    // Persisting is best effort; the in-memory state stays authoritative.
  }
}
