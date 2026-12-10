import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AdsProvider } from '@/ads/AdsProvider';
import { AuthProvider, useAuth } from '@/auth/AuthContext';
import { ProfileProvider } from '@/auth/ProfileContext';
import { CatalogProvider } from '@/game/CatalogContext';
import { GameProvider } from '@/game/GameContext';
import { NotificationProvider } from '@/game/NotificationContext';
import { ThemeProvider, useThemeChoice } from '@/theme';

/**
 * Keeps the user on the right side of the login wall:
 *  - signed out  -> login / signup / forgot-password
 *  - unverified  -> verify-email only
 *  - verified    -> the game (auth screens redirect to Home)
 * The splash screen (index) does the first navigation itself.
 */
function AuthGate() {
  const { status } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (status === 'loading') return;
    const seg: string[] = segments;
    const first = seg[0] ?? '';
    const second = seg[1] ?? '';
    const onSplash = first === '';
    const inAuth = first === '(auth)';
    if (onSplash) return;

    if (status === 'signedOut') {
      if (!inAuth || second === 'verify-email') router.replace('/login');
    } else if (status === 'unverified') {
      if (!(inAuth && second === 'verify-email')) router.replace('/verify-email');
    } else if (inAuth) {
      router.replace('/home');
    }
  }, [status, segments, router]);

  return null;
}

function ThemedStatusBar() {
  const { dark } = useThemeChoice();
  return <StatusBar style={dark ? 'light' : 'dark'} />;
}

export default function RootLayout() {
  return (
    <ThemeProvider>
    <SafeAreaProvider>
      <AuthProvider>
        <ProfileProvider>
        <NotificationProvider>
        <GameProvider>
          <CatalogProvider>
            <AdsProvider>
              <ThemedStatusBar />
              <AuthGate />
              <Stack screenOptions={{ headerShown: false, animation: 'fade' }} />
            </AdsProvider>
          </CatalogProvider>
        </GameProvider>
        </NotificationProvider>
        </ProfileProvider>
      </AuthProvider>
    </SafeAreaProvider>
    </ThemeProvider>
  );
}
