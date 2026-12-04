import { Fragment } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { NativeAdCard } from '@/ads/NativeAdCard';
import { Header } from '@/components/Header';
import { OfflineNotice, Skeleton } from '@/components/Feedback';
import { EmptyState } from '@/components/EmptyState';
import { Icon3D } from '@/components/Icon3D';
import { Screen } from '@/components/ui';
import { useGame, getProgress } from '@/game/GameContext';
import { useCatalog } from '@/game/CatalogContext';
import type { Category } from '@/game/types';
import { radius, spacing, useTheme } from '@/theme';

const AD_AFTER_ROWS = 2; // native ad card after the 2nd row of the grid

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

export default function Categories() {
  const router = useRouter();
  const theme = useTheme();
  const { state } = useGame();
  const { status, categories, reload } = useCatalog();
  const rows = chunk(categories, 2);

  const renderCard = (c: Category, i: number) => {
    const p = getProgress(state, c.id);
    const total = p.stars.reduce((a, b) => a + (b ?? 0), 0);
    return (
      <Animated.View key={c.id} entering={FadeInDown.delay(i * 60)} style={styles.cell}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={c.name}
          onPress={() => router.push({ pathname: '/levels/[category]', params: { category: c.id } })}
          style={[styles.card, { backgroundColor: c.color }]}
        >
          <Text style={styles.emoji}>{c.icon}</Text>
          <Text style={styles.name}>{c.name}</Text>
          <View style={styles.starRow}>
            <Icon3D name="star" size={22} />
            <Text style={styles.meta}>{total}</Text>
          </View>
        </Pressable>
      </Animated.View>
    );
  };

  return (
    <Screen>
      <Header title="Choose a category" showBack={false} />
      {status === 'error' ? (
        <OfflineNotice onRetry={reload} />
      ) : status === 'loading' ? (
        <View style={styles.scroll}>
          {[0, 1, 2, 3].map((r) => (
            <View key={r} style={styles.row}>
              <Skeleton height={130} radius={radius.lg} style={styles.cell} />
              <Skeleton height={130} radius={radius.lg} style={styles.cell} />
            </View>
          ))}
        </View>
      ) : categories.length === 0 ? (
        <EmptyState icon="emptyBox" title="No quizzes yet" message="New categories are coming soon. Check back later!" actionLabel="Refresh" onAction={reload} />
      ) : (
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {rows.map((row, r) => (
          <Fragment key={r}>
            <View style={styles.row}>{row.map((c, i) => renderCard(c, r * 2 + i))}</View>
            {r + 1 === AD_AFTER_ROWS ? <View style={styles.adWrap}><NativeAdCard variant="card" /></View> : null}
          </Fragment>
        ))}
        <View style={styles.footer}>
          <Icon3D name="star" size={20} />
          <Text style={{ color: theme.textMuted }}>Earn stars to unlock new levels</Text>
        </View>
      </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: spacing.lg, gap: spacing.md },
  row: { flexDirection: 'row', gap: spacing.md },
  cell: { flex: 1 },
  card: { borderRadius: radius.lg, padding: spacing.md, minHeight: 140, justifyContent: 'space-between', borderBottomWidth: 6, borderBottomColor: 'rgba(0,0,0,0.25)', overflow: 'hidden' },
  emoji: { fontSize: 44 },
  starRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  name: { color: '#FFFFFF', fontSize: 16, fontWeight: '900' },
  meta: { color: '#FFFFFF', opacity: 0.9, fontWeight: '700' },
  adWrap: { width: '100%' },
});
