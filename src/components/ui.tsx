import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { radius, spacing, useTheme } from '@/theme';

export function Screen({ children, bottom }: { children: ReactNode; bottom?: ReactNode }) {
  const theme = useTheme();
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.screen, { backgroundColor: theme.background }]}>
      <View style={styles.body}>{children}</View>
      {bottom}
    </SafeAreaView>
  );
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Small caption under the label, e.g. "Ad not ready". */
  hint?: string;
}

export function Button({ label, onPress, variant = 'primary', disabled, style, hint }: ButtonProps) {
  const theme = useTheme();
  const scale = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const bg = variant === 'primary' ? theme.primary : variant === 'secondary' ? theme.secondary : 'transparent';
  const fg = variant === 'ghost' ? theme.text : variant === 'primary' ? theme.primaryText : '#FFFFFF';

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => { scale.set(withSpring(0.96)); }}
      onPressOut={() => { scale.set(withSpring(1)); }}
      style={[
        styles.button,
        { backgroundColor: bg, borderColor: variant === 'ghost' ? theme.border : bg, opacity: disabled ? 0.5 : 1 },
        anim,
        style,
      ]}
    >
      <Text style={[styles.buttonLabel, { color: fg }]}>{label}</Text>
      {hint ? <Text style={[styles.hint, { color: fg }]}>{hint}</Text> : null}
    </AnimatedPressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const theme = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }, style]}>
      {children}
    </View>
  );
}

export function CoinBadge({ coins }: { coins: number }) {
  const theme = useTheme();
  return (
    <View style={[styles.coin, { backgroundColor: theme.surface, borderColor: theme.gold }]}>
      <Text style={styles.coinIcon}>🪙</Text>
      <Text style={[styles.coinText, { color: theme.text }]}>{coins}</Text>
    </View>
  );
}

export function Heading({ children }: { children: ReactNode }) {
  const theme = useTheme();
  return <Text style={[styles.heading, { color: theme.text }]}>{children}</Text>;
}

export function Stars({ count, size = 20 }: { count: number; size?: number }) {
  return (
    <Text style={{ fontSize: size }}>
      {[0, 1, 2].map((i) => (i < count ? '⭐' : '☆')).join('')}
    </Text>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  body: { flex: 1, paddingHorizontal: spacing.md, paddingTop: spacing.sm },
  button: {
    minHeight: 52,
    borderRadius: radius.pill,
    borderWidth: 2,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonLabel: { fontSize: 17, fontWeight: '800' },
  hint: { fontSize: 11, opacity: 0.9 },
  card: { borderRadius: radius.md, borderWidth: 1, padding: spacing.md },
  coin: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 2,
  },
  coinIcon: { fontSize: 18 },
  coinText: { fontSize: 16, fontWeight: '800' },
  heading: { fontSize: 28, fontWeight: '900', marginBottom: spacing.md },
});
