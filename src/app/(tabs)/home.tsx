import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { useProfile } from '@/auth/ProfileContext';
import { Avatar } from '@/components/Avatar';
import { Button, Card, CoinBadge, Screen } from '@/components/ui';
import { DAILY_REWARD } from '@/game/constants';
import { useGame } from '@/game/GameContext';
import { formatCountdown } from '@/game/logic';
import { spacing, useTheme } from '@/theme';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return 'Good night';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function Home() {
  const router = useRouter();
  const theme = useTheme();
  const { state, dailyAvailableInMs, claimDaily } = useGame();
  const { name, photo } = useProfile();
  const [, tick] = useState(0);

  // refresh the "come back in" label every minute
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 60000);
    return () => clearInterval(id);
  }, []);

  const wait = dailyAvailableInMs();

  return (
    <Screen>
      <View style={styles.top}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open profile"
          onPress={() => router.push('/profile')}
          style={styles.who}
        >
          <Avatar name={name} photo={photo} size={52} />
          <View style={styles.flex}>
            <Text style={{ color: theme.textMuted, fontSize: 13 }}>{greeting()} 👋</Text>
            <Text numberOfLines={1} style={[styles.name, { color: theme.text }]}>{name}</Text>
          </View>
        </Pressable>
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
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
  name: { fontSize: 18, fontWeight: '900' },
  iconBtn: { minHeight: 44, paddingHorizontal: 14 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  logo: { fontSize: 72 },
  title: { fontSize: 38, fontWeight: '900' },
  full: { width: '100%' },
  gap: { marginTop: spacing.sm },
  daily: { marginBottom: spacing.md, gap: 4 },
});
