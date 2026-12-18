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
  deleteUser,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  EmailAuthProvider,
  reauthenticateWithCredential,
  signInWithCredential,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth } from '@/firebase/config';
import { getGoogleIdToken, googleSignOut } from './googleSignIn';
import { track } from '@/services/telemetry';
import { loadRememberChoice, saveRememberChoice } from './rememberMe';
import { normalizeEmail } from './validation';
import { clearLocalAccountData, deleteAccountData } from '@/services/accountDeletionService';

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
  /** `remember` false = sign the user out the next time the app is opened. */
  logIn: (email: string, password: string, remember?: boolean) => Promise<void>;
  /** Resolves false if the user dismissed the Google account picker. */
  logInWithGoogle: (remember?: boolean) => Promise<boolean>;
  logOut: () => Promise<void>;
  deleteAccount: (password?: string) => Promise<void>;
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

  useEffect(() => {
    let first = true;
    return onAuthStateChanged(auth, (u) => {
      const restored = first;
      first = false;
      // The first event after launch is the restored session. If the user chose not to be remembered, end it.
      if (restored && u) {
        void loadRememberChoice().then(async (choice) => {
          if (!choice.remember) {
            await fbSignOut(auth).catch(() => undefined);
            await googleSignOut().catch(() => undefined);
            setUser(null);
            setStatus('signedOut');
          } else {
            setUser(u);
            setStatus(statusOf(u));
          }
        });
        return;
      }
      setUser(u);
      setStatus(statusOf(u));
    });
  }, []);

  const signUp = useCallback(async (name: string, email: string, password: string) => {
    const cred = await createUserWithEmailAndPassword(auth, normalizeEmail(email), password);
    await updateProfile(cred.user, { displayName: name.trim() }).catch(() => undefined);
    // If this fails (offline), the user can resend from the verification screen.
    await sendEmailVerification(cred.user).catch(() => undefined);
    // Account is created and signed in but unverified -> status flips to 'unverified'.
    void saveRememberChoice(true, email);
    setUser(cred.user);
    setStatus('unverified');
    track('sign_up', { method: 'password' });
  }, []);

  const logIn = useCallback(async (email: string, password: string, remember = true) => {
    const cred = await signInWithEmailAndPassword(auth, normalizeEmail(email), password);
    await saveRememberChoice(remember, normalizeEmail(email));
    setUser(cred.user);
    setStatus(statusOf(cred.user));
    track('login', { method: 'password' });
  }, []);

  const logInWithGoogle = useCallback(async (remember = true) => {
    const idToken = await getGoogleIdToken();
    if (!idToken) return false;
    const cred = await signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
    await saveRememberChoice(remember, '');
    // Google accounts come with a verified email, so this goes straight to 'verified'.
    setUser(cred.user);
    setStatus(statusOf(cred.user));
    track('login', { method: 'google' });
    return true;
  }, []);

  const logOut = useCallback(async () => {
    await fbSignOut(auth);
    await googleSignOut();
  }, []);

  const deleteAccount = useCallback(async (password?: string) => {
    const current = auth.currentUser;
    if (!current) throw new Error('You are not signed in.');
    const providers = current.providerData.map((provider) => provider.providerId);
    if (providers.includes('password')) {
      if (!current.email || !password) throw new Error('Enter your password to confirm deletion.');
      await reauthenticateWithCredential(current, EmailAuthProvider.credential(current.email, password));
    } else if (providers.includes('google.com')) {
      const idToken = await getGoogleIdToken();
      if (!idToken) throw new Error('Google sign-in was cancelled.');
      await reauthenticateWithCredential(current, GoogleAuthProvider.credential(idToken));
    }
    await deleteAccountData(current.uid);
    await deleteUser(current);
    setUser(null);
    setStatus('signedOut');
    await clearLocalAccountData(current.uid).catch(() => undefined);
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
    () => ({ status, user, signUp, logIn, logInWithGoogle, logOut, deleteAccount, resendVerification, refreshVerification, sendPasswordReset }),
    [status, user, signUp, logIn, logInWithGoogle, logOut, deleteAccount, resendVerification, refreshVerification, sendPasswordReset],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
