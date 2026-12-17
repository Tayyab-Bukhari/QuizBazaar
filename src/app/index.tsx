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

/** Splash waits briefly for session restoration and consent, then routes without launch ads. */
export default function Splash() {
  const router = useRouter();
  const theme = useTheme();
  const { status } = useAuth();
  const { adsSettled } = useAds();
  const [minElapsed, setMinElapsed] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const left = useRef(false);

  useEffect(() => {
    const a = setTimeout(() => setMinElapsed(true), MIN_SPLASH_MS);
    const b = setTimeout(() => setTimedOut(true), MAX_WAIT_MS);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);

  useEffect(() => {
    if (left.current || status === 'loading' || !minElapsed || (!adsSettled && !timedOut)) return;
    left.current = true;
    router.replace(status === 'verified' ? '/home' : status === 'unverified' ? '/verify-email' : '/login');
  }, [status, minElapsed, timedOut, adsSettled, router]);

  return (
    <View style={[styles.wrap, { backgroundColor: theme.primary }]}>
      <Animated.View entering={ZoomIn.springify()}>
        <Logo size={150} style={{ borderWidth: 4, borderColor: '#FFFFFF' }} />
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
