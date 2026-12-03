import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth } from '@/firebase/config';
import { getGoogleIdToken, googleSignOut } from './googleSignIn';
import { normalizeEmail } from './validation';

/**
 * loading     - restoring the saved session
 * signedOut   - no user
 * unverified  - signed in but the email is not verified yet (cannot use the app)
 * verified    - signed in and verified
 */
export type AuthStatus = 'loading' | 'signedOut' | 'unverified' | 'verified';

interface AuthContextValue {
  status: AuthStatus;
  user: User | null;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  logIn: (email: string, password: string) => Promise<void>;
  /** Resolves false if the user dismissed the Google account picker. */
  logInWithGoogle: () => Promise<boolean>;
  logOut: () => Promise<void>;
  resendVerification: () => Promise<void>;
  /** Re-reads the user from Firebase; returns true once the email is verified. */
  refreshVerification: () => Promise<boolean>;
  sendPasswordReset: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const statusOf = (user: User | null): AuthStatus =>
  !user ? 'signedOut' : user.emailVerified ? 'verified' : 'unverified';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');

  useEffect(
    () =>
      onAuthStateChanged(auth, (u) => {
        setUser(u);
        setStatus(statusOf(u));
      }),
    [],
  );

  const signUp = useCallback(async (name: string, email: string, password: string) => {
    const cred = await createUserWithEmailAndPassword(auth, normalizeEmail(email), password);
    await updateProfile(cred.user, { displayName: name.trim() }).catch(() => undefined);
    // If this fails (offline), the user can resend from the verification screen.
    await sendEmailVerification(cred.user).catch(() => undefined);
    // Account is created and signed in but unverified -> status flips to 'unverified'.
    setUser(cred.user);
    setStatus('unverified');
  }, []);

  const logIn = useCallback(async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, normalizeEmail(email), password);
    setUser(cred.user);
    setStatus(statusOf(cred.user));
  }, []);

  const logInWithGoogle = useCallback(async () => {
    const idToken = await getGoogleIdToken();
    if (!idToken) return false;
    const cred = await signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
    // Google accounts come with a verified email, so this goes straight to 'verified'.
    setUser(cred.user);
    setStatus(statusOf(cred.user));
    return true;
  }, []);

  const logOut = useCallback(async () => {
    await fbSignOut(auth);
    await googleSignOut();
  }, []);

  const resendVerification = useCallback(async () => {
    const u = auth.currentUser;
    if (!u) throw new Error('Not signed in');
    await sendEmailVerification(u);
  }, []);

  const refreshVerification = useCallback(async () => {
    const u = auth.currentUser;
    if (!u) return false;
    await u.reload();
    const fresh = auth.currentUser;
    if (fresh?.emailVerified) {
      await fresh.getIdToken(true); // so Firestore rules see email_verified = true
      setUser(fresh);
      setStatus('verified');
      return true;
    }
    return false;
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, normalizeEmail(email));
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ status, user, signUp, logIn, logInWithGoogle, logOut, resendVerification, refreshVerification, sendPasswordReset }),
    [status, user, signUp, logIn, logInWithGoogle, logOut, resendVerification, refreshVerification, sendPasswordReset],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
