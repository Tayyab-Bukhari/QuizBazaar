import { FirebaseError } from 'firebase/app';
import { GoogleNotConfiguredError } from './googleSignIn';

/** Turns Firebase Auth errors into messages that are safe and useful to show users. */
export function authErrorMessage(e: unknown): string {
  if (e instanceof GoogleNotConfiguredError) {
    return 'Google sign-in is not set up yet. Add EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID and rebuild the app.';
  }
  if (!(e instanceof FirebaseError)) {
    // Native Google Sign-In errors carry a string `code` (e.g. DEVELOPER_ERROR = misconfigured SHA-1 / client ID).
    const code = (e as { code?: unknown } | null)?.code;
    if (code === 'DEVELOPER_ERROR' || code === '10') return 'Google sign-in is misconfigured (check SHA-1 and client ID).';
    if (code === 'PLAY_SERVICES_NOT_AVAILABLE') return 'Google Play services are required for Google sign-in.';
    if (code === 'NETWORK_ERROR' || code === '7') return 'No internet connection. Check your network and try again.';
    return 'Something went wrong. Please try again.';
  }
  switch (e.code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try logging in instead.';
    case 'auth/invalid-email':
      return 'That email address is not valid.';
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 8 characters with letters and numbers.';
    // Firebase merges "wrong password" and "no such user" into invalid-credential (email enumeration protection).
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
    case 'auth/invalid-login-credentials':
      return 'Incorrect email or password.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Contact support.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.';
    case 'auth/network-request-failed':
      return 'No internet connection. Check your network and try again.';
    case 'auth/account-exists-with-different-credential':
      return 'This email is already registered with a password. Log in with your email and password instead.';
    case 'auth/operation-not-allowed':
      return 'Email/password sign-in is not enabled for this app yet.';
    case 'auth/requires-recent-login':
      return 'Please log in again to continue.';
    default:
      return 'Something went wrong. Please try again.';
  }
}
