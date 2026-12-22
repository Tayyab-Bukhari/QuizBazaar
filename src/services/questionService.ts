import AsyncStorage from '@react-native-async-storage/async-storage';
import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { questionsForLevel } from '@/game/constants';
import type { Category, Difficulty, Question } from '@/game/types';
import { db } from '@/firebase/config';

const PREFIX = 'qb:cache:';
const VERSION_KEY = 'qb:questionsVersion';
const CATEGORIES_KEY = `${PREFIX}categories`;
const levelKey = (categoryId: string, level: number) => `${PREFIX}level:${categoryId}:${level}`;
const NETWORK_TIMEOUT_MS = 8000;
// Kept outside PREFIX so it survives question-cache resets.
const seenKey = (categoryId: string, level: number) => `qb:seen:${categoryId}:${level}`;

/** Thrown when data is not cached and could not be fetched (usually: no internet). */
export class QuestionLoadError extends Error {
  constructor(message: string, readonly cause?: unknown) {
    super(message);
    this.name = 'QuestionLoadError';
  }
}

function withTimeout<T>(p: Promise<T>, ms = NETWORK_TIMEOUT_MS): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('Network timeout')), ms);
    p.then(
      (v) => { clearTimeout(t); resolve(v); },
      (e) => { clearTimeout(t); reject(e); },
    );
  });
}

async function readCache<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

async function writeCache(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // cache is best-effort
  }
}

async function clearQuestionCache(): Promise<void> {
  try {
    const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(PREFIX));
    if (keys.length) await AsyncStorage.multiRemove(keys);
  } catch {
    // ignore
  }
}

/**
 * Call once on app start. Reads meta/config and drops the cache if questionsVersion changed.
 * Never throws: when offline we simply keep using whatever is cached.
 */
export async function syncQuestionVersion(): Promise<void> {
  try {
    const snap = await withTimeout(getDoc(doc(db, 'meta', 'config')));
    const remote = snap.data()?.questionsVersion;
    if (typeof remote !== 'number') return;
    const local = await AsyncStorage.getItem(VERSION_KEY);
    if (local !== String(remote)) {
      await clearQuestionCache();
      await AsyncStorage.setItem(VERSION_KEY, String(remote));
    }
  } catch {
    // offline or Firestore unreachable - use cache
  }
}

const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard'];

/** Returns a valid Question or null when the document is malformed. */
function parseQuestion(id: string, d: Record<string, unknown>): Question | null {
  const { question, options, correctIndex, explanation, difficulty } = d;
  if (typeof question !== 'string' || question.trim() === '') return null;
  if (!Array.isArray(options) || options.length !== 4) return null;
  if (!options.every((o) => typeof o === 'string' && o.trim() !== '')) return null;
  if (!Number.isInteger(correctIndex) || (correctIndex as number) < 0 || (correctIndex as number) > 3) return null;
  return {
    id,
    text: question,
    options: options as string[],
    correctIndex: correctIndex as number,
    explanation: typeof explanation === 'string' ? explanation : undefined,
    difficulty: DIFFICULTIES.includes(difficulty as Difficulty) ? (difficulty as Difficulty) : undefined,
  };
}

function shuffle<T>(items: readonly T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Shuffles the options of a question, keeping correctIndex pointing at the right answer. */
function shuffleOptions(q: Question): Question {
  const order = shuffle(q.options.map((_, i) => i));
  return {
    ...q,
    options: order.map((i) => q.options[i]),
    correctIndex: order.indexOf(q.correctIndex),
  };
}

export async function getCategories(): Promise<Category[]> {
  // Categories are tiny, so always try the network first (a stale cache would hide newly added categories)
  // and fall back to the cached copy when offline.
  const cached = await readCache<Category[]>(CATEGORIES_KEY);

  try {
    const snap = await withTimeout(getDocs(query(collection(db, 'categories'), where('active', '==', true))));
    const categories: Category[] = [];
    snap.forEach((d) => {
      const c = d.data();
      if (typeof c.name !== 'string') return;
      categories.push({
        id: d.id,
        name: c.name,
        icon: typeof c.icon === 'string' ? c.icon : '❓',
        color: typeof c.color === 'string' ? c.color : '#F2762E',
        order: typeof c.order === 'number' ? c.order : 999,
        totalLevels: typeof c.totalLevels === 'number' && c.totalLevels > 0 ? c.totalLevels : 1,
      });
    });
    categories.sort((a, b) => a.order - b.order);
    if (categories.length === 0) throw new Error('No categories found');
    await writeCache(CATEGORIES_KEY, categories);
    return categories;
  } catch (e) {
    if (cached && cached.length > 0) return cached;
    throw new QuestionLoadError('Could not load categories', e);
  }
}

export async function getQuestions(categoryId: string, level: number): Promise<Question[]> {
  const key = levelKey(categoryId, level);
  let valid = await readCache<Question[]>(key);

  if (!valid || valid.length === 0) {
    try {
      const snap = await withTimeout(
        getDocs(
          query(
            collection(db, 'questions'),
            where('categoryId', '==', categoryId),
            where('level', '==', level),
            where('active', '==', true),
          ),
        ),
      );
      valid = [];
      snap.forEach((d) => {
        const q = parseQuestion(d.id, d.data());
        if (q) valid!.push(q);
      });
    } catch (e) {
      throw new QuestionLoadError('Could not load questions', e);
    }
    if (valid.length === 0) throw new QuestionLoadError('No questions available for this level');
    await writeCache(key, valid);
  }

  const picked = await pickFresh(categoryId, level, valid);
  return picked.map(shuffleOptions);
}

/**
 * Picks questions the player has not seen on this level yet. Once fewer than
 * the level's question count of unseen questions remain, the gap is filled with the
 * least recently served ones, so repeats are as old as possible.
 * Needs more questions per level than questionsForLevel(level) to avoid repeats.
 */
async function pickFresh(categoryId: string, level: number, pool: Question[]): Promise<Question[]> {
  const key = seenKey(categoryId, level);
  const seen = (await readCache<Record<string, number>>(key)) ?? {};
  const unseen = shuffle(pool.filter((q) => seen[q.id] === undefined));
  const old = pool.filter((q) => seen[q.id] !== undefined).sort((a, b) => seen[a.id] - seen[b.id]);
  const picked = [...unseen, ...old].slice(0, questionsForLevel(level));

  // Forget ids that are no longer in the pool, then record what we just served.
  const ids = new Set(pool.map((q) => q.id));
  const next: Record<string, number> = {};
  for (const id of Object.keys(seen)) if (ids.has(id)) next[id] = seen[id];
  const stamp = Date.now();
  for (const q of picked) next[q.id] = stamp;
  await writeCache(key, next);
  return shuffle(picked);
}
