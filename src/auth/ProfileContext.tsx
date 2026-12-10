import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { updateProfile } from 'firebase/auth';
import { auth } from '@/firebase/config';
import { fetchPhoto, loadCachedPhoto, pickAvatar, savePhoto } from '@/services/profileService';
import { useAuth } from './AuthContext';
import { validateName } from './validation';

interface ProfileValue {
  /** Custom name > name from the Google/Auth account > "Player". */
  name: string;
  /** Custom photo (data URI) > Google account photo > null (show initial). */
  photo: string | null;
  hasCustomPhoto: boolean;
  /** Throws a user-facing Error on invalid input or failure. */
  updateName: (name: string) => Promise<void>;
  /** Opens the camera or gallery. Resolves false if the user cancelled. */
  changePhoto: (source: 'camera' | 'gallery') => Promise<boolean>;
  removePhoto: () => Promise<void>;
}

const ProfileContext = createContext<ProfileValue | null>(null);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const { user, status } = useAuth();
  const uid = status === 'verified' && user ? user.uid : null;
  // Values are tagged with the uid they belong to, so switching accounts never shows stale data.
  const [nameEdit, setNameEdit] = useState<{ uid: string; name: string } | null>(null);
  const [photoState, setPhotoState] = useState<{ uid: string; photo: string | null } | null>(null);

  // Name comes from the account: typed at sign-up, or from Google for Google users; edits override it.
  const name = (nameEdit && nameEdit.uid === uid ? nameEdit.name : user?.displayName?.trim()) ?? '';
  const customPhoto = photoState && photoState.uid === uid ? photoState.photo : null;
  const setCustomPhoto = useCallback(
    (photo: string | null) => { if (uid) setPhotoState({ uid, photo }); },
    [uid],
  );

  useEffect(() => {
    if (!uid) return;
    let alive = true;
    (async () => {
      const cached = await loadCachedPhoto(uid);
      if (alive && cached) setPhotoState({ uid, photo: cached });
      try {
        const remote = await fetchPhoto(uid);
        if (alive) setPhotoState({ uid, photo: remote });
      } catch {
        // offline: keep cached
      }
    })();
    return () => { alive = false; };
  }, [uid]);

  const updateName = useCallback(async (next: string) => {
    const err = validateName(next);
    if (err) throw new Error(err);
    const u = auth.currentUser;
    if (!u) throw new Error('Please log in again.');
    try {
      await updateProfile(u, { displayName: next.trim() });
    } catch {
      throw new Error('Could not update your name. Check your connection and try again.');
    }
    setNameEdit({ uid: u.uid, name: next.trim() });
  }, []);

  const changePhoto = useCallback(async (source: 'camera' | 'gallery') => {
    if (!uid) return false;
    let uri: string | null;
    try {
      uri = await pickAvatar(source);
    } catch (e) {
      throw e instanceof Error ? e : new Error('Could not load that image.');
    }
    if (!uri) return false;
    try {
      await savePhoto(uid, uri);
    } catch {
      throw new Error('Could not save your photo. Check your connection and try again.');
    }
    setCustomPhoto(uri);
    return true;
  }, [uid, setCustomPhoto]);

  const removePhoto = useCallback(async () => {
    if (!uid) return;
    try {
      await savePhoto(uid, null);
    } catch {
      throw new Error('Could not remove your photo. Check your connection and try again.');
    }
    setCustomPhoto(null);
  }, [uid, setCustomPhoto]);

  const value = useMemo<ProfileValue>(
    () => ({
      name: name || 'Player',
      photo: customPhoto ?? user?.photoURL ?? null,
      hasCustomPhoto: customPhoto !== null,
      updateName,
      changePhoto,
      removePhoto,
    }),
    [name, customPhoto, user?.photoURL, updateName, changePhoto, removePhoto],
  );
  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile(): ProfileValue {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error('useProfile must be used inside <ProfileProvider>');
  return ctx;
}
