import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { useAds } from '@/ads/AdsProvider';
import { useAuth } from '@/auth/AuthContext';
import { Logo } from '@/components/Logo';
import { useTheme } from '@/theme';

const MIN_SPLASH_MS = 1800;
const MAX_WAIT_MS = 5000;

/** Splash: waits for the saved session + consent/ads init, shows the App Open ad once (cold start), then routes by auth state. */
export default function Splash() {
  const router = useRouter();
  const theme = useTheme();
  const { status } = useAuth();
  const { adsReady, adsSettled, appOpenStatus, showAppOpenIfAvailable } = useAds();
  const [minElapsed, setMinElapsed] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const adRequested = useRef(false);
  const left = useRef(false);

  useEffect(() => {
    const a = setTimeout(() => setMinElapsed(true), MIN_SPLASH_MS);
    const b = setTimeout(() => setTimedOut(true), MAX_WAIT_MS);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);

  useEffect(() => {
    if (left.current || status === 'loading' || !minElapsed) return;
    const go = () => {
      left.current = true;
      router.replace(status === 'verified' ? '/home' : status === 'unverified' ? '/verify-email' : '/login');
    };

    if (timedOut || (adsSettled && !adsReady)) return go();       // no ads possible/available: never block
    if (!adsSettled) return;                                       // still gathering consent / initialising
    if (appOpenStatus === 'loaded' && !adRequested.current) {
      adRequested.current = true;
      showAppOpenIfAvailable();
      return;
    }
    if (adRequested.current) {
      if (appOpenStatus === 'closed' || appOpenStatus === 'error') go();
      return;
    }
    if (appOpenStatus === 'no-fill' || appOpenStatus === 'error' || appOpenStatus === 'closed') go();
    // 'idle' / 'loading' -> keep waiting until MAX_WAIT_MS
  }, [status, minElapsed, timedOut, adsSettled, adsReady, appOpenStatus, showAppOpenIfAvailable, router]);

  return (
    <View style={[styles.wrap, { backgroundColor: theme.primary }]}>
      <Animated.View entering={ZoomIn.springify()}>
        <Logo size={170} />
      </Animated.View>
      <Animated.View entering={FadeInDown.delay(250)}>
        <Text style={[styles.title, { color: theme.primaryText }]}>QuizBazaar</Text>
        <Text style={[styles.sub, { color: theme.primaryText }]}>Trivia for everyone</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 40, fontWeight: '900', textAlign: 'center' },
  sub: { fontSize: 16, textAlign: 'center', opacity: 0.9 },
});
