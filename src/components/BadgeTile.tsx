import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon3D } from '@/components/Icon3D';
import type { Achievement } from '@/game/achievements';
import { radius, spacing, useTheme } from '@/theme';

export function BadgeTile({ a, got, onPress }: { a: Achievement; got: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${a.title}: ${got ? 'earned' : 'locked'}. ${a.description}. Tap for details`}
      onPress={onPress}
      style={[styles.badge, { backgroundColor: theme.surface, borderColor: got ? theme.gold : theme.border }]}
    >
      <View>
        <Icon3D name={a.icon} size={52} style={{ opacity: got ? 1 : 0.25 }} />
        {!got ? <View style={styles.lockOverlay}><Icon3D name="lock" size={24} /></View> : null}
      </View>
      <Text numberOfLines={1} style={{ color: theme.text, fontWeight: '800', fontSize: 12 }}>{a.title}</Text>
      <Text numberOfLines={2} style={{ color: theme.textMuted, fontSize: 10, textAlign: 'center' }}>{a.description}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  badge: { width: '32%', alignItems: 'center', gap: 2, borderRadius: radius.md, borderWidth: 2, borderBottomWidth: 4, paddingVertical: spacing.sm, paddingHorizontal: 4 },
  lockOverlay: { position: 'absolute', right: -4, bottom: -4 },
});
