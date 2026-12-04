import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, Text, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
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
import { spacing } from '@/theme';

/** Gently bobs its children up and down forever (idle "alive" feeling for mascots and icons). */
export function Floating({
  children,
  amplitude = 8,
  duration = 1600,
  style,
}: {
  children: ReactNode;
  amplitude?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withRepeat(withTiming(1, { duration, easing: Easing.inOut(Easing.quad) }), -1, true));
  }, [t, duration]);
  const anim = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(t.value, [0, 1], [amplitude / 2, -amplitude / 2]) },
      { rotate: `${interpolate(t.value, [0, 1], [-2, 2])}deg` },
    ],
  }));
  return <Animated.View style={[anim, style]}>{children}</Animated.View>;
}

/** Soft pulsing scale, used to draw attention (e.g. a claimable reward). */
export function Pulse({ children, active = true, style }: { children: ReactNode; active?: boolean; style?: StyleProp<ViewStyle> }) {
  const t = useSharedValue(0);
  useEffect(() => {
    if (active) t.set(withRepeat(withTiming(1, { duration: 700 }), -1, true));
    else t.set(withTiming(0));
  }, [active, t]);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: 1 + t.value * 0.05 }] }));
  return <Animated.View style={[anim, style]}>{children}</Animated.View>;
}

const CONFETTI_COLORS = ['#F2762E', '#F5B301', '#1F9AA3', '#E0509B', '#2E9E5B', '#7B4FD8', '#2D7FD3'];

interface PieceSpec { x: number; delay: number; duration: number; color: string; size: number; drift: number; spin: number }

function Piece({ spec, height }: { spec: PieceSpec; height: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.set(withDelay(spec.delay, withTiming(1, { duration: spec.duration, easing: Easing.in(Easing.quad) })));
  }, [p, spec.delay, spec.duration]);
  const anim = useAnimatedStyle(() => ({
    opacity: interpolate(p.value, [0, 0.05, 0.85, 1], [0, 1, 1, 0]),
    transform: [
      { translateX: spec.x + Math.sin(p.value * 9) * spec.drift },
      { translateY: interpolate(p.value, [0, 1], [-30, height]) },
      { rotate: `${p.value * spec.spin}deg` },
    ],
  }));
  return (
    <Animated.View
      style={[
        { position: 'absolute', top: 0, left: 0, width: spec.size, height: spec.size * 0.6, borderRadius: 2, backgroundColor: spec.color },
        anim,
      ]}
    />
  );
}

/** One-shot confetti burst that falls over the whole screen. Doesn't block touches. */
export function Confetti({ count = 36 }: { count?: number }) {
  const { width, height } = useWindowDimensions();
  const [pieces] = useState<PieceSpec[]>(() =>
    Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      delay: Math.random() * 600,
      duration: 1800 + Math.random() * 1400,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      size: 8 + Math.random() * 8,
      drift: 10 + Math.random() * 24,
      spin: 360 + Math.random() * 540,
    })),
  );
  return (
    <Animated.View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((spec, i) => <Piece key={i} spec={spec} height={height} />)}
    </Animated.View>
  );
}

/** "+10" bubble that pops up and floats away. Re-mount it (change `key`) to play again. */
export function CoinPop({ amount }: { amount: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.set(withSequence(withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) })));
  }, [p]);
  const anim = useAnimatedStyle(() => ({
    opacity: interpolate(p.value, [0, 0.15, 0.8, 1], [0, 1, 1, 0]),
    transform: [{ translateY: interpolate(p.value, [0, 1], [0, -70]) }, { scale: interpolate(p.value, [0, 0.2, 1], [0.6, 1.25, 1]) }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[styles.pop, anim]}>
      <Text style={styles.popText}>+{amount} 🪙</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pop: {
    position: 'absolute',
    alignSelf: 'center',
    top: '38%',
    backgroundColor: '#F5B301',
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  popText: { color: '#2B1B0E', fontWeight: '900', fontSize: 20 },
});
