import AsyncStorage from '@react-native-async-storage/async-storage';
import { logError } from './telemetry';
import { dayKey, recordDailyGame, type GameSummary } from './dailyStatsService';
import { bumpAllTime, bumpWindow, loadBoards, type Boards } from './leaderboardService';
import { withAccountWrite } from './accountDeletionGuard';

/** Fields known when a game ends; ranks are filled in once the leaderboard answers. */
export type GameBase = Omit<GameSummary, 'rankAllTime' | 'rankWeek' | 'leaderboardScoreAll' | 'leaderboardScoreWeek'>;

interface Pending {
  id: string;
  uid: string;
  name: string;
  date: string;
  base: GameBase;
  // Each step is remembered once it succeeds, so a retry never counts the score twice.
  allTime?: [number, number];
  dayDone?: boolean;
  weekDone?: boolean;
  ranks?: Pick<GameSummary, 'rankAllTime' | 'rankWeek' | 'leaderboardScoreAll' | 'leaderboardScoreWeek'>;
  dailyDone?: boolean;
}

const KEY = 'qb:pendingGames:v1';

async function load(): Promise<Pending[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Pending[]) : [];
  } catch {
    return [];
  }
}
const save = (list: Pending[]) => AsyncStorage.setItem(KEY, JSON.stringify(list)).catch(() => undefined);

// One worker at a time, so an item is never processed twice concurrently.
let chain: Promise<unknown> = Promise.resolve();
const serial = <T,>(fn: () => Promise<T>): Promise<T> => {
  const next = chain.then(fn, fn);
  chain = next.catch(() => undefined);
  return next;
};

async function update(item: Pending) {
  const list = await load();
  await save(list.map((x) => (x.id === item.id ? item : x)));
}

/** Runs the remaining steps of one game. Returns the boards if the leaderboard step ran now. */
async function process(item: Pending): Promise<Boards | null> {
  let boards: Boards | null = null;
  if (!item.ranks) {
    if (!item.allTime) {
      item.allTime = await bumpAllTime(item.uid, item.name, item.base.score);
      await update(item);
    }
    if (!item.dayDone) {
      await bumpWindow('day', item.uid, item.name, item.base.score);
      item.dayDone = true;
      await update(item);
    }
    if (!item.weekDone) {
      await bumpWindow('week', item.uid, item.name, item.base.score);
      item.weekDone = true;
      await update(item);
    }
    boards = await loadBoards(item.uid, item.base.score, item.allTime[0], item.allTime[1]);
    item.ranks = {
      rankAllTime: boards.all.rankAfter,
      rankWeek: boards.week.rankAfter,
      leaderboardScoreAll: boards.all.scoreAfter,
      leaderboardScoreWeek: boards.week.scoreAfter,
    };
    await update(item);
  }
  if (!item.dailyDone) {
    await recordDailyGame(item.uid, { ...item.base, ...item.ranks }, item.date);
    item.dailyDone = true;
    await update(item);
  }
  const list = await load();
  await save(list.filter((x) => x.id !== item.id));
  return boards;
}

/**
 * Saves a finished game (won or lost) to the leaderboard and the daily stats. The game is written to
 * local storage first, so if the player is offline or the app closes it is retried by flushPendingGames.
 * Resolves with the boards for the pop-up, or null if the upload is still pending.
 */
export async function submitGame(uid: string, name: string, base: GameBase): Promise<Boards | null> {
  return withAccountWrite(uid, async () => {
    const item: Pending = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, uid, name, date: dayKey(), base };
    await save([...(await load()), item]);
    return serial(() => process(item)).catch((e) => { logError(e, 'submitGame failed (queued for retry)'); return null; });
  }).catch(() => null);
}

/** Retries games that could not be uploaded earlier. Safe to call often; never throws. */
export function flushPendingGames(uid: string): Promise<void> {
  return withAccountWrite(uid, () => serial(async () => {
    for (const item of (await load()).filter((x) => x.uid === uid)) {
      try {
        await process(item);
      } catch {
        return; // still offline: stop, try again later
      }
    }
  })).catch(() => undefined);
}
