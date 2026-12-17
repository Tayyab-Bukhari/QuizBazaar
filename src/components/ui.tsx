import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon3D } from '@/components/Icon3D';
import { radius, spacing, useTheme } from '@/theme';

export function Screen({ children, bottom, safeBottom = false }: {
  children: ReactNode;
  bottom?: ReactNode;
  /** Keeps content above the system navigation bar. Leave off when a tab bar or banner already does. */
  safeBottom?: boolean;
}) {
  const theme = useTheme();
  return (
    <SafeAreaView edges={safeBottom ? ['top', 'left', 'right', 'bottom'] : ['top', 'left', 'right']} style={[styles.screen, { backgroundColor: theme.background }]}>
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
        {
          backgroundColor: bg,
          borderColor: variant === 'ghost' ? theme.border : bg,
          borderBottomColor: variant === 'ghost' ? theme.border : 'rgba(0,0,0,0.28)',
          opacity: disabled ? 0.5 : 1,
        },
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

export function CoinBadge({ coins, borderless = false }: { coins: number; borderless?: boolean }) {
  const theme = useTheme();
  return (
    <View style={[styles.coin, borderless ? styles.coinBorderless : { backgroundColor: theme.surface, borderColor: theme.gold }]}>
      <Icon3D name="coin" size={26} />
      <Text style={[styles.coinText, { color: theme.text }]}>{coins}</Text>
    </View>
  );
}

export function Heading({ children }: { children: ReactNode }) {
  const theme = useTheme();
  return <Text style={[styles.heading, { color: theme.text }]}>{children}</Text>;
}

/** Three 3D stars; earned ones are bright, the rest faded. */
export function Stars({ count, size = 20 }: { count: number; size?: number }) {
  return (
    <View style={{ flexDirection: 'row' }} accessibilityLabel={`${count} of 3 stars`}>
      {[0, 1, 2].map((i) => (
        <Icon3D key={i} name="star" size={size} style={{ opacity: i < count ? 1 : 0.22 }} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  body: { flex: 1, paddingHorizontal: spacing.md, paddingTop: spacing.sm },
  button: {
    minHeight: 56,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderBottomWidth: 5,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonLabel: { fontSize: 18, fontWeight: '900' },
  hint: { fontSize: 11, opacity: 0.9 },
  card: { borderRadius: radius.lg, borderWidth: 2, borderBottomWidth: 4, padding: spacing.md },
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
  coinBorderless: { backgroundColor: 'transparent', borderWidth: 0, paddingHorizontal: 0, paddingVertical: 0 },
  coinIcon: { fontSize: 18 },
  coinText: { fontSize: 16, fontWeight: '800' },
  heading: { fontSize: 28, fontWeight: '900', marginBottom: spacing.md },
});
