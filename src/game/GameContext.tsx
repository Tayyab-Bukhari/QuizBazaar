import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';
import { useAuth } from '@/auth/AuthContext';
import { flushPendingGames } from '@/services/gameSync';
import { fetchProgress, pushProgress } from '@/services/progressService';
import { DAILY_COOLDOWN_MS, DAILY_REWARD, MAX_SCORES } from './constants';
import { initialPersisted, loadState, saveState } from './storage';
import type {
  CategoryId,
  CategoryProgress,
  GameState,
  PersistedState,
  ScoreEntry,
} from './types';

type Action =
  | { type: 'hydrate'; state: PersistedState }
  | { type: 'remote'; state: PersistedState }
  | { type: 'clear' }
  | { type: 'addCoins'; amount: number }
  | { type: 'spendCoins'; amount: number }
  | {
      type: 'completeLevel';
      category: CategoryId;
      level: number;
      stars: number;
      score: number;
      now: number;
    }
  | { type: 'claimDaily'; now: number }
  | { type: 'setSound'; on: boolean }
  | { type: 'reset' };

const initial: GameState = { hydrated: false, ...initialPersisted() };

function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'hydrate':
      return { ...action.state, hydrated: true };
    case 'remote':
      return { ...action.state, hydrated: true };
    case 'clear':
      return initial;
    case 'addCoins':
      return { ...state, coins: state.coins + action.amount, updatedAt: Date.now() };
    case 'spendCoins':
      return { ...state, coins: Math.max(0, state.coins - action.amount), updatedAt: Date.now() };
    case 'completeLevel': {
      const prev: CategoryProgress = state.progress[action.category] ?? { unlocked: 1, stars: [] };
      const stars = [...prev.stars];
      stars[action.level - 1] = Math.max(stars[action.level - 1] ?? 0, action.stars);
      const passed = action.stars > 0;
      const unlocked = passed
        ? Math.max(prev.unlocked, action.level + 1) // UI caps at the category's totalLevels
        : prev.unlocked;
      const entry: ScoreEntry = {
        id: `${action.now}-${action.category}-${action.level}`,
        category: action.category,
        level: action.level,
        score: action.score,
        date: action.now,
      };
      const scores = [...state.scores, entry].sort((a, b) => b.score - a.score).slice(0, MAX_SCORES);
      return {
        ...state,
        progress: { ...state.progress, [action.category]: { unlocked, stars } },
        scores,
        levelsCompleted: passed ? state.levelsCompleted + 1 : state.levelsCompleted,
        updatedAt: action.now,
      };
    }
    case 'claimDaily':
      return { ...state, coins: state.coins + DAILY_REWARD, lastDailyClaim: action.now, updatedAt: action.now };
    case 'setSound':
      return { ...state, soundOn: action.on, updatedAt: Date.now() };
    case 'reset':
      return { ...state, ...initialPersisted(), soundOn: state.soundOn, updatedAt: Date.now() };
  }
}

