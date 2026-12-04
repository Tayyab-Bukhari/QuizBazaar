import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { NativeAdCard } from '@/ads/NativeAdCard';
import { EmptyState } from '@/components/EmptyState';
import { Header } from '@/components/Header';
import { Icon3D } from '@/components/Icon3D';
import { Card, Screen } from '@/components/ui';
import { useGame } from '@/game/GameContext';
import { useCatalog } from '@/game/CatalogContext';
import type { ScoreEntry } from '@/game/types';
import { spacing, useTheme } from '@/theme';

type Item = { kind: 'score'; rank: number; entry: ScoreEntry } | { kind: 'ad'; key: string };
const AD_AFTER = 3;

export default function Leaderboard() {
  const theme = useTheme();
  const router = useRouter();
  const { state } = useGame();
  const { getCategory } = useCatalog();

  const items: Item[] = [];
  state.scores.forEach((entry, i) => {
    items.push({ kind: 'score', rank: i + 1, entry });
    if (i + 1 === AD_AFTER) items.push({ kind: 'ad', key: 'native-ad' });
  });
  if (state.scores.length > 0 && state.scores.length < AD_AFTER) items.push({ kind: 'ad', key: 'native-ad' });

  return (
    <Screen>
      <Header title="Leaderboard" showBack={false} />
      <FlatList
        data={items}
        keyExtractor={(it) => (it.kind === 'ad' ? it.key : it.entry.id)}
        contentContainerStyle={[styles.list, items.length === 0 && { flexGrow: 1 }]}
        ListEmptyComponent={
          <EmptyState
            icon="trophy"
            title="No scores yet"
            message="Finish a level to get on the leaderboard!"
            actionLabel="Play now"
            onAction={() => router.push('/categories')}
          />
        }
        renderItem={({ item }) => {
          if (item.kind === 'ad') return <NativeAdCard variant="row" />;
          const cat = getCategory(item.entry.category);
          return (
            <Card style={styles.row}>
              <View style={styles.rank}>
                {item.rank <= 3 ? <Icon3D name={item.rank === 1 ? 'trophy' : 'medal'} size={40} /> : <Text style={{ color: theme.textMuted, fontWeight: '900', fontSize: 18 }}>#{item.rank}</Text>}
              </View>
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
  rank: { width: 44, alignItems: 'center' },
});
