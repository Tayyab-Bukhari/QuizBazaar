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
import { DAILY_COOLDOWN_MS, DAILY_REWARD, DECAY_MAX_DAYS, DECAY_PERIOD_MS, MAX_SCORES } from './constants';
import { ACHIEVEMENTS } from './achievements';
import { decayDue, playerRank } from './logic';
import { useNotifications } from './NotificationContext';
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
  | { type: 'applyDecay'; now: number }
  | { type: 'dismissDecay' }
  | { type: 'setSound'; on: boolean }
  | { type: 'reset' };

const initial: GameState = { hydrated: false, decayNotice: null, ...initialPersisted() };

function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'hydrate':
      return { ...action.state, hydrated: true, decayNotice: null };
    case 'remote':
      return { ...action.state, hydrated: true, decayNotice: state.decayNotice };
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
        lastPlayedAt: action.now, // any finished game, won or lost, restarts the 24h clock
        decayDaysCharged: 0,
        updatedAt: action.now,
      };
    }
    case 'claimDaily':
      return { ...state, coins: state.coins + DAILY_REWARD, lastDailyClaim: action.now, updatedAt: action.now };
    case 'applyDecay': {
      if (!state.hydrated) return state;
      // First launch (or an account from before this feature): start the clock, take nothing.
      if (state.lastPlayedAt === null) return { ...state, lastPlayedAt: action.now, decayDaysCharged: 0, updatedAt: action.now };
      const due = decayDue(state, action.now);
      if (due.days === 0) return state;
      return {
        ...state,
        coins: state.coins - due.amount,
        decayDaysCharged: state.decayDaysCharged + due.days,
        decayNotice: due.amount > 0 ? { amount: due.amount, days: due.days, rank: due.rank } : state.decayNotice,
        updatedAt: action.now,
      };
    }
    case 'dismissDecay':
      return { ...state, decayNotice: null };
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
  dismissDecay: () => void;
  /** Ms until the next full 24h without a game (coins start decaying), or null when not applicable. */
  decayInMs: () => number | null;
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initial);
  const { user, status } = useAuth();
  const uid = status === 'verified' && user ? user.uid : null;
  const { addNotification } = useNotifications();
  const previousForNotifications = useRef<PersistedState | null>(null);


  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);
  /** True once we've successfully compared with Firestore for the current user. */
  const remoteChecked = useRef(false);
  /** updatedAt of the newest copy known to be in Firestore. */
  const syncedAt = useRef(-1);

  const toPersisted = (s: GameState): PersistedState => {
    const { hydrated: _h, decayNotice: _n, ...persisted } = s;
    return persisted;
  };

  useEffect(() => {
    if (!uid || !state.hydrated) { previousForNotifications.current = null; return; }
    const previous = previousForNotifications.current;
    previousForNotifications.current = toPersisted(state);
    if (!previous) return;
    if (state.lastDailyClaim !== previous.lastDailyClaim && state.lastDailyClaim !== null) {
      addNotification({ kind: 'reward', title: 'Daily reward claimed', message: `You collected ${DAILY_REWARD} coins.` }, `daily-${state.lastDailyClaim}`);
    }
    if (state.decayDaysCharged > previous.decayDaysCharged) {
      const days = state.decayDaysCharged - previous.decayDaysCharged;
      const amount = Math.min(previous.coins, days * playerRank(previous.levelsCompleted).decayPerDay);
      if (amount > 0) addNotification({ kind: 'decay', title: 'Coins decayed', message: `${amount} coins were deducted after ${days} inactive ${days === 1 ? 'day' : 'days'}.` }, `decay-${state.lastPlayedAt}-${state.decayDaysCharged}`);
    }
    if (state.levelsCompleted !== previous.levelsCompleted) {
      const unlocked = ACHIEVEMENTS.filter((achievement) => !achievement.unlocked({ ...previous, hydrated: true, decayNotice: null }) && achievement.unlocked(state));
      for (const achievement of unlocked) {
        addNotification({ kind: 'general', title: `Achievement unlocked: ${achievement.title}`, message: achievement.description }, `achievement-${achievement.id}`);
      }
      if (state.levelsCompleted > previous.levelsCompleted) {
        addNotification({ kind: 'general', title: 'Level completed', message: `You have completed ${state.levelsCompleted} levels so far.` }, `levels-completed-${state.levelsCompleted}`);
      }
      const before = playerRank(previous.levelsCompleted);
      const after = playerRank(state.levelsCompleted);
      if (before.name !== after.name) addNotification({ kind: 'rank', title: `Rank ${after.name}`, message: `Your player rank changed from ${before.name} to ${after.name}.` }, `player-rank-${state.levelsCompleted}`);
    }
  }, [uid, state, addNotification]);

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
      stateRef.current = { ...local, hydrated: true, decayNotice: null };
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

  // Charge inactivity decay: when the data is ready, after a remote sync, when the app returns to the
  // foreground and once a minute. The reducer only charges full 24h periods, once each, so this is safe to repeat.
  useEffect(() => {
    if (!uid || !state.hydrated) return;
    dispatch({ type: 'applyDecay', now: Date.now() });
  }, [uid, state.hydrated, state.updatedAt]);
  useEffect(() => {
    if (!uid) return;
    const id = setInterval(() => dispatch({ type: 'applyDecay', now: Date.now() }), 60000);
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') dispatch({ type: 'applyDecay', now: Date.now() });
    });
    return () => { clearInterval(id); sub.remove(); };
  }, [uid]);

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
  const decayInMs = useCallback(() => {
    if (state.lastPlayedAt === null || state.decayDaysCharged >= DECAY_MAX_DAYS) return null;
    return Math.max(0, state.lastPlayedAt + (state.decayDaysCharged + 1) * DECAY_PERIOD_MS - Date.now());
  }, [state.lastPlayedAt, state.decayDaysCharged]);
  const dismissDecay = useCallback(() => dispatch({ type: 'dismissDecay' }), []);

  const value = useMemo(
    () => ({ state, addCoins, spendCoins, completeLevel, dailyAvailableInMs, claimDaily, setSound, resetProgress, dismissDecay, decayInMs }),
    [state, addCoins, spendCoins, completeLevel, dailyAvailableInMs, claimDaily, setSound, resetProgress, dismissDecay, decayInMs],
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
