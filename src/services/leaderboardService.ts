import {
  collection,
  doc,
  getCountFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  where,
} from 'firebase/firestore';
import { db } from '@/firebase/config';

const TIMEOUT_MS = 10000;
/** How many top players we load per board. The popup shows the top 10. */
export const BOARD_SIZE = 10;

export interface BoardEntry {
  uid: string;
  name: string;
  score: number;
}

export type BoardKind = 'all' | 'week';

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
  all: Board;
  week: Board;
}

function withTimeout<T>(p: Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('Network timeout')), TIMEOUT_MS);
    p.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });
}

/** Monday (UTC) of the current week as YYYY-MM-DD. The weekly board resets when this changes. */
export function currentWeekKey(now = Date.now()): string {
  const d = new Date(now);
  const day = (d.getUTCDay() + 6) % 7; // Monday = 0
  d.setUTCDate(d.getUTCDate() - day);
  return d.toISOString().slice(0, 10);
}

const allCol = () => collection(db, 'leaderboard');
const weekCol = (weekKey: string) => collection(db, 'weeks', weekKey, 'scores');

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

/** Adds `gained` to the player's score in a collection and returns [scoreBefore, scoreAfter]. */
async function bump(col: ReturnType<typeof allCol>, uid: string, name: string, gained: number): Promise<[number, number]> {
  const ref = doc(col, uid);
  return withTimeout(
    runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      const prev = snap.exists() && typeof snap.data().score === 'number' ? (snap.data().score as number) : 0;
      const next = prev + gained;
      tx.set(ref, { name, score: next, updatedAt: Date.now() });
      return [prev, next] as [number, number];
    }),
  );
}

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
  const rankOf = async (list: BoardEntry[], score: number) => {
    const i = list.findIndex((e) => e.uid === uid);
    return i >= 0 ? i + 1 : (await countAbove(col, score)) + 1;
  };
  // When the player is outside the top list, before == after for everyone else, so count what is above.
  const [rankBefore, rankAfter] = await Promise.all([
    meIdx >= 0 ? rankOf(before, scoreBefore) : countAbove(col, scoreBefore).then((n) => n + 1),
    rankOf(after, scoreAfter),
  ]);
  return { before, after, rankBefore, rankAfter, scoreBefore, scoreAfter };
}

/**
 * Adds a finished game's score to the player's all-time and weekly totals and returns both boards,
 * with the "before" ordering so the UI can animate any rank change. Throws when offline.
 */
export async function recordScore(uid: string, name: string, gained: number): Promise<Boards> {
  const weekKey = currentWeekKey();
  const [allPrev, allNext] = await bump(allCol(), uid, name, gained);
  const [weekPrev, weekNext] = await bump(weekCol(weekKey), uid, name, gained);
  const [all, week] = await Promise.all([
    buildBoard(allCol(), uid, allPrev, allNext),
    buildBoard(weekCol(weekKey), uid, weekPrev, weekNext),
  ]);
  return { all, week };
}
