import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/firebase/config';
import { normalizeState } from '@/game/storage';
import type { PersistedState } from '@/game/types';
import { withAccountWrite } from './accountDeletionGuard';

const TIMEOUT_MS = 8000;

function withTimeout<T>(p: Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('Network timeout')), TIMEOUT_MS);
    p.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });
}

const ref = (uid: string) => doc(db, 'users', uid);

/** Returns the saved progress, or null when the user has none yet. Throws when unreachable. */
export async function fetchProgress(uid: string): Promise<PersistedState | null> {
  const snap = await withTimeout(getDoc(ref(uid)));
  return snap.exists() ? normalizeState(snap.data() as Partial<PersistedState>) : null;
}

export async function pushProgress(uid: string, state: PersistedState): Promise<void> {
  // JSON round trip drops `undefined` (Firestore rejects it) and turns array holes into null.
  const clean = JSON.parse(JSON.stringify(state)) as PersistedState;
  await withAccountWrite(uid, () => withTimeout(setDoc(ref(uid), clean)));
}
