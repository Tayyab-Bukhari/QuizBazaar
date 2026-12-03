import { FlatList, StyleSheet, Text, View } from 'react-native';
import { BannerSlot } from '@/ads/BannerSlot';
import { NativeAdCard } from '@/ads/NativeAdCard';
import { Header } from '@/components/Header';
import { Card, Screen } from '@/components/ui';
import { useGame } from '@/game/GameContext';
import { getCategory } from '@/game/questions';
import type { ScoreEntry } from '@/game/types';
import { spacing, useTheme } from '@/theme';

type Item = { kind: 'score'; rank: number; entry: ScoreEntry } | { kind: 'ad'; key: string };
const AD_AFTER = 3;

export default function Leaderboard() {
  const theme = useTheme();
  const { state } = useGame();

  const items: Item[] = [];
  state.scores.forEach((entry, i) => {
    items.push({ kind: 'score', rank: i + 1, entry });
    if (i + 1 === AD_AFTER) items.push({ kind: 'ad', key: 'native-ad' });
  });
  if (state.scores.length > 0 && state.scores.length < AD_AFTER) items.push({ kind: 'ad', key: 'native-ad' });

  return (
    <Screen bottom={<BannerSlot />}>
      <Header title="Leaderboard" />
      <FlatList
        data={items}
        keyExtractor={(it) => (it.kind === 'ad' ? it.key : it.entry.id)}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={{ color: theme.textMuted, textAlign: 'center', marginTop: spacing.xl }}>
            No scores yet. Finish a level to get on the board!
          </Text>
        }
        renderItem={({ item }) => {
          if (item.kind === 'ad') return <NativeAdCard variant="row" />;
          const cat = getCategory(item.entry.category);
          const medal = item.rank === 1 ? '🥇' : item.rank === 2 ? '🥈' : item.rank === 3 ? '🥉' : `#${item.rank}`;
          return (
            <Card style={styles.row}>
              <Text style={styles.rank}>{medal}</Text>
              <View style={styles.flex}>
                <Text style={{ color: theme.text, fontWeight: '800' }}>{cat?.name ?? item.entry.category}</Text>
                <Text style={{ color: theme.textMuted, fontSize: 12 }}>
                  Level {item.entry.level} · {new Date(item.entry.date).toLocaleDateString()}
                </Text>
              </View>
              <Text style={{ color: theme.primary, fontWeight: '900', fontSize: 18 }}>{item.entry.score}</Text>
            </Card>
          );
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm, paddingBottom: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
  rank: { fontSize: 22, width: 44, textAlign: 'center' },
});
