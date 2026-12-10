import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { launchCameraAsync, launchImageLibraryAsync, requestCameraPermissionsAsync, type ImagePickerOptions } from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { db } from '@/firebase/config';
import { withAccountWrite } from './accountDeletionGuard';

/**
 * Profile photos are stored as a small (256x256 JPEG, ~15-30 KB) data URI in Firestore `profiles/{uid}`.
 * This avoids Firebase Storage (which needs the paid Blaze plan) and keeps the picture synced across devices.
 */
const AVATAR_SIZE = 256;
const MAX_DATA_URI_CHARS = 150_000;
const TIMEOUT_MS = 8000;

const cacheKey = (uid: string) => `quizbazaar:profile:v1:${uid}`;
const ref = (uid: string) => doc(db, 'profiles', uid);

function withTimeout<T>(p: Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('Network timeout')), TIMEOUT_MS);
    p.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });
}

export async function loadCachedPhoto(uid: string): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(cacheKey(uid));
  } catch {
    return null;
  }
}

async function cachePhoto(uid: string, photo: string | null) {
  try {
    if (photo) await AsyncStorage.setItem(cacheKey(uid), photo);
    else await AsyncStorage.removeItem(cacheKey(uid));
  } catch {
    // best effort
  }
}

/** Latest photo from Firestore (and refreshes the local cache). Throws when unreachable. */
export async function fetchPhoto(uid: string): Promise<string | null> {
  const snap = await withTimeout(getDoc(ref(uid)));
  const photo = snap.exists() && typeof snap.data().photoData === 'string' ? (snap.data().photoData as string) : null;
  await withAccountWrite(uid, () => cachePhoto(uid, photo));
  return photo;
}

/** Saves (or removes with null) the photo. Throws if it could not be saved remotely. */
export async function savePhoto(uid: string, photoData: string | null): Promise<void> {
  await withAccountWrite(uid, async () => {
    await withTimeout(setDoc(ref(uid), { photoData, updatedAt: Date.now() }));
    await cachePhoto(uid, photoData);
  });
}

/** Opens the camera or gallery, lets the user crop to a square and returns a compressed data URI. */
export async function pickAvatar(source: 'camera' | 'gallery'): Promise<string | null> {
  if (source === 'camera') {
    const permission = await requestCameraPermissionsAsync();
    if (!permission.granted) throw new Error('Camera access is needed to take a profile photo.');
  }
  const options: ImagePickerOptions = {
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.8,
  };
  const result = source === 'camera'
    ? await launchCameraAsync(options)
    : await launchImageLibraryAsync(options);
  if (result.canceled || !result.assets[0]) return null;
  const out = await manipulateAsync(
    result.assets[0].uri,
    [{ resize: { width: AVATAR_SIZE, height: AVATAR_SIZE } }],
    { compress: 0.6, format: SaveFormat.JPEG, base64: true },
  );
  if (!out.base64) throw new Error('Could not read the image');
  const dataUri = `data:image/jpeg;base64,${out.base64}`;
  if (dataUri.length > MAX_DATA_URI_CHARS) throw new Error('That image is too large. Try a different one.');
  return dataUri;
}
