import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import * as Haptics from 'expo-haptics';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { BannerSlot } from '@/ads/BannerSlot';
import { Icon3D, type Icon3DName } from '@/components/Icon3D';
import { useGame } from '@/game/GameContext';
import { radius, spacing, useTheme } from '@/theme';

const TABS: Record<string, { icon: Icon3DName; label: string }> = {
  home: { icon: 'house', label: 'Home' },
  categories: { icon: 'gamepad', label: 'Play' },
  coins: { icon: 'coin', label: 'Coins' },
  leaderboard: { icon: 'trophy', label: 'Ranks' },
  profile: { icon: 'profile', label: 'Profile' },
};

/**
 * Bottom navigation with a sliding highlight and bouncing icons.
 * The banner ad sits in its own strip ABOVE the bar, separated by a gap and divider, so taps on the
 * tabs can't land on the ad (AdMob policy: keep ads away from navigation to avoid accidental clicks).
 */
export function AnimatedTabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const theme = useTheme();
  const { state: game } = useGame();
  const [width, setWidth] = useState(0);
  const count = state.routes.length;
  const tabW = width / count;

  const x = useSharedValue(0);
  useEffect(() => {
    if (tabW > 0) x.set(withSpring(state.index * tabW, { damping: 18, stiffness: 180 }));
  }, [state.index, tabW, x]);
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View style={{ backgroundColor: theme.background }}>
      {/* Ad strip */}
      <BannerSlot inset={false} />
      <View style={[styles.gap, { backgroundColor: theme.background }]} />

      {/* Tab bar */}
      <View
        style={[
          styles.bar,
          { backgroundColor: theme.surface, borderColor: theme.border, paddingBottom: Math.max(insets.bottom, spacing.sm) },
        ]}
        onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width - spacing.sm * 2)}
      >
        <View style={styles.row}>
          {width > 0 ? (
            <Animated.View style={[styles.pill, { width: tabW, backgroundColor: theme.primary + '26' }, pill]} />
          ) : null}
          {state.routes.map((route, index) => {
            const focused = index === state.index;
            const meta = TABS[route.name] ?? { icon: 'star' as Icon3DName, label: route.name };
            const badge = route.name === 'coins' ? game.coins : null;
            return (
              <TabItem
                key={route.key}
                icon={meta.icon}
                label={meta.label}
                badge={badge}
                focused={focused}
                onPress={() => {
                  const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                  if (!focused && !event.defaultPrevented) {
                    if (game.soundOn) void Haptics.selectionAsync();
                    navigateToTab(route.key);
                  }
                }}
                accessibilityLabel={descriptors[route.key].options.tabBarAccessibilityLabel ?? meta.label}
              />
            );
          })}
        </View>
      </View>
    </View>
  );
}

function TabItem({
  icon, label, badge, focused, onPress, accessibilityLabel,
}: {
  icon: Icon3DName; label: string; badge: number | null; focused: boolean; onPress: () => void; accessibilityLabel: string;
}) {
  const theme = useTheme();
  const scale = useSharedValue(1);
  useEffect(() => {
    if (focused) scale.set(withSequence(withTiming(1.3, { duration: 120 }), withSpring(1.12)));
    else scale.set(withSpring(1));
  }, [focused, scale]);
  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={styles.item}
    >
      <Animated.View style={iconStyle}>
        <Icon3D name={icon} size={30} />
      </Animated.View>
      <Text style={[styles.label, { color: focused ? theme.primary : theme.textMuted, fontWeight: focused ? '900' : '700' }]}>
        {label}
      </Text>
      {badge !== null ? (
        <View style={[styles.badge, { backgroundColor: theme.gold }]}>
          <Text style={styles.badgeText}>{badge > 999 ? '999+' : badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  gap: { height: spacing.sm + 4 },
  bar: {
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  row: { flexDirection: 'row' },
  pill: { position: 'absolute', top: 0, bottom: 0, borderRadius: radius.md },
  item: { flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center', gap: 2 },
  label: { fontSize: 11 },
  badge: { position: 'absolute', top: 2, right: '14%', borderRadius: 8, paddingHorizontal: 5, minWidth: 16, alignItems: 'center' },
  badgeText: { fontSize: 9, fontWeight: '900', color: '#2B1B0E' },
});
