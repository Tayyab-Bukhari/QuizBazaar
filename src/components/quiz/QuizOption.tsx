import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { radius, spacing, useTheme } from '@/theme';

export type OptionState = 'idle' | 'correct' | 'wrong' | 'dim';
const LETTERS = ['A', 'B', 'C', 'D'];

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface Props {
  index: number;
  text: string;
  state: OptionState;
  /** Removed by the 50/50 hint: fades out but keeps its space so the layout doesn't jump. */
  removed: boolean;
  disabled: boolean;
  onPress: () => void;
}

export function QuizOption({ index, text, state, removed, disabled, onPress }: Props) {
  const theme = useTheme();
  const scale = useSharedValue(1);
  const shake = useSharedValue(0);
  const fade = useSharedValue(1);

  useEffect(() => {
    if (state === 'correct') scale.set(withSequence(withSpring(1.05, { damping: 6 }), withSpring(1)));
    if (state === 'wrong') {
      shake.set(withSequence(withTiming(-10, { duration: 50 }), withTiming(10, { duration: 90 }), withTiming(-6, { duration: 70 }), withTiming(0, { duration: 50 })));
    }
  }, [state, scale, shake]);

  useEffect(() => {
    fade.set(withTiming(removed ? 0 : 1, { duration: 300 }));
  }, [removed, fade]);

  const anim = useAnimatedStyle(() => ({
    opacity: fade.value,
    transform: [{ translateX: shake.value }, { scale: scale.value * (0.9 + 0.1 * fade.value) }],
  }));

  const bg = state === 'correct' ? theme.success : state === 'wrong' ? theme.danger : theme.surface;
  const fg = state === 'correct' || state === 'wrong' ? '#FFFFFF' : theme.text;
  const edge = state === 'correct' ? '#17693A' : state === 'wrong' ? '#8F1F18' : theme.border;

  return (
    <Animated.View entering={FadeInDown.delay(index * 70).springify().damping(14)} style={state === 'dim' ? styles.dim : undefined}>
      <AnimatedPressable
        accessibilityRole="button"
        accessibilityLabel={`Option ${LETTERS[index]}: ${text}`}
        disabled={disabled || removed}
        onPress={onPress}
        onPressIn={() => { scale.set(withSpring(0.97)); }}
        onPressOut={() => { scale.set(withSpring(1)); }}
        pointerEvents={removed ? 'none' : 'auto'}
        style={[styles.option, { backgroundColor: bg, borderColor: edge, borderBottomColor: edge }, anim]}
      >
        <View
          style={[
            styles.letter,
            { backgroundColor: state === 'idle' || state === 'dim' ? theme.primary + '26' : 'rgba(255,255,255,0.25)' },
          ]}
        >
          <Text style={[styles.letterText, { color: state === 'idle' || state === 'dim' ? theme.primary : '#FFFFFF' }]}>
            {state === 'correct' ? '✓' : state === 'wrong' ? '✕' : LETTERS[index]}
          </Text>
        </View>
        <Text style={[styles.text, { color: fg }]}>{text}</Text>
      </AnimatedPressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  dim: { opacity: 0.5 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderBottomWidth: 6,
    paddingVertical: 12,
    paddingHorizontal: spacing.md,
    minHeight: 60,
  },
  letter: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  letterText: { fontSize: 18, fontWeight: '900' },
  text: { flex: 1, fontSize: 17, fontWeight: '800' },
});
