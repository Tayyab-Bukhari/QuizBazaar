import { Pressable, StyleSheet, Text, View } from 'react-native';
import { radius, spacing, THEMES, useTheme, useThemeChoice } from '@/theme';

/** Three tappable theme previews; the choice is saved on the device. */
export function ThemePicker() {
  const theme = useTheme();
  const { name, setName } = useThemeChoice();
  return (
    <View style={styles.wrap}>
      <Text style={[styles.title, { color: theme.text }]}>Theme</Text>
      <View style={styles.row}>
        {THEMES.map((t) => {
          const selected = t.name === name;
          return (
            <Pressable
              key={t.name}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={`${t.label} theme`}
              onPress={() => setName(t.name)}
              style={[
                styles.card,
                { backgroundColor: t.palette.background, borderColor: selected ? theme.primary : theme.border, borderWidth: selected ? 3 : 2 },
              ]}
            >
              <Text style={styles.emoji}>{t.emoji}</Text>
              <View style={styles.dots}>
                <View style={[styles.dot, { backgroundColor: t.palette.primary }]} />
                <View style={[styles.dot, { backgroundColor: t.palette.secondary }]} />
                <View style={[styles.dot, { backgroundColor: t.palette.surface, borderColor: t.palette.border, borderWidth: 1 }]} />
              </View>
              <Text style={[styles.label, { color: t.palette.text }]}>{selected ? `✓ ${t.label}` : t.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  title: { fontSize: 20, fontWeight: '900' },
  row: { flexDirection: 'row', gap: spacing.sm },
  card: { flex: 1, alignItems: 'center', gap: 6, borderRadius: radius.lg, paddingVertical: spacing.md },
  emoji: { fontSize: 28 },
  dots: { flexDirection: 'row', gap: 4 },
  dot: { width: 14, height: 14, borderRadius: 7 },
  label: { fontWeight: '800', fontSize: 13 },
});
