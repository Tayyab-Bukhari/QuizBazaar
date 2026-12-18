import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { NativeAdCard } from '@/ads/NativeAdCard';
import { useAuth } from '@/auth/AuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useProfile } from '@/auth/ProfileContext';
import { Avatar } from '@/components/Avatar';
import { EmptyState } from '@/components/EmptyState';
import { OfflineNotice, Skeleton } from '@/components/Feedback';
import { Header } from '@/components/Header';
import { Screen } from '@/components/ui';
import { loadCommunity, type BoardEntry, type BoardKind, type Community } from '@/services/leaderboardService';
import { withAccountWrite } from '@/services/accountDeletionGuard';
import { useNotifications } from '@/game/NotificationContext';
import { radius, spacing, useTheme } from '@/theme';

type Item = { kind: 'row'; rank: number; entry: BoardEntry } | { kind: 'ad'; key: string };
const TAB_LABEL: Record<BoardKind, string> = { day: 'Daily', week: 'Weekly', all: 'All Time' };
const AD_AFTER = 3; // ad after the 3rd listed player
/** The top three stand on a podium; everyone after them is a vertical list. */
const PODIUM_SIZE = 3;
const MEDAL = { 1: '#F5B301', 2: '#B9C3CF', 3: '#D68A4A' } as const;

