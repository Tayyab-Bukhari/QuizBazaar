import { doc, runTransaction, updateDoc } from 'firebase/firestore';
import { db } from '@/firebase/config';
import { withAccountWrite } from './accountDeletionGuard';

const TIMEOUT_MS = 10000;

/** What one finished game contributes, plus a snapshot of the player's standing after it. */
export interface GameSummary {
  category: string;
  level: number;
  score: number;
  stars: number;
  correct: number;
  questions: number;
  coinsEarned: number;
  /** Snapshot after the game. */
  coinsBalance: number;
  highestScoreAllTime: number;
  rankAllTime: number;
  rankWeek: number;
  leaderboardScoreAll: number;
  leaderboardScoreWeek: number;
}

/** Local calendar day, YYYY-MM-DD. */
export function dayKey(now = new Date()): string {
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${m}-${d}`;
}

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

/**
 * Adds a game to today's document at users/{uid}/dailyStats/{YYYY-MM-DD}.
 * Counters accumulate through the day; the "standing" fields hold the latest values.
 */
export async function recordDailyGame(uid: string, g: GameSummary, date: string = dayKey()): Promise<void> {
  await withAccountWrite(uid, async () => {
    const ref = doc(db, 'users', uid, 'dailyStats', date);
    await new Promise<void>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('Network timeout')), TIMEOUT_MS);
    runTransaction(db, async (tx) => {
      const prev = (await tx.get(ref)).data() ?? {};
      const now = Date.now();
      tx.set(ref, {
        date,
        gamesPlayed: num(prev.gamesPlayed) + 1,
        gamesPassed: num(prev.gamesPassed) + (g.stars > 0 ? 1 : 0),
        correctAnswers: num(prev.correctAnswers) + g.correct,
        questionsAnswered: num(prev.questionsAnswered) + g.questions,
        starsEarned: num(prev.starsEarned) + g.stars,
        coinsEarned: num(prev.coinsEarned) + g.coinsEarned,
        scoreToday: num(prev.scoreToday) + g.score,
        highestScoreToday: Math.max(num(prev.highestScoreToday), g.score),
        coinsBalance: g.coinsBalance,
        highestScoreAllTime: g.highestScoreAllTime,
        rankAllTime: g.rankAllTime,
        rankWeek: g.rankWeek,
        leaderboardScoreAll: g.leaderboardScoreAll,
        leaderboardScoreWeek: g.leaderboardScoreWeek,
        lastCategory: g.category,
        lastLevel: g.level,
        lastScore: g.score,
        firstPlayedAt: num(prev.firstPlayedAt) || now,
        updatedAt: now,
      });
    }).then(() => { clearTimeout(t); resolve(); }, (e) => { clearTimeout(t); reject(e); });
    });
  });
}

/** Refreshes only the coin balance of a day's document (e.g. after a bonus ad). No-op if it does not exist. */
export async function updateDailyCoins(uid: string, date: string, coinsBalance: number): Promise<void> {
  await withAccountWrite(uid, () => updateDoc(doc(db, 'users', uid, 'dailyStats', date), { coinsBalance, updatedAt: Date.now() }));
}
