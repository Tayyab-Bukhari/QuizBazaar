import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Icon3D, type Icon3DName } from '@/components/Icon3D';
import { radius, spacing, useTheme } from '@/theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface Props {
  icon: Icon3DName;
  label: string;
  /** Coin price. Shown in red when the player can't afford it. */
  cost?: number;
  affordable?: boolean;
  /** Small caption used instead of a price (e.g. "Watch ad"). */
  caption?: string;
  disabled: boolean;
  onPress: () => void;
}

/** Chunky 3D tile used for the in-quiz hints. */
export function HintButton({ icon, label, cost, affordable = true, caption, disabled, onPress }: Props) {
  const theme = useTheme();
  const scale = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={cost !== undefined ? `${label}, costs ${cost} coins` : `${label}, ${caption ?? ''}`}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => { scale.set(withSpring(0.94)); }}
      onPressOut={() => { scale.set(withSpring(1)); }}
      style={[styles.tile, { backgroundColor: theme.surface, borderColor: theme.border, opacity: disabled ? 0.45 : 1 }, anim]}
    >
      <Icon3D name={icon} size={40} style={disabled ? { opacity: 0.6 } : undefined} />
      <Text style={[styles.label, { color: theme.text }]}>{label}</Text>
      <View style={[styles.pill, { backgroundColor: theme.gold + '33' }]}>
        {cost !== undefined ? (
          <>
            <Icon3D name="coin" size={16} />
            <Text style={[styles.pillText, { color: affordable ? theme.text : theme.danger }]}>{cost}</Text>
          </>
        ) : (
          <Text style={[styles.pillText, { color: theme.text }]} numberOfLines={1}>{caption}</Text>
        )}
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderBottomWidth: 6,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    paddingHorizontal: 4,
  },
  label: { fontSize: 15, fontWeight: '900' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 3, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2, minHeight: 22 },
  pillText: { fontSize: 12, fontWeight: '900' },
});
