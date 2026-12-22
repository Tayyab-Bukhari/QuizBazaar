import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { spacing, useTheme } from '@/theme';

export function Header({ title, onBack, showBack = true, right }: { title: string; onBack?: () => void; showBack?: boolean; right?: ReactNode }) {
  const router = useRouter();
  const theme = useTheme();
  return (
    <View style={styles.row}>
      {showBack ? (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back"
        hitSlop={12}
        onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/home')))}
        style={[styles.back, { borderColor: theme.border, backgroundColor: theme.surface }]}
      >
        <Text style={{ color: theme.text, fontSize: 20 }}>←</Text>
      </Pressable>
      ) : null}
      <Text numberOfLines={1} style={[styles.title, { color: theme.text }]}>{title}</Text>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.md },
  back: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontSize: 24, fontWeight: '900' },
});
