import AsyncStorage from '@react-native-async-storage/async-storage';
import { START_COINS } from './constants';
import type { PersistedState } from './types';

const KEY = 'quizbazaar:state:v1';

export const initialPersisted = (): PersistedState => ({
  coins: START_COINS,
  progress: {},
  scores: [],
  levelsCompleted: 0,
  lastDailyClaim: null,
  soundOn: true,
});

export async function loadState(): Promise<PersistedState> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return initialPersisted();
    return { ...initialPersisted(), ...(JSON.parse(raw) as Partial<PersistedState>) };
  } catch {
    return initialPersisted();
  }
}

export async function saveState(state: PersistedState): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Persisting is best effort; the in-memory state stays authoritative.
  }
}
