import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  where,
} from 'firebase/firestore';
import { db } from '@/firebase/config';
import { withAccountWrite } from './accountDeletionGuard';

const TIMEOUT_MS = 10000;
/** How many top players we load per board. The popup shows the top 10. */
export const BOARD_SIZE = 10;

export interface BoardEntry {
  uid: string;
  name: string;
  score: number;
}

export type BoardKind = 'day' | 'week' | 'all';

export interface Board {
  /** Top players before this game was counted (reconstructed locally). */
  before: BoardEntry[];
  /** Top players now. */
  after: BoardEntry[];
  /** 1-based rank of the current player before / after this game. */
  rankBefore: number;
  rankAfter: number;
  scoreBefore: number;
  scoreAfter: number;
}

export interface Boards {
  day: Board;
  week: Board;
  all: Board;
}

function withTimeout<T>(p: Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('Network timeout')), TIMEOUT_MS);
    p.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });
}

const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;
const floorTo = (t: number, unit: number) => Math.floor(t / unit) * unit;

/**
 * Daily and Weekly are rolling windows built from small score buckets:
 *   scoreHours: one document per player per UTC hour  -> "Daily"  = the last 24 hours
 *   scoreDays:  one document per player per UTC day   -> "Weekly" = the last 7 days (today + 6)
 * Document id is `${uid}_${bucketStartMs}`.
 */
const WINDOWS = {
  day: { coll: 'scoreHours', unit: HOUR_MS, buckets: 24 },
  week: { coll: 'scoreDays', unit: DAY_MS, buckets: 7 },
} as const;

const allCol = () => collection(db, 'leaderboard');
const bucketCol = (kind: 'day' | 'week') => collection(db, WINDOWS[kind].coll);
const windowStart = (kind: 'day' | 'week', now: number) => {
  const w = WINDOWS[kind];
  return floorTo(now, w.unit) - (w.buckets - 1) * w.unit;
};

const byRank = (a: BoardEntry, b: BoardEntry) => b.score - a.score || (a.uid < b.uid ? -1 : 1);

async function fetchTop(col: ReturnType<typeof allCol>): Promise<BoardEntry[]> {
  const snap = await withTimeout(getDocs(query(col, orderBy('score', 'desc'), limit(BOARD_SIZE))));
  const out: BoardEntry[] = [];
  snap.forEach((d) => {
    const x = d.data();
    if (typeof x.score !== 'number') return;
    out.push({ uid: d.id, name: typeof x.name === 'string' && x.name ? x.name : 'Player', score: x.score });
  });
  return out.sort(byRank);
}

async function countAbove(col: ReturnType<typeof allCol>, score: number): Promise<number> {
  const snap = await withTimeout(getCountFromServer(query(col, where('score', '>', score))));
  return snap.data().count;
}

/** Adds `gained` to the player's all-time total and returns [scoreBefore, scoreAfter]. */
async function bump(uid: string, name: string, gained: number): Promise<[number, number]> {
  return withAccountWrite(uid, async () => {
    const ref = doc(allCol(), uid);
    return withTimeout(
    runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      const prev = snap.exists() && typeof snap.data().score === 'number' ? (snap.data().score as number) : 0;
      const next = prev + gained;
      tx.set(ref, { name, score: next, updatedAt: Date.now() });
      return [prev, next] as [number, number];
    }),
    );
  });
}

/** Adds `gained` to the player's bucket for the current hour/day. */
async function bumpBucket(kind: 'day' | 'week', uid: string, name: string, gained: number, now: number): Promise<void> {
  await withAccountWrite(uid, async () => {
    const start = floorTo(now, WINDOWS[kind].unit);
    const ref = doc(bucketCol(kind), `${uid}_${start}`);
    await withTimeout(
    runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      const prev = snap.exists() && typeof snap.data().score === 'number' ? (snap.data().score as number) : 0;
      tx.set(ref, { uid, name, score: prev + gained, start, updatedAt: now });
    }),
    );
  });
}

/** All-time board: top list before/after this game plus the player's ranks. */
async function buildBoard(
  col: ReturnType<typeof allCol>,
  uid: string,
  scoreBefore: number,
  scoreAfter: number,
): Promise<Board> {
  const after = await fetchTop(col);
  const meIdx = after.findIndex((e) => e.uid === uid);
  const before =
    meIdx >= 0
      ? after.map((e) => (e.uid === uid ? { ...e, score: scoreBefore } : e)).sort(byRank)
      : after;
  // Outside the top list everyone else is unchanged, so count how many players are above.
  const [rankBefore, rankAfter] = await Promise.all([
    meIdx >= 0 ? before.findIndex((e) => e.uid === uid) + 1 : countAbove(col, scoreBefore).then((n) => n + 1),
    meIdx >= 0 ? meIdx + 1 : countAbove(col, scoreAfter).then((n) => n + 1),
  ]);
  return { before, after, rankBefore, rankAfter, scoreBefore, scoreAfter };
}

