import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { isInterstitialLevel } from '@/ads/adFrequency';
import { BannerSlot } from '@/ads/BannerSlot';
import { RewardedInterstitialPrompt } from '@/ads/RewardedInterstitialPrompt';
import { useInterstitialGate } from '@/ads/useInterstitialGate';
import { useRewardedAction } from '@/ads/useRewardedAction';
import { Button, Card, CoinBadge, Screen, Stars } from '@/components/ui';
import { useCatalog } from '@/game/CatalogContext';
import { useGame } from '@/game/GameContext';
import { spacing, useTheme } from '@/theme';

export default function Results() {
  const p = useLocalSearchParams<{
    category: string; level: string; correct: string; total: string; coins: string; stars: string; score: string;
  }>();
  const router = useRouter();
  const theme = useTheme();
  const { state, addCoins } = useGame();
  const { getCategory, status } = useCatalog();
  const rewarded = useRewardedAction();
  const continueAfterInterstitial = useInterstitialGate();
  const [doubled, setDoubled] = useState(false);

  const onBonus = useCallback((c: number) => addCoins(c), [addCoins]);

  const cat = getCategory(p.category ?? '');
  const level = Number(p.level);
  const stars = Number(p.stars);
  const coins = Number(p.coins);
  if (status === 'loading') return <Screen><View /></Screen>;
  if (!cat || !Number.isInteger(level)) return <Redirect href="/home" />;

  const passed = stars > 0;
  const hasNext = passed && level < cat.totalLevels;
  const goQuiz = (lvl: number) =>
    router.replace({ pathname: '/quiz', params: { category: cat.id, level: String(lvl) } });

  const onNext = () => continueAfterInterstitial(state.levelsCompleted, () => goQuiz(level + 1));

  return (
    <Screen bottom={<BannerSlot />}>
      <View style={styles.center}>
        <Animated.Text entering={ZoomIn.springify()} style={styles.trophy}>{passed ? '🏆' : '😕'}</Animated.Text>
        <Text style={[styles.title, { color: theme.text }]}>{passed ? 'Level complete!' : 'Try again'}</Text>
        <Stars count={stars} size={40} />

        <Card style={styles.card}>
          <Row label="Correct" value={`${p.correct}/${p.total}`} />
          <Row label="Score" value={String(p.score)} />
          <Row label="Coins earned" value={`🪙 ${doubled ? coins * 2 : coins}`} />
        </Card>
        <CoinBadge coins={state.coins} />

        {coins > 0 && !doubled ? (
          <Button
            label="🎬 Watch ad to double coins"
            variant="secondary"
            hint={rewarded.ready ? undefined : 'Ad not ready'}
            disabled={!rewarded.ready}
            style={styles.full}
            onPress={() => rewarded.watch(() => { addCoins(coins); setDoubled(true); })}
          />
        ) : null}
      </View>

      <View style={styles.actions}>
        {hasNext ? <Button label="Next Level ▶" onPress={onNext} /> : null}
        <Button label="Retry" variant={hasNext ? 'secondary' : 'primary'} onPress={() => goQuiz(level)} />
        <Button label="Home" variant="ghost" onPress={() => router.replace('/home')} />
      </View>

      <RewardedInterstitialPrompt
        enabled={passed && !isInterstitialLevel(state.levelsCompleted)}
        onReward={onBonus}
      />
    </Screen>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  const theme = useTheme();
  return (
    <View style={styles.row}>
      <Text style={{ color: theme.textMuted, fontWeight: '700' }}>{label}</Text>
      <Text style={{ color: theme.text, fontWeight: '900', fontSize: 16 }}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  trophy: { fontSize: 72 },
  title: { fontSize: 28, fontWeight: '900' },
  card: { width: '100%', marginTop: spacing.sm, gap: spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  full: { width: '100%' },
  actions: { gap: spacing.sm, paddingBottom: spacing.sm },
});