export default function Ranks() {
  const theme = useTheme();
  const router = useRouter();
  const { user } = useAuth();
  const { addNotification } = useNotifications();
  const profile = useProfile();
  const uid = user?.uid ?? '';
  const [tab, setTab] = useState<BoardKind>('day');
  const [data, setData] = useState<Community | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [refreshing, setRefreshing] = useState(false);
  const myRank = data?.me?.rank;
  const myScore = data?.me?.score;

  const [reloads, setReloads] = useState(0);

  // Fetch whenever the tab (or a retry) changes; state is only set after the request returns.
  useEffect(() => {
    if (!uid) return;
    let alive = true;
    loadCommunity(tab, uid).then(
      (c) => { if (alive) { setData(c); setStatus('ready'); } },
      () => { if (alive) setStatus('error'); },
    );
    return () => { alive = false; };
  }, [uid, tab, reloads]);

  useEffect(() => {
    if (!uid || myRank === undefined) return;
    let alive = true;
    const key = `quizbazaar:leaderboard-rank:v1:${uid}:${tab}`;
    AsyncStorage.getItem(key).then((raw) => {
      if (!alive) return;
      const previous = raw ? Number(raw) : NaN;
      if (Number.isFinite(previous) && previous !== myRank) {
        const direction = myRank < previous ? 'increased' : 'decreased';
        addNotification({ kind: 'leaderboard', title: `Leaderboard rank ${direction}`, message: `Your ${TAB_LABEL[tab].toLowerCase()} rank moved from #${previous} to #${myRank}.` }, `leaderboard-${tab}-${myRank}-${myScore}`);
      }
      void withAccountWrite(uid, () => AsyncStorage.setItem(key, String(myRank))).catch(() => undefined);
    }).catch(() => undefined);
    return () => { alive = false; };
  }, [uid, tab, myRank, myScore, addNotification]);

  // Coming back to this tab (e.g. after a game) refreshes the ranks.
  useFocusEffect(useCallback(() => { setReloads((n) => n + 1); }, []));

  const switchTab = (k: BoardKind) => {
    if (k === tab) return;
    setStatus('loading');
    setData(null);
    setTab(k);
  };
  const retry = () => { setStatus('loading'); setReloads((n) => n + 1); };

  const onRefresh = async () => {
    if (!uid) return;
    setRefreshing(true);
    try {
      setData(await loadCommunity(tab, uid));
      setStatus('ready');
    } catch {
      // keep showing the last data
    }
    setRefreshing(false);
  };

  const items: Item[] = [];
  const podium = data?.entries.slice(0, PODIUM_SIZE) ?? [];
  data?.entries.slice(PODIUM_SIZE).forEach((entry, i) => {
    items.push({ kind: 'row', rank: PODIUM_SIZE + i + 1, entry });
    if (i + 1 === AD_AFTER) items.push({ kind: 'ad', key: 'native-ad' });
  });
  const meOutside = data?.me && data.me.rank > data.entries.length ? data.me : null;

  return (
    <Screen>
      <Header title="Ranks" showBack={false} />
      <View style={[styles.tabs, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        {(['day', 'week', 'all'] as const).map((k) => (
          <Pressable
            key={k}
            onPress={() => switchTab(k)}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === k }}
            style={[styles.tab, tab === k && { backgroundColor: theme.secondary }]}
          >
            <Text style={[styles.tabText, { color: tab === k ? '#FFFFFF' : theme.textMuted }]}>{TAB_LABEL[k]}</Text>
          </Pressable>
        ))}
      </View>

      {status === 'error' ? (
        <OfflineNotice onRetry={retry} title="Could not load the ranks" message="Check your internet connection and try again." />
      ) : status === 'loading' && !data ? (
        <View style={styles.list}>{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} height={64} radius={radius.md} />)}</View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(it) => (it.kind === 'ad' ? it.key : it.entry.uid)}
          contentContainerStyle={[styles.list, data?.entries.length === 0 && { flexGrow: 1 }]}
          refreshing={refreshing}
          onRefresh={onRefresh}
          ListHeaderComponent={
            podium.length > 0 ? (
              <View style={[styles.hero, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                {data?.me ? (
                  <View style={styles.myRank}>
                    <Text style={[styles.myRankText, { color: theme.textMuted }]}>Your rank</Text>
                    <Text style={[styles.myRankValue, { color: theme.primary }]}>#{data.me.rank}</Text>
                    <Text style={[styles.myRankText, { color: theme.textMuted }]}>· {data.me.score} pts</Text>
                  </View>
                ) : null}
                <Podium entries={podium} myUid={uid} myPhoto={profile.photo} />
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            data && data.entries.length === 0 ? <EmptyState
              icon="trophy"
              title="No ranks yet"
              message={tab === 'day' ? 'Nobody has played in the last 24 hours. Be the first!' : tab === 'week' ? 'Nobody has played in the last 7 days. Be the first!' : 'Finish a level to get on the board!'}
              actionLabel="Play now"
              onAction={() => router.push('/categories')}
            /> : undefined
          }
          ListFooterComponent={meOutside ? <Row rank={meOutside.rank} entry={meOutside} me photo={profile.photo} pinned /> : undefined}
          renderItem={({ item }) =>
            item.kind === 'ad' ? (
              <NativeAdCard variant="row" />
            ) : (
              <Row rank={item.rank} entry={item.entry} me={item.entry.uid === uid} photo={item.entry.uid === uid ? profile.photo : null} />
            )
          }
        />
      )}
    </Screen>
  );
}

/** Top three on a podium: 2nd on the left, 1st in the middle (tallest), 3rd on the right. */
function Podium({ entries, myUid, myPhoto }: { entries: BoardEntry[]; myUid: string; myPhoto: string | null }) {
  const order = [1, 0, 2].filter((i) => entries[i]);
  return (
    <View style={styles.podium}>
      {order.map((i) => (
        <PodiumSpot
          key={entries[i].uid}
          entry={entries[i]}
          rank={i + 1}
          me={entries[i].uid === myUid}
          photo={entries[i].uid === myUid ? myPhoto : null}
        />
      ))}
    </View>
  );
}

