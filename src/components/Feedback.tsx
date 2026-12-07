import { useEffect } from 'react';
import { StyleSheet, Text, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { Icon3D } from '@/components/Icon3D';
import { Floating } from '@/components/Motion';
import { Button } from '@/components/ui';
import { spacing, useTheme } from '@/theme';

/** Pulsing placeholder block shown while data loads. */
export function Skeleton({
  width = '100%',
  height = 20,
  radius = 12,
  style,
}: {
  width?: DimensionValue;
  height?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  const o = useSharedValue(0.4);
  useEffect(() => {
    o.set(withRepeat(withTiming(1, { duration: 700 }), -1, true));
  }, [o]);
  const anim = useAnimatedStyle(() => ({ opacity: o.value }));
  return (
    <Animated.View
      accessibilityLabel="Loading"
      style={[{ width, height, borderRadius: radius, backgroundColor: theme.border }, anim, style]}
    />
  );
}

/** Friendly full-area message with a Retry button. */
export function OfflineNotice({
  onRetry,
  title = 'Connect to the internet to load questions',
  message = 'Questions are downloaded the first time you play. After that they work offline.',
}: { onRetry: () => void; title?: string; message?: string }) {
  const theme = useTheme();
  return (
    <View style={styles.center}>
      <Floating><Icon3D name="wifiOff" size={140} /></Floating>
      <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
      <Text style={{ color: theme.textMuted, textAlign: 'center' }}>
        {message}
      </Text>
      <Button label="Retry" onPress={onRetry} style={styles.btn} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, padding: spacing.lg },
  title: { fontSize: 20, fontWeight: '900', textAlign: 'center' },
  btn: { alignSelf: 'stretch', marginTop: spacing.md },
});
