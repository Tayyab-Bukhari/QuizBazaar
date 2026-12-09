import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  collection,
  doc,
  getDocs,
  query,
  where,
  writeBatch,
  type DocumentReference,
} from 'firebase/firestore';
import { db } from '@/firebase/config';
import { beginAccountDeletion } from './accountDeletionGuard';

async function withDeletionStep<T>(description: string, operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    const firebaseError = error as { code?: string; message?: string };
    if (firebaseError.code === 'permission-denied') {
      throw new Error(`Firestore denied permission to ${description}. Publish the current firestore.rules and confirm the account email is verified.`);
    }
    throw new Error(`Could not ${description}: ${firebaseError.message ?? 'Please try again.'}`);
  }
}

async function deleteInChunks(refs: DocumentReference[], description: string) {
  for (let i = 0; i < refs.length; i += 450) {
    const batch = writeBatch(db);
    refs.slice(i, i + 450).forEach((ref) => batch.delete(ref));
    await withDeletionStep(description, () => batch.commit());
  }
}

/** Removes every account-owned Firestore record before Firebase Auth is deleted. */
export async function deleteAccountData(uid: string): Promise<void> {
  await beginAccountDeletion(uid);
  const daily = await withDeletionStep('read your daily gameplay history', () =>
    getDocs(collection(db, 'users', uid, 'dailyStats')),
  );
  await deleteInChunks(daily.docs.map((item) => item.ref), 'delete your daily gameplay history');

  const bucketSnapshots = await withDeletionStep('read your rolling leaderboard records', () => Promise.all([
    getDocs(query(collection(db, 'scoreHours'), where('uid', '==', uid))),
    getDocs(query(collection(db, 'scoreDays'), where('uid', '==', uid))),
  ]));
  const owned = [
    doc(db, 'users', uid),
    doc(db, 'profiles', uid),
    doc(db, 'leaderboard', uid),
    ...bucketSnapshots.flatMap((snapshot) => snapshot.docs.map((item) => item.ref)),
  ];
  await deleteInChunks(owned, 'delete your progress, profile, and leaderboard records');

}

/** Clears this user's on-device caches after the cloud account has been deleted. */
export async function clearLocalAccountData(uid: string): Promise<void> {
  const keys = await AsyncStorage.getAllKeys();
  const accountKeys = new Set([
    `quizbazaar:state:v2:${uid}`,
    `quizbazaar:profile:v1:${uid}`,
    `quizbazaar:notifications:v1:${uid}`,
  ]);
  const personalKeys = keys.filter((key) =>
    accountKeys.has(key) || key.startsWith(`qb:leaderboard-rank:v1:${uid}:`),
  );
  if (personalKeys.length) await AsyncStorage.multiRemove(personalKeys);

  // Pending game uploads are shared locally across accounts; remove this user's entries only.
  const pendingKey = 'qb:pendingGames:v1';
  const pendingRaw = await AsyncStorage.getItem(pendingKey);
  if (pendingRaw) {
    try {
      const pending = JSON.parse(pendingRaw) as { uid?: string }[];
      await AsyncStorage.setItem(pendingKey, JSON.stringify(pending.filter((item) => item.uid !== uid)));
    } catch {
      await AsyncStorage.removeItem(pendingKey);
    }
  }
}
