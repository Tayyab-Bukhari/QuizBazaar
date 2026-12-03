import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { BannerSlot } from '@/ads/BannerSlot';
import { Button, Card, CoinBadge, Screen } from '@/components/ui';
import { DAILY_REWARD } from '@/game/constants';
import { useGame } from '@/game/GameContext';
import { formatCountdown } from '@/game/logic';
import { spacing, useTheme } from '@/theme';

export default function Home() {
  const router = useRouter();
  const theme = useTheme();
  const { state, dailyAvailableInMs, claimDaily } = useGame();
  const [, tick] = useState(0);

  // refresh the "come back in" label every minute
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 60000);
    return () => clearInterval(id);
  }, []);

  const wait = dailyAvailableInMs();

  return (
    <Screen bottom={<BannerSlot />}>
      <View style={styles.top}>
        <CoinBadge coins={state.coins} />
        <Button label="⚙️" variant="ghost" onPress={() => router.push('/settings')} style={styles.iconBtn} />
      </View>

      <Animated.View entering={FadeInUp} style={styles.center}>
        <Text style={styles.logo}>🛍️</Text>
        <Text style={[styles.title, { color: theme.text }]}>QuizBazaar</Text>
        <Text style={{ color: theme.textMuted, marginBottom: spacing.xl }}>Answer fast. Earn coins. Climb up.</Text>

        <Button label="▶  Play" onPress={() => router.push('/categories')} style={styles.full} />
        <Button label="🏆  Leaderboard" variant="secondary" onPress={() => router.push('/leaderboard')} style={[styles.full, styles.gap]} />
      </Animated.View>

      <Card style={styles.daily}>
        <Text style={{ color: theme.text, fontWeight: '800', fontSize: 16 }}>🎁 Daily reward</Text>
        <Text style={{ color: theme.textMuted, marginVertical: 4 }}>
          {wait === 0 ? `Claim ${DAILY_REWARD} free coins!` : `Next reward in ${formatCountdown(wait)}`}
        </Text>
        <Button
          label={wait === 0 ? `Claim ${DAILY_REWARD} 🪙` : 'Come back later'}
          disabled={wait > 0}
          onPress={() => { if (claimDaily()) Alert.alert('Reward claimed', `+${DAILY_REWARD} coins`); }}
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  iconBtn: { minHeight: 44, paddingHorizontal: 14 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  logo: { fontSize: 72 },
  title: { fontSize: 38, fontWeight: '900' },
  full: { width: '100%' },
  gap: { marginTop: spacing.sm },
  daily: { marginBottom: spacing.md, gap: 4 },
});
