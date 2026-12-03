import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type ReactNode,
} from 'react';
import { DAILY_COOLDOWN_MS, DAILY_REWARD, LEVELS_PER_CATEGORY, MAX_SCORES } from './constants';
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
    case 'addCoins':
      return { ...state, coins: state.coins + action.amount };
    case 'spendCoins':
      return { ...state, coins: Math.max(0, state.coins - action.amount) };
    case 'completeLevel': {
      const prev: CategoryProgress = state.progress[action.category] ?? { unlocked: 1, stars: [] };
      const stars = [...prev.stars];
      stars[action.level - 1] = Math.max(stars[action.level - 1] ?? 0, action.stars);
      const passed = action.stars > 0;
      const unlocked = passed
        ? Math.min(LEVELS_PER_CATEGORY, Math.max(prev.unlocked, action.level + 1))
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
      };
    }
    case 'claimDaily':
      return { ...state, coins: state.coins + DAILY_REWARD, lastDailyClaim: action.now };
    case 'setSound':
      return { ...state, soundOn: action.on };
    case 'reset':
      return { ...state, ...initialPersisted(), soundOn: state.soundOn };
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

  useEffect(() => {
    let alive = true;
    loadState().then((s) => { if (alive) dispatch({ type: 'hydrate', state: s }); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!state.hydrated) return;
    const { hydrated: _h, ...persisted } = state;
    void saveState(persisted);
  }, [state]);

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