function PodiumSpot({ entry, rank, me, photo }: { entry: BoardEntry; rank: 1 | 2 | 3 | number; me: boolean; photo: string | null }) {
  const theme = useTheme();
  const color = MEDAL[rank as 1 | 2 | 3];
  const size = rank === 1 ? 58 : 46;
  const height = rank === 1 ? 62 : rank === 2 ? 46 : 34;
  return (
    <Animated.View entering={FadeInUp.delay(rank * 110).springify().damping(14)} style={styles.spot}>
      {rank === 1 ? <Text style={styles.crown}>👑</Text> : <View style={styles.crownGap} />}
      <View style={[styles.ring, { borderColor: color, width: size + 10, height: size + 10, borderRadius: size }]}>
        <Avatar name={entry.name} photo={photo} size={size} />
      </View>
      <Text style={[styles.spotName, { color: theme.text }]} numberOfLines={1}>{me ? 'You' : entry.name}</Text>
      <View style={[styles.scorePill, { backgroundColor: theme.surface }]}>
        <Text style={[styles.scoreText, { color: theme.primary }]}>{entry.score}</Text>
      </View>
      <View style={[styles.block, { height, backgroundColor: color }]}>
        <Text style={[styles.blockText, { color: rank === 1 ? '#5A3C00' : '#2B2B2B' }]}>{rank}</Text>
      </View>
    </Animated.View>
  );
}

function Row({ rank, entry, me, photo, pinned }: { rank: number; entry: BoardEntry; me: boolean; photo: string | null; pinned?: boolean }) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.row,
        { backgroundColor: me ? theme.primary + '22' : theme.surface, borderColor: me ? theme.primary : theme.border },
        pinned && { marginTop: spacing.sm },
      ]}
    >
      <View style={[styles.rankCircle, { backgroundColor: me ? theme.primary : theme.secondary + '22' }]}>
        <Text style={{ color: me ? theme.primaryText : theme.secondary, fontWeight: '900', fontSize: rank > 99 ? 11 : 13 }}>{rank}</Text>
      </View>
      <Avatar name={entry.name} photo={photo} size={36} />
      <View style={styles.flex}>
        <Text style={{ color: theme.text, fontWeight: '800', fontSize: 15 }} numberOfLines={1}>{me ? `${entry.name} (You)` : entry.name}</Text>
      </View>
      <View style={styles.rowScore}>
        <Text style={{ color: theme.primary, fontWeight: '900', fontSize: 16 }}>{entry.score}</Text>
        <Text style={{ color: theme.textMuted, fontWeight: '700', fontSize: 11 }}>pts</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', borderRadius: radius.pill, padding: 4, marginBottom: spacing.md, borderWidth: 2, borderBottomWidth: 4 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 7, borderRadius: radius.pill },
  tabText: { fontWeight: '900', fontSize: 14 },
  list: { gap: spacing.sm, paddingBottom: spacing.lg },
  hero: { borderRadius: radius.md, borderWidth: 1.5, paddingTop: spacing.sm, paddingHorizontal: spacing.md, marginBottom: spacing.sm, overflow: 'hidden' },
  myRank: { flexDirection: 'row', alignSelf: 'center', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 2, borderRadius: radius.pill },
  myRankText: { fontWeight: '700', fontSize: 12 },
  myRankValue: { fontWeight: '900', fontSize: 15 },
  podium: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: spacing.sm, marginTop: 2 },
  spot: { flex: 1, alignItems: 'center', gap: 4 },
  crown: { fontSize: 20, marginBottom: -6 },
  crownGap: { height: 14 },
  ring: { borderWidth: 3, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.12)' },
  spotName: { fontWeight: '800', fontSize: 13, maxWidth: 100, marginTop: 2 },
  scorePill: { paddingHorizontal: 8, paddingVertical: 1, borderRadius: radius.pill },
  scoreText: { fontWeight: '900', fontSize: 13 },
  block: { alignSelf: 'stretch', borderTopLeftRadius: 10, borderTopRightRadius: 10, alignItems: 'center', justifyContent: 'center', marginTop: 3 },
  blockText: { fontSize: 20, fontWeight: '900' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm + 2, paddingVertical: 6, paddingHorizontal: spacing.sm + 4, borderRadius: radius.md, borderWidth: 2, borderBottomWidth: 4 },
  flex: { flex: 1 },
  rankCircle: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  rowScore: { alignItems: 'flex-end' },
});
