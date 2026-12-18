import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';
import { BadgeDetailsDialog } from '@/components/BadgeDetailsDialog';
import { BadgeTile } from '@/components/BadgeTile';
import { Header } from '@/components/Header';
import { Screen } from '@/components/ui';
import { ACHIEVEMENTS, type Achievement } from '@/game/achievements';
import { useGame } from '@/game/GameContext';
import { spacing, useTheme } from '@/theme';

export default function Badges() {
  const theme = useTheme();
  const [selected, setSelected] = useState<Achievement | null>(null);
  const { state } = useGame();
  const earned = ACHIEVEMENTS.filter((a) => a.unlocked(state)).length;
  return (
    <Screen safeBottom>
      <Header title="Badges" />
      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        <Text style={{ color: theme.textMuted, fontWeight: '700' }}>{`${earned} of ${ACHIEVEMENTS.length} earned. Tap a badge to see how to get it.`}</Text>
        <View style={styles.grid}>
          {ACHIEVEMENTS.map((a) => (
            <BadgeTile key={a.id} a={a} got={a.unlocked(state)} onPress={() => setSelected(a)} />
          ))}
        </View>
      </ScrollView>
      <BadgeDetailsDialog badge={selected} onClose={() => setSelected(null)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md, paddingBottom: spacing.lg },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.sm },
});
