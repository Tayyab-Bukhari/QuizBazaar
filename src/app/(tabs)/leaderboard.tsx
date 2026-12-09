import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { NativeAdCard } from '@/ads/NativeAdCard';
import { useAuth } from '@/auth/AuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useProfile } from '@/auth/ProfileContext';
import { Avatar } from '@/components/Avatar';
import { EmptyState } from '@/components/EmptyState';
import { OfflineNotice, Skeleton } from '@/components/Feedback';
import { Header } from '@/components/Header';
import { Card, Screen } from '@/components/ui';
import { loadCommunity, type BoardEntry, type BoardKind, type Community } from '@/services/leaderboardService';
import { withAccountWrite } from '@/services/accountDeletionGuard';
import { useNotifications } from '@/game/NotificationContext';
import { radius, spacing, useTheme } from '@/theme';

type Item = { kind: 'row'; rank: number; entry: BoardEntry } | { kind: 'ad'; key: string };
const TAB_LABEL: Record<BoardKind, string> = { day: 'Daily', week: 'Weekly', all: 'All Time' };
const AD_AFTER = 3; // ad after the 3rd listed player
/** Tree layout at the top: 1 player, then 2, then 3. Everyone after them is a vertical list. */
const TREE_ROWS = [1, 2, 3];
const TREE_SIZE = TREE_ROWS.reduce((a, b) => a + b, 0);
const AVATAR_BY_ROW = [76, 60, 52];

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
  const tree = data?.entries.slice(0, TREE_SIZE) ?? [];
  data?.entries.slice(TREE_SIZE).forEach((entry, i) => {
    items.push({ kind: 'row', rank: TREE_SIZE + i + 1, entry });
    if (i + 1 === AD_AFTER) items.push({ kind: 'ad', key: 'native-ad' });
  });
  const meOutside = data?.me && data.me.rank > data.entries.length ? data.me : null;

  return (
    <Screen>
      <Header title="Ranks" showBack={false} />
      <View style={[styles.tabs, { backgroundColor: theme.secondary }]}>
        {(['day', 'week', 'all'] as const).map((k) => (
          <Pressable
            key={k}
            onPress={() => switchTab(k)}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === k }}
            style={[styles.tab, tab === k && { backgroundColor: 'rgba(255,255,255,0.28)' }]}
          >
            <Text style={styles.tabText}>{TAB_LABEL[k]}</Text>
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
            <View>
              {data?.me ? (
                <Text style={[styles.summary, { color: theme.textMuted }]}>
                  Your rank: <Text style={{ color: theme.primary, fontWeight: '900' }}>#{data.me.rank}</Text> · {data.me.score} pts
                </Text>
              ) : null}
              <Tree entries={tree} myUid={uid} myPhoto={profile.photo} />
            </View>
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

/** Top players as a tree: 1 on top, then 2, then 3. */
function Tree({ entries, myUid, myPhoto }: { entries: BoardEntry[]; myUid: string; myPhoto: string | null }) {
  if (entries.length === 0) return null;
  return (
    <View style={styles.tree}>
      {TREE_ROWS.map((count, r) => {
        const start = TREE_ROWS.slice(0, r).reduce((a, b) => a + b, 0);
        const row = entries.slice(start, start + count);
        if (row.length === 0) return null;
        return (
          <View key={r} style={styles.treeRow}>
            {row.map((e, i) => (
              <TreeNode
                key={e.uid}
                entry={e}
                rank={start + i + 1}
                size={AVATAR_BY_ROW[r]}
                me={e.uid === myUid}
                photo={e.uid === myUid ? myPhoto : null}
              />
            ))}
          </View>
        );
      })}
    </View>
  );
}

function TreeNode({ entry, rank, size, me, photo }: { entry: BoardEntry; rank: number; size: number; me: boolean; photo: string | null }) {
  const theme = useTheme();
  const ring = rank === 1 ? theme.gold : rank <= 3 ? theme.primary : theme.secondary;
  return (
    <Animated.View entering={ZoomIn.delay(rank * 80).springify()} style={styles.node}>
      {rank === 1 ? <Text style={styles.crown}>👑</Text> : null}
      <View style={[styles.ring, { borderColor: me ? theme.text : ring, width: size + 10, height: size + 10, borderRadius: size }]}>
        <Avatar name={entry.name} photo={photo} size={size} />
        <View style={[styles.badge, { backgroundColor: ring }]}>
          <Text style={styles.badgeText}>{rank}</Text>
        </View>
      </View>
      <Text style={{ color: theme.text, fontWeight: '800', maxWidth: 100 }} numberOfLines={1}>{me ? 'You' : entry.name}</Text>
      <Text style={{ color: theme.primary, fontWeight: '900' }}>{entry.score}</Text>
    </Animated.View>
  );
}

function Row({ rank, entry, me, photo, pinned }: { rank: number; entry: BoardEntry; me: boolean; photo: string | null; pinned?: boolean }) {
  const theme = useTheme();
  return (
    <Card style={[styles.row, me && { borderColor: theme.primary, borderWidth: 2 }, pinned && { marginTop: spacing.sm }]}>
      <View style={styles.rank}>
        <Text style={{ color: theme.textMuted, fontWeight: '900', fontSize: 18 }}>#{rank}</Text>
      </View>
      <Avatar name={entry.name} photo={photo} size={40} />
      <View style={styles.flex}>
        <Text style={{ color: theme.text, fontWeight: '800' }} numberOfLines={1}>{me ? `${entry.name} (You)` : entry.name}</Text>
      </View>
      <Text style={{ color: theme.primary, fontWeight: '900', fontSize: 18 }}>{entry.score}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', borderRadius: radius.pill, padding: 4, marginBottom: spacing.sm },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: radius.pill },
  tabText: { color: '#FFFFFF', fontWeight: '800' },
  list: { gap: spacing.sm, paddingBottom: spacing.lg },
  summary: { textAlign: 'center', fontWeight: '700', marginBottom: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
  rank: { width: 44, alignItems: 'center', justifyContent: 'center' },
  tree: { gap: spacing.md, marginBottom: spacing.md, alignItems: 'center' },
  treeRow: { flexDirection: 'row', justifyContent: 'center', gap: spacing.lg },
  node: { alignItems: 'center', gap: 2, minWidth: 90 },
  crown: { fontSize: 26, marginBottom: -6 },
  ring: { borderWidth: 4, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', bottom: -8, minWidth: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#FFFFFF' },
  badgeText: { color: '#FFFFFF', fontWeight: '900', fontSize: 13 },
});
