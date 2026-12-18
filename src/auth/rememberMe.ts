import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * "Remember me" on the login screen.
 *  - checked (default): the session is kept between app launches and the email is pre-filled after logging out.
 *  - unchecked: this launch works normally, but the next time the app is opened the user is signed out.
 * Only the email address is stored, never the password.
 */
const KEY = 'qb:rememberMe:v1';

export interface RememberChoice {
  remember: boolean;
  email: string;
}

const DEFAULT: RememberChoice = { remember: true, email: '' };

export async function loadRememberChoice(): Promise<RememberChoice> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return DEFAULT;
    const v = JSON.parse(raw) as Partial<RememberChoice>;
    return { remember: v.remember !== false, email: typeof v.email === 'string' ? v.email : '' };
  } catch {
    return DEFAULT;
  }
}

/** Saves the choice. The email is kept only when "remember me" is on. */
export async function saveRememberChoice(remember: boolean, email: string): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify({ remember, email: remember ? email.trim() : '' }));
  } catch {
    // best effort
  }
}
