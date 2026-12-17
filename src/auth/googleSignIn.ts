import { Platform } from 'react-native';
import { GoogleSignin, isSuccessResponse } from '@react-native-google-signin/google-signin';

// Web client ID from Firebase Console -> Authentication -> Sign-in method -> Google -> Web SDK configuration.
// (EXPO_PUBLIC_* must be referenced statically so Metro inlines it.)
const WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;

// iOS client ID (from GoogleService-Info.plist -> CLIENT_ID). Needed on iOS unless the plist is bundled.
const IOS_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;

// On iOS, configure() throws if neither the plist nor iosClientId is available.
export const googleSignInConfigured =
  Boolean(WEB_CLIENT_ID) && (Platform.OS !== 'ios' || Boolean(IOS_CLIENT_ID));

if (googleSignInConfigured) {
  GoogleSignin.configure({ webClientId: WEB_CLIENT_ID, iosClientId: IOS_CLIENT_ID });
}

export class GoogleNotConfiguredError extends Error {
  constructor() {
    super('Google sign-in is not configured');
    this.name = 'GoogleNotConfiguredError';
  }
}

/** Opens the Google account picker. Returns the Google ID token, or null if the user cancelled. */
export async function getGoogleIdToken(): Promise<string | null> {
  if (!googleSignInConfigured) throw new GoogleNotConfiguredError();
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const response = await GoogleSignin.signIn();
  if (!isSuccessResponse(response)) return null; // cancelled
  return response.data.idToken;
}

/** Clears the cached Google account so the picker shows again next time. Never throws. */
export async function googleSignOut(): Promise<void> {
  try {
    await GoogleSignin.signOut();
  } catch {
    // not signed in with Google - ignore
  }
}
