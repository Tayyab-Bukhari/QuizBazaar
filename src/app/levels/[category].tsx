import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { BannerSlot } from '@/ads/BannerSlot';
import { Header } from '@/components/Header';
import { Icon3D } from '@/components/Icon3D';
import { Card, Screen, Stars } from '@/components/ui';
import { OfflineNotice, Skeleton } from '@/components/Feedback';
import { questionsForLevel } from '@/game/constants';
import { useCatalog } from '@/game/CatalogContext';
import { getProgress, useGame } from '@/game/GameContext';
import { spacing, useTheme } from '@/theme';

export default function Levels() {
  const { category } = useLocalSearchParams<{ category: string }>();
  const router = useRouter();
  const theme = useTheme();
  const { state } = useGame();
  const { status, getCategory, reload } = useCatalog();
  const cat = getCategory(category ?? '');
  if (status === 'loading') {
    return (
      <Screen>
        <Header title="Levels" />
        <View style={styles.list}>{[0, 1, 2].map((i) => <Skeleton key={i} height={80} radius={16} />)}</View>
      </Screen>
    );
  }
  if (status === 'error') return <Screen><Header title="Levels" /><OfflineNotice onRetry={reload} /></Screen>;
  if (!cat) return <Redirect href="/categories" />;

  const progress = getProgress(state, cat.id);

  return (
    <Screen bottom={<BannerSlot />}>
      <Header title={`${cat.icon} ${cat.name}`} />
      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        {Array.from({ length: cat.totalLevels }, (_, i) => i + 1).map((level) => {
          const locked = level > progress.unlocked;
          return (
            <Pressable
              key={level}
              disabled={locked}
              accessibilityRole="button"
              accessibilityState={{ disabled: locked }}
              onPress={() =>
                router.push({ pathname: '/quiz', params: { category: cat.id, level: String(level) } })
              }
            >
              <Card style={[styles.level, locked && { opacity: 0.55 }]}>
                <View style={[styles.badge, { backgroundColor: locked ? theme.border : cat.color }]}>
                  {locked ? <Icon3D name="lock" size={34} /> : <Text style={styles.badgeText}>{level}</Text>}
                </View>
                <View style={styles.flex}>
                  <Text style={[styles.name, { color: theme.text }]}>Level {level}</Text>
                  <Text style={{ color: theme.textMuted }}>{locked ? 'Complete the previous level' : `${questionsForLevel(level)} questions · 3 lives`}</Text>
                </View>
                <Stars count={progress.stars[level - 1] ?? 0} size={22} />
              </Card>
            </Pressable>
          );
        })}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm, paddingBottom: spacing.lg },
  level: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
  badge: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#FFFFFF', fontSize: 20, fontWeight: '900' },
  name: { fontSize: 18, fontWeight: '800' },
});