/** Everyone's total inside the rolling window, best first. */
async function fetchWindow(kind: 'day' | 'week', now: number): Promise<BoardEntry[]> {
  const snap = await withTimeout(
    getDocs(query(bucketCol(kind), where('start', '>=', windowStart(kind, now)), limit(5000))),
  );
  const totals = new Map<string, BoardEntry & { at: number }>();
  snap.forEach((d) => {
    const x = d.data();
    if (typeof x.uid !== 'string' || typeof x.score !== 'number') return;
    const at = typeof x.updatedAt === 'number' ? x.updatedAt : 0;
    const cur = totals.get(x.uid);
    const name = typeof x.name === 'string' && x.name ? x.name : 'Player';
    if (!cur) totals.set(x.uid, { uid: x.uid, name, score: x.score, at });
    else {
      cur.score += x.score;
      if (at >= cur.at) { cur.name = name; cur.at = at; } // newest name wins
    }
  });
  return [...totals.values()].map(({ uid, name, score }) => ({ uid, name, score })).sort(byRank);
}

function windowBoard(all: BoardEntry[], uid: string, gained: number): Board {
  const myAfter = all.find((e) => e.uid === uid);
  const scoreAfter = myAfter?.score ?? gained;
  const scoreBefore = Math.max(0, scoreAfter - gained);
  const after = all;
  const before = all
    .map((e) => (e.uid === uid ? { ...e, score: scoreBefore } : e))
    .filter((e) => e.score > 0)
    .sort(byRank);
  const rankIn = (list: BoardEntry[]) => {
    const i = list.findIndex((e) => e.uid === uid);
    return i >= 0 ? i + 1 : list.length + 1;
  };
  return {
    before: before.slice(0, BOARD_SIZE),
    after: after.slice(0, BOARD_SIZE),
    rankBefore: rankIn(before),
    rankAfter: rankIn(after),
    scoreBefore,
    scoreAfter,
  };
}

/** Step 1: adds the score to the all-time total. Returns [scoreBefore, scoreAfter]. */
export const bumpAllTime = bump;

/** Step 2: adds the score to the current hour (Daily) or day (Weekly) bucket. */
export const bumpWindow = (kind: 'day' | 'week', uid: string, name: string, gained: number) =>
  bumpBucket(kind, uid, name, gained, Date.now());

/**
 * Step 3: reads the three boards after the score was counted, with the "before" ordering so the UI
 * can animate any rank change. Does not change any score.
 */
export async function loadBoards(uid: string, gained: number, allPrev: number, allNext: number): Promise<Boards> {
  const now = Date.now();
  const [all, dayAll, weekAll] = await Promise.all([
    buildBoard(allCol(), uid, allPrev, allNext),
    fetchWindow('day', now),
    fetchWindow('week', now),
  ]);
  return { all, day: windowBoard(dayAll, uid, gained), week: windowBoard(weekAll, uid, gained) };
}

export interface Community {
  entries: BoardEntry[];
  /** The player's own entry and 1-based rank (null when they have not played yet). */
  me: (BoardEntry & { rank: number }) | null;
}

/** Reads the community ranking (top `size`) plus the player's own rank. Does not change any score. */
export async function loadCommunity(kind: BoardKind, uid: string, size = 50): Promise<Community> {
  if (kind !== 'all') {
    const everyone = await fetchWindow(kind, Date.now());
    const i = everyone.findIndex((e) => e.uid === uid);
    return { entries: everyone.slice(0, size), me: i >= 0 ? { ...everyone[i], rank: i + 1 } : null };
  }
  const col = allCol();
  const snap = await withTimeout(getDocs(query(col, orderBy('score', 'desc'), limit(size))));
  const entries: BoardEntry[] = [];
  snap.forEach((d) => {
    const x = d.data();
    if (typeof x.score !== 'number') return;
    entries.push({ uid: d.id, name: typeof x.name === 'string' && x.name ? x.name : 'Player', score: x.score });
  });
  entries.sort(byRank);

  const idx = entries.findIndex((e) => e.uid === uid);
  if (idx >= 0) return { entries, me: { ...entries[idx], rank: idx + 1 } };

  const mine = await withTimeout(getDoc(doc(col, uid)));
  if (!mine.exists() || typeof mine.data().score !== 'number') return { entries, me: null };
  const score = mine.data().score as number;
  const name = typeof mine.data().name === 'string' ? (mine.data().name as string) : 'Player';
  return { entries, me: { uid, name, score, rank: (await countAbove(col, score)) + 1 } };
}
