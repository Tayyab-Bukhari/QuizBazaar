import { Fragment, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import Animated, {
  Easing, FadeInDown, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming,
} from 'react-native-reanimated';
import { Header } from '@/components/Header';
import { OfflineNotice, Skeleton } from '@/components/Feedback';
import { EmptyState } from '@/components/EmptyState';
import { Icon3D } from '@/components/Icon3D';
import { Screen } from '@/components/ui';
import { useGame, getProgress } from '@/game/GameContext';
import { useCatalog } from '@/game/CatalogContext';
import type { Category } from '@/game/types';
import { radius, spacing, useTheme } from '@/theme';

const LAYOUT_KEY = 'qb:categoriesLayout';
type Layout = 'grid' | 'list';

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

const RING = 3; // border thickness (dp)
const SPOKES = 8;

/**
 * Light that travels around the card's edge. A rotating "comet" (bright head + fading tail) sits under an inset fill,
 * so only the thin ring around the edge is visible. Pure views + a transform, so it needs no native module.
 */
function BorderRing({ w, h, color, index }: { w: number; h: number; color: string; index: number }) {
  const angle = useSharedValue(0);
  useEffect(() => {
    angle.set((index * 47) % 360);
    angle.set(withRepeat(withTiming(((index * 47) % 360) + 360, { duration: 3600, easing: Easing.linear }), -1));
  }, [angle, index]);
  const rotor = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle.get()}deg` }] }));
  if (w === 0 || h === 0) return null;
  const D = Math.ceil(Math.hypot(w, h)) * 2;
  return (
    <>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: color }]} />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.25)' }]} />
      <Animated.View
        pointerEvents="none"
        style={[{ position: 'absolute', width: D, height: D, left: (w - D) / 2, top: (h - D) / 2 }, rotor]}
      >
        {Array.from({ length: SPOKES }, (_, i) => (
          <View
            key={i}
            style={{ position: 'absolute', width: D, height: D, transform: [{ rotate: `${-i * 4}deg` }] }}
          >
            <View
              style={{
                position: 'absolute', left: D / 2 - 5, top: 0, width: 10, height: D / 2,
                backgroundColor: '#FFFFFF', opacity: i === 0 ? 1 : 0.85 - i * 0.1,
              }}
            />
          </View>
        ))}
      </Animated.View>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute', top: RING, left: RING, right: RING, bottom: 6,
          borderRadius: radius.lg - RING, backgroundColor: color,
        }}
      />
    </>
  );
}

/** Category tile: springy entrance, floating emoji, press squish and a periodic shine sweep. */
function CategoryCard({ category: c, total, index, list, onPress }: { category: Category; total: number; index: number; list: boolean; onPress: () => void }) {
  const press = useSharedValue(1);
  const float = useSharedValue(0);
  const shine = useSharedValue(-1);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const d = index * 260;
    float.set(withDelay(d, withRepeat(withSequence(
      withTiming(-6, { duration: 1100, easing: Easing.inOut(Easing.quad) }),
      withTiming(0, { duration: 1100, easing: Easing.inOut(Easing.quad) }),
    ), -1)));
    shine.set(withDelay(600 + d, withRepeat(withSequence(
      withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }),
      withTiming(-1, { duration: 0 }),
      withDelay(3200, withTiming(-1, { duration: 0 })),
    ), -1)));
  }, [index, float, shine]);

  const cardStyle = useAnimatedStyle(() => ({ transform: [{ scale: press.get() }] }));
  const emojiStyle = useAnimatedStyle(() => ({ transform: [{ translateY: float.get() }, { rotate: `${float.get() * -0.6}deg` }] }));
  const shineStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shine.get() * size.w }, { rotate: '20deg' }] }));

  return (
    <Animated.View entering={FadeInDown.delay(index * 80).springify().damping(12)} style={[list ? styles.cellList : styles.cell, cardStyle]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={c.name}
        onPress={onPress}
        onPressIn={() => press.set(withSpring(0.94, { damping: 15, stiffness: 300 }))}
        onPressOut={() => press.set(withSpring(1, { damping: 8, stiffness: 200 }))}
        onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
        style={[styles.card, list && styles.cardList]}
      >
        <BorderRing w={size.w} h={size.h} color={c.color} index={index} />
        <Animated.Text style={[styles.emoji, emojiStyle]}>{c.icon}</Animated.Text>
        <View style={[styles.info, list && styles.infoList]}>
          <Text style={[styles.name, list && styles.nameList]} numberOfLines={2}>{c.name}</Text>
          <View style={styles.starRow}>
            <Icon3D name="star" size={22} />
            <Text style={styles.meta}>{total}</Text>
          </View>
        </View>
        {list ? <Text style={styles.chevron}>›</Text> : null}
        <Animated.View pointerEvents="none" style={[styles.shine, shineStyle]} />
      </Pressable>
    </Animated.View>
  );
}

export default function Categories() {
  const router = useRouter();
  const { state } = useGame();
  const { status, categories, reload } = useCatalog();
  const theme = useTheme();
  const [layout, setLayout] = useState<Layout>('grid');
  const isList = layout === 'list';
  const rows = chunk(categories, 2);

  useEffect(() => {
    AsyncStorage.getItem(LAYOUT_KEY).then((v) => { if (v === 'list' || v === 'grid') setLayout(v); }).catch(() => undefined);
  }, []);
  const toggleLayout = () => {
    const next: Layout = isList ? 'grid' : 'list';
    setLayout(next);
    AsyncStorage.setItem(LAYOUT_KEY, next).catch(() => undefined);
  };

  const renderCard = (c: Category, i: number) => {
    const p = getProgress(state, c.id);
    const total = p.stars.reduce((a, b) => a + (b ?? 0), 0);
    return <CategoryCard key={`${layout}-${c.id}`} list={isList} category={c} total={total} index={i} onPress={() => router.push({ pathname: '/levels/[category]', params: { category: c.id } })} />;
  };

  return (
    <Screen>
      <Header
        title="Choose a category"
        showBack={false}
        right={
          categories.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isList ? 'Switch to grid view' : 'Switch to list view'}
              hitSlop={8}
              onPress={toggleLayout}
              style={[styles.toggle, { backgroundColor: theme.surface, borderColor: theme.border }]}
            >
              <Text style={{ color: theme.text, fontSize: 20, fontWeight: '900' }}>{isList ? '▦' : '☰'}</Text>
            </Pressable>
          ) : null
        }
      />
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
        {isList
          ? categories.map((c, i) => renderCard(c, i))
          : rows.map((row, r) => (
              <Fragment key={r}>
                <View style={styles.row}>{row.map((c, i) => renderCard(c, r * 2 + i))}</View>
              </Fragment>
            ))}
      </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: spacing.lg, gap: spacing.md },
  row: { flexDirection: 'row', gap: spacing.md },
  cell: { flex: 1 },
  card: { flex: 1, borderRadius: radius.lg, padding: spacing.md, minHeight: 140, justifyContent: 'space-between', paddingBottom: spacing.md + 6, overflow: 'hidden' },
  toggle: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  cellList: { width: '100%' },
  cardList: { flex: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', minHeight: 84, gap: spacing.md, paddingVertical: spacing.sm },
  infoList: { flex: 1 },
  nameList: { minHeight: 0 },
  chevron: { color: '#FFFFFF', fontSize: 34, fontWeight: '900', opacity: 0.9 },
  emoji: { fontSize: 44 },
  starRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  info: { gap: 4 },
  shine: { position: 'absolute', top: -20, bottom: -20, left: 0, width: 36, backgroundColor: 'rgba(255,255,255,0.22)' },
  name: { color: '#FFFFFF', fontSize: 16, fontWeight: '900', minHeight: 40 },
  meta: { color: '#FFFFFF', opacity: 0.9, fontWeight: '700' },
});
