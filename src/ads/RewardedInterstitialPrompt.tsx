import { useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRewardedInterstitialAd } from 'react-native-google-mobile-ads';
import { Button } from '@/components/ui';
import { REWARDED_INTERSTITIAL_BONUS } from '@/game/constants';
import { radius, spacing, useTheme } from '@/theme';
import { getAdUnitId } from './adUnits';
import { useAds } from './AdsProvider';

interface Props {
  /** Only offer on a passed level and when a normal interstitial isn't due (avoid stacking ads). */
  enabled: boolean;
  onReward: (coins: number) => void;
}

/**
 * Results-screen offer. The child must explicitly opt in before a rewarded ad starts.
 */
export function RewardedInterstitialPrompt({ enabled, onReward }: Props) {
  const theme = useTheme();
  const { adsReady } = useAds();
  const { status, show, earnedReward } = useRewardedInterstitialAd({
    adUnitId: getAdUnitId('rewardedInterstitial'),
    autoLoad: adsReady && enabled,
  });
  const granted = useRef(false);

  useEffect(() => {
    if (earnedReward && !granted.current) {
      granted.current = true;
      onReward(REWARDED_INTERSTITIAL_BONUS);
    }
  }, [earnedReward, onReward]);

  if (!enabled || status !== 'loaded') return null;
  return (
    <View style={[styles.offer, { backgroundColor: theme.surface }]}>
      <Text style={styles.emoji}>🎁</Text>
      <Text style={[styles.title, { color: theme.text }]}>Earn {REWARDED_INTERSTITIAL_BONUS} bonus coins</Text>
      <Text style={{ color: theme.textMuted, textAlign: 'center' }}>Choose whether to watch a short ad for a reward.</Text>
      <Button label="Watch ad for bonus" onPress={show} style={styles.skip} />
    </View>
  );
}

const styles = StyleSheet.create({
  offer: { width: '100%', borderRadius: radius.lg, padding: spacing.lg, alignItems: 'center', gap: spacing.sm },
  emoji: { fontSize: 48 },
  title: { fontSize: 22, fontWeight: '900' },
  skip: { alignSelf: 'stretch', marginTop: spacing.sm },
});
