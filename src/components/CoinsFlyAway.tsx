import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Icon3D } from '@/components/Icon3D';
import { spacing, useTheme } from '@/theme';

const SIZE = 210;
const COINS = 9;
const COUNT_MS = 1800;

/**
 * Decorative "your coins fly away" scene: the mascot looks on while coins burst out around it,
 * and the coin balance counts down from `before` to `after`.
 */
export function CoinsFlyAway({ before, after }: { before: number; after: number }) {
  const theme = useTheme();
  const [shown, setShown] = useState(before);

  useEffect(() => {
    const start = Date.now() + 500;
    const id = setInterval(() => {
      const p = Math.min(Math.max((Date.now() - start) / COUNT_MS, 0), 1);
      setShown(Math.round(before + (after - before) * (1 - (1 - p) * (1 - p))));
      if (p >= 1) clearInterval(id);
    }, 40);
    return () => clearInterval(id);
  }, [before, after]);

  return (
    <View style={styles.wrap} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={styles.stage}>
        <View style={[styles.glow, { backgroundColor: theme.danger }]} />
        {Array.from({ length: COINS }, (_, i) => (
          <FlyingCoin key={i} index={i} />
        ))}
        <SickOwl />
      </View>
      <View style={[styles.balance, { backgroundColor: theme.background, borderColor: theme.border }]}>
        <Icon3D name="coin" size={26} />
        <Text style={[styles.balanceText, { color: theme.text }]}>{shown}</Text>
      </View>
    </View>
  );
}

/** The owl feels dizzy, sways, then topples over; dizzy stars circle its head and a thermometer appears. */
function SickOwl() {
  const rot = useSharedValue(0);
  const dropY = useSharedValue(0);
  const sick = useSharedValue(0); // 0 -> 1 once it has fallen
  const spin = useSharedValue(0);
  const breathe = useSharedValue(0);

  useEffect(() => {
    const START = 500;
    rot.set(
      withDelay(
        START,
        withSequence(
          withTiming(12, { duration: 180 }),
          withTiming(-12, { duration: 360 }),
          withTiming(10, { duration: 300 }),
          withTiming(-8, { duration: 300 }),
          withTiming(0, { duration: 200 }),
          withTiming(86, { duration: 600, easing: Easing.bounce }), // topples over
        ),
      ),
    );
    dropY.set(withDelay(START + 1340, withTiming(30, { duration: 600, easing: Easing.bounce })));
    sick.set(withDelay(START + 1500, withTiming(1, { duration: 400 })));
    spin.set(withRepeat(withTiming(1, { duration: 1800, easing: Easing.linear }), -1, false));
    breathe.set(withDelay(START + 2000, withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) }), -1, true)));
  }, [rot, dropY, sick, spin, breathe]);

  const owl = useAnimatedStyle(() => ({
    transform: [
      { translateY: dropY.get() },
      { rotate: `${rot.get()}deg` },
      { scale: 1 + breathe.get() * 0.03 * sick.get() },
    ],
  }));
  const therm = useAnimatedStyle(() => ({ opacity: sick.get(), transform: [{ scale: 0.6 + sick.get() * 0.4 }] }));

  return (
    <View style={styles.owlBox}>
      <Animated.View style={owl}>
        <Icon3D name="owl" size={118} />
      </Animated.View>
      {[0, 1, 2].map((i) => (
        <DizzyStar key={i} index={i} spin={spin} />
      ))}
      <Animated.Text style={[styles.therm, therm]}>🤒</Animated.Text>
    </View>
  );
}

function DizzyStar({ index, spin }: { index: number; spin: { get: () => number } }) {
  const style = useAnimatedStyle(() => {
    const a = (spin.get() + index / 3) * Math.PI * 2;
    return { transform: [{ translateX: Math.cos(a) * 42 }, { translateY: Math.sin(a) * 11 }], zIndex: Math.sin(a) > 0 ? 2 : 0 };
  });
  return <Animated.Text style={[styles.dizzy, style]}>💫</Animated.Text>;
}

function FlyingCoin({ index }: { index: number }) {
  const t = useSharedValue(0);
  // fan the coins out around the mascot, mostly upwards, like they are slipping away
  const angle = (-Math.PI * 0.95) + (Math.PI * 0.9 * index) / (COINS - 1);
  const dist = 78 + (index % 3) * 18;
  useEffect(() => {
    t.set(withDelay(500 + index * 210, withRepeat(withTiming(1, { duration: 1700, easing: Easing.out(Easing.quad) }), -1, false)));
  }, [t, index]);

  const style = useAnimatedStyle(() => ({
    opacity: interpolate(t.get(), [0, 0.1, 0.7, 1], [0, 1, 0.9, 0]),
    transform: [
      { translateX: Math.cos(angle) * dist * t.get() },
      { translateY: Math.sin(angle) * dist * t.get() - 6 * t.get() },
      { rotate: `${t.get() * (index % 2 ? 420 : -420)}deg` },
      { scale: interpolate(t.get(), [0, 0.15, 1], [0.4, 1, 0.55]) },
    ],
  }));

  return (
    <Animated.View pointerEvents="none" style={[styles.coin, style]}>
      <Icon3D name="coin" size={30} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: spacing.sm },
  stage: { width: SIZE, height: SIZE - 30, alignItems: 'center', justifyContent: 'center' },
  owlBox: { alignItems: 'center', justifyContent: 'center', width: 140, height: 140 },
  dizzy: { position: 'absolute', top: 2, fontSize: 20 },
  therm: { position: 'absolute', right: -6, bottom: 4, fontSize: 30 },
  glow: { position: 'absolute', width: 150, height: 150, borderRadius: 75, opacity: 0.1 },
  coin: { position: 'absolute', top: (SIZE - 30) / 2 - 15, left: SIZE / 2 - 15 },
  balance: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, borderRadius: 999, borderWidth: 2, paddingHorizontal: spacing.md, paddingVertical: 4 },
  balanceText: { fontSize: 22, fontWeight: '900' },
});
