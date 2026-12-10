const blockedUids = new Set<string>();
const pendingWrites = new Map<string, Set<Promise<unknown>>>();

/** Run one account-owned Firebase write so deletion can stop new writes and drain active ones. */
export function withAccountWrite<T>(uid: string, write: () => Promise<T>): Promise<T> {
  if (blockedUids.has(uid)) return Promise.reject(new Error('Account deletion is in progress.'));
  const task = Promise.resolve().then(write);
  const pending = pendingWrites.get(uid) ?? new Set<Promise<unknown>>();
  pending.add(task);
  pendingWrites.set(uid, pending);
  const remove = () => {
    pending.delete(task);
    if (pending.size === 0) pendingWrites.delete(uid);
  };
  task.then(remove, remove);
  return task;
}

/** Prevent new account writes and wait for writes already sent to Firestore to settle. */
export async function beginAccountDeletion(uid: string): Promise<void> {
  blockedUids.add(uid);
  while (pendingWrites.has(uid)) {
    await Promise.allSettled([...pendingWrites.get(uid)!]);
  }
}
