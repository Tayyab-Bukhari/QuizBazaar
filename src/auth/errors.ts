import { FirebaseError } from 'firebase/app';
/** Turns Firebase Auth errors into messages that are safe and useful to show users. */
export function authErrorMessage(e: unknown): string {
  if (!(e instanceof FirebaseError)) {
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
