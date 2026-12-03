import { useEffect, useRef, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { useRewardedInterstitialAd } from 'react-native-google-mobile-ads';
import { Button } from '@/components/ui';
import { REWARDED_INTERSTITIAL_BONUS } from '@/game/constants';
import { radius, spacing, useTheme } from '@/theme';
import { getAdUnitId } from './adUnits';
import { useAds } from './AdsProvider';

const COUNTDOWN_SECONDS = 5;

interface Props {
  /** Only offer on a passed level and when a normal interstitial isn't due (avoid stacking ads). */
  enabled: boolean;
  onReward: (coins: number) => void;
}

/**
 * Results-screen prompt: "Bonus 50 coins — ad starting (Skip)". 5s countdown, always skippable,
 * shown at most once per mount and only if an ad has actually loaded.
 */
export function RewardedInterstitialPrompt({ enabled, onReward }: Props) {
  const theme = useTheme();
  const { adsReady } = useAds();
  const { status, show, earnedReward } = useRewardedInterstitialAd({
    adUnitId: getAdUnitId('rewardedInterstitial'),
    autoLoad: adsReady && enabled,
  });
  const [visible, setVisible] = useState(false);
  const [seconds, setSeconds] = useState(COUNTDOWN_SECONDS);
  const offered = useRef(false);
  const granted = useRef(false);

  useEffect(() => {
    if (enabled && status === 'loaded' && !offered.current) {
      offered.current = true;
      setSeconds(COUNTDOWN_SECONDS);
      setVisible(true);
    }
  }, [enabled, status]);

  useEffect(() => {
    if (!visible) return;
    const id = setTimeout(() => {
      if (seconds <= 1) {
        setVisible(false);
        show();
      } else {
        setSeconds((n) => n - 1);
      }
    }, 1000);
    return () => clearTimeout(id);
  }, [visible, seconds, show]);

  useEffect(() => {
    if (earnedReward && !granted.current) {
      granted.current = true;
      onReward(REWARDED_INTERSTITIAL_BONUS);
    }
  }, [earnedReward, onReward]);

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={() => setVisible(false)}>
      <View style={styles.backdrop}>
        <View style={[styles.dialog, { backgroundColor: theme.surface }]}>
          <Text style={styles.emoji}>🎁</Text>
          <Text style={[styles.title, { color: theme.text }]}>Bonus {REWARDED_INTERSTITIAL_BONUS} coins</Text>
          <Text style={{ color: theme.textMuted, textAlign: 'center' }}>
            Ad starting in {seconds}…
          </Text>
          <Button label="Skip" variant="ghost" onPress={() => setVisible(false)} style={styles.skip} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  dialog: { width: '100%', maxWidth: 360, borderRadius: radius.lg, padding: spacing.lg, alignItems: 'center', gap: spacing.sm },
  emoji: { fontSize: 48 },
  title: { fontSize: 22, fontWeight: '900' },
  skip: { alignSelf: 'stretch', marginTop: spacing.sm },
});