interface GameContextValue {
  state: GameState;
  addCoins: (amount: number) => void;
  /** Returns false (and spends nothing) if the player can't afford it. */
  spendCoins: (amount: number) => boolean;
  completeLevel: (category: CategoryId, level: number, stars: number, score: number) => void;
  dailyAvailableInMs: () => number;
  claimDaily: () => boolean;
  setSound: (on: boolean) => void;
  resetProgress: () => void;
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initial);
  const { user, status } = useAuth();
  const uid = status === 'verified' && user ? user.uid : null;

  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);
  /** True once we've successfully compared with Firestore for the current user. */
  const remoteChecked = useRef(false);
  /** updatedAt of the newest copy known to be in Firestore. */
  const syncedAt = useRef(-1);

  const toPersisted = (s: GameState): PersistedState => {
    const { hydrated: _h, ...persisted } = s;
    return persisted;
  };

  // Load this user's progress: local cache first (instant/offline), then reconcile with Firestore.
  useEffect(() => {
    dispatch({ type: 'clear' });
    remoteChecked.current = false;
    syncedAt.current = -1;
    if (!uid) return;
    let alive = true;

    const syncRemote = async () => {
      try {
        const remote = await fetchProgress(uid);
        if (!alive) return;
        remoteChecked.current = true;
        const local = stateRef.current;
        if (remote && remote.updatedAt > local.updatedAt) {
          syncedAt.current = remote.updatedAt;
          dispatch({ type: 'remote', state: remote });
        } else {
          syncedAt.current = remote?.updatedAt ?? -1;
          if (local.updatedAt > syncedAt.current || !remote) {
            await pushProgress(uid, toPersisted(local));
            syncedAt.current = local.updatedAt;
          }
        }
      } catch {
        // Offline / Firestore unreachable: keep playing from the local copy and retry later.
      }
    };

    (async () => {
      const local = await loadState(uid);
      if (!alive) return;
      dispatch({ type: 'hydrate', state: local });
      stateRef.current = { ...local, hydrated: true };
      await syncRemote();
      void flushPendingGames(uid);
    })();

    const retry = setInterval(() => {
      void flushPendingGames(uid);
      if (!remoteChecked.current) { void syncRemote(); return; }
      const cur = stateRef.current;
      if (cur.hydrated && cur.updatedAt > syncedAt.current) {
        pushProgress(uid, toPersisted(cur)).then(() => { syncedAt.current = Math.max(syncedAt.current, cur.updatedAt); }).catch(() => undefined);
      }
    }, 30000);
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') {
        if (!remoteChecked.current) void syncRemote();
        void flushPendingGames(uid);
        return;
      }
      // Leaving the app: flush any unsynced progress right away.
      const cur = stateRef.current;
      if (remoteChecked.current && cur.hydrated && cur.updatedAt > syncedAt.current) {
        pushProgress(uid, toPersisted(cur)).then(() => { syncedAt.current = Math.max(syncedAt.current, cur.updatedAt); }).catch(() => undefined);
      }
    });
    return () => { alive = false; clearInterval(retry); sub.remove(); };
  }, [uid]);

  // Persist locally on every change and push to Firestore shortly after (debounced).
  useEffect(() => {
    if (!state.hydrated || !uid) return;
    const persisted = toPersisted(state);
    void saveState(uid, persisted);
    if (!remoteChecked.current || persisted.updatedAt <= syncedAt.current) return;
    const t = setTimeout(() => {
      pushProgress(uid, persisted)
        .then(() => { syncedAt.current = Math.max(syncedAt.current, persisted.updatedAt); })
        .catch(() => undefined); // stays unsynced; flushed on next change / app background / retry
    }, 1500);
    return () => clearTimeout(t);
  }, [state, uid]);

  const addCoins = useCallback((amount: number) => dispatch({ type: 'addCoins', amount }), []);

  const spendCoins = useCallback(
    (amount: number) => {
      if (state.coins < amount) return false;
      dispatch({ type: 'spendCoins', amount });
      return true;
    },
    [state.coins],
  );

  const completeLevel = useCallback(
    (category: CategoryId, level: number, stars: number, score: number) =>
      dispatch({ type: 'completeLevel', category, level, stars, score, now: Date.now() }),
    [],
  );

  const dailyAvailableInMs = useCallback(() => {
    if (state.lastDailyClaim === null) return 0;
    return Math.max(0, state.lastDailyClaim + DAILY_COOLDOWN_MS - Date.now());
  }, [state.lastDailyClaim]);

  const claimDaily = useCallback(() => {
    if (dailyAvailableInMs() > 0) return false;
    dispatch({ type: 'claimDaily', now: Date.now() });
    return true;
  }, [dailyAvailableInMs]);

  const setSound = useCallback((on: boolean) => dispatch({ type: 'setSound', on }), []);
  const resetProgress = useCallback(() => dispatch({ type: 'reset' }), []);

  const value = useMemo(
    () => ({ state, addCoins, spendCoins, completeLevel, dailyAvailableInMs, claimDaily, setSound, resetProgress }),
    [state, addCoins, spendCoins, completeLevel, dailyAvailableInMs, claimDaily, setSound, resetProgress],
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside <GameProvider>');
  return ctx;
}

export const getProgress = (state: GameState, category: CategoryId): CategoryProgress =>
  state.progress[category] ?? { unlocked: 1, stars: [] };
