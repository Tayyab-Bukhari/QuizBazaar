import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeOut,
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Icon3D } from '@/components/Icon3D';
import { Floating } from '@/components/Motion';

type Trick = 'jump' | 'spin' | 'shake' | 'squish' | 'flip';
const TRICKS: Trick[] = ['jump', 'shake', 'spin', 'squish', 'flip'];
const EMOJI = ['❤️', '⭐', '✨', '🎉', '💛'];
const PHRASES = [
  'Hoot hoot! That tickles! 🦉',
  'Whee! Look at me jump! 🤸',
  'Wheee, I am dizzy! 🌀',
  'Oof! Be gentle! 😆',
  'Ta-da! Did you see that flip? 🎪',
];

/** Tap the owl and it reacts: jumps, shakes, spins, squishes or flips, with hearts flying up. */
export function TapOwl({ size = 130, onSay }: { size?: number; onSay?: (text: string) => void }) {
  const y = useSharedValue(0);
  const rot = useSharedValue(0);
  const sx = useSharedValue(1);
  const sy = useSharedValue(1);
  const flip = useSharedValue(0);
  const [taps, setTaps] = useState(0);
  const [bursts, setBursts] = useState<{ id: number; emoji: string; dx: number }[]>([]);

  const anim = useAnimatedStyle(() => ({
    transform: [
      { translateY: y.value },
      { rotate: `${rot.value}deg` },
      { scaleX: sx.value * Math.cos((flip.value * Math.PI) / 180) },
      { scaleY: sy.value },
    ],
  }));

  const perform = (trick: Trick) => {
    const ease = { duration: 140, easing: Easing.out(Easing.quad) };
    switch (trick) {
      case 'jump':
        y.set(withSequence(withTiming(-60, { duration: 220, easing: Easing.out(Easing.quad) }), withSpring(0, { damping: 6 })));
        sy.set(withSequence(withTiming(0.85, { duration: 90 }), withTiming(1.12, { duration: 200 }), withSpring(1)));
        break;
      case 'shake':
        rot.set(withSequence(
          withTiming(-14, ease), withTiming(14, ease), withTiming(-10, ease), withTiming(10, ease), withTiming(0, ease),
        ));
        break;
      case 'spin':
        rot.set(0);
        rot.set(withTiming(360, { duration: 650, easing: Easing.inOut(Easing.cubic) }, (done) => {
          if (done) rot.set(0);
        }));
        break;
      case 'squish':
        sx.set(withSequence(withTiming(1.25, { duration: 120 }), withSpring(1, { damping: 4 })));
        sy.set(withSequence(withTiming(0.7, { duration: 120 }), withSpring(1, { damping: 4 })));
        break;
      case 'flip':
        flip.set(withSequence(withTiming(180, { duration: 300 }), withTiming(360, { duration: 300 }, () => { flip.set(0); })));
        y.set(withSequence(withTiming(-30, { duration: 300 }), withSpring(0)));
        break;
    }
  };

  const onPress = () => {
    const i = taps % TRICKS.length;
    perform(TRICKS[i]);
    onSay?.(PHRASES[i]);
    const id = Date.now();
    setBursts((b) => [
      ...b.slice(-4),
      { id, emoji: EMOJI[taps % EMOJI.length], dx: (taps % 2 === 0 ? -1 : 1) * (10 + (taps % 3) * 14) },
    ]);
    setTaps((n) => n + 1);
    setTimeout(() => setBursts((b) => b.filter((x) => x.id !== id)), 1100);
  };

  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Tap Quizzy the owl" onPress={onPress}>
      <Floating amplitude={10}>
        <Animated.View style={anim}>
          <Icon3D name="owl" size={size} />
        </Animated.View>
      </Floating>
      <View pointerEvents="none" style={styles.layer}>
        {bursts.map((b) => <Burst key={b.id} emoji={b.emoji} dx={b.dx} />)}
      </View>
    </Pressable>
  );
}

function Burst({ emoji, dx }: { emoji: string; dx: number }) {
  const p = useSharedValue(0);
  const style = useAnimatedStyle(() => ({
    opacity: 1 - p.value,
    transform: [{ translateX: dx * p.value }, { translateY: -90 * p.value }, { scale: 0.8 + 0.6 * p.value }],
  }));
  useEffect(() => {
    p.set(withTiming(1, { duration: 1000, easing: Easing.out(Easing.quad) }));
  }, [p]);
  return (
    <Animated.View entering={ZoomIn} exiting={FadeOut} style={[styles.burst, style]}>
      <Text style={styles.emoji}>{emoji}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center' },
  burst: { position: 'absolute', top: 10 },
  emoji: { fontSize: 28 },
});
