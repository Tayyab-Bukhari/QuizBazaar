import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeIn,
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '@/components/Avatar';
import { Icon3D } from '@/components/Icon3D';
import { Button } from '@/components/ui';
import { BOARD_SIZE, type Board, type BoardEntry, type BoardKind, type Boards } from '@/services/leaderboardService';
import { radius, spacing, useTheme } from '@/theme';

const TAB_LABEL: Record<BoardKind, string> = { day: 'Daily', week: 'Weekly', all: 'All Time' };
const ROW_H = 58;
const PODIUM_ROWS = 3;
const ROW_SLOTS = BOARD_SIZE - PODIUM_ROWS;
/** Delay before the "after" order animates in, so the player first sees where they stood. */
const REVEAL_MS = 1100;

interface Props {
  visible: boolean;
  boards: Boards | null;
  myUid: string;
  myPhoto: string | null;
  onClose: () => void;
}

/** Pop-up shown after a game: the leaderboard animates from the old order to the new one. */
export function LeaderboardPopup({ visible, boards, myUid, myPhoto, onClose }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<BoardKind>('day');

  if (!boards) return null;
  const board = boards[tab];

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={[styles.screen, { backgroundColor: theme.secondary, paddingTop: insets.top + spacing.sm }]} accessibilityViewIsModal>
        <View style={styles.header}>
          <Text style={styles.title}>Leaderboard</Text>
          <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close leaderboard" style={styles.close}>
            <Text style={styles.closeText}>✕</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + spacing.lg }} showsVerticalScrollIndicator={false}>
          {/* key = tab so switching tabs replays the animation for that board */}
          <BoardView key={tab} board={board} myUid={myUid} myPhoto={myPhoto} kind={tab} />

          <View style={[styles.card, { backgroundColor: theme.surface }]}>
            <View style={[styles.tabs, { backgroundColor: theme.secondary }]}>
              {(['day', 'week', 'all'] as const).map((k) => (
                <Pressable
                  key={k}
                  onPress={() => setTab(k)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: tab === k }}
                  style={[styles.tab, tab === k && { backgroundColor: 'rgba(255,255,255,0.25)' }]}
                >
                  <Text style={styles.tabText}>{TAB_LABEL[k]}</Text>
                </Pressable>
              ))}
            </View>
            <Rows key={`rows-${tab}`} board={board} myUid={myUid} myPhoto={myPhoto} />
            <View style={styles.cta}>
              <Button label="Continue" onPress={onClose} />
            </View>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

/** Reveal phase shared by the podium and the rows: first the old order, then the new one. */
function useReveal() {
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setRevealed(true), REVEAL_MS);
    return () => clearTimeout(t);
  }, []);
  return revealed;
}

function BoardView({ board, myUid, myPhoto, kind }: { board: Board; myUid: string; myPhoto: string | null; kind: BoardKind }) {
  const theme = useTheme();
  const revealed = useReveal();
  const list = revealed ? board.after : board.before;
  const top = list.slice(0, PODIUM_ROWS);
  // Podium order: 2nd | 1st | 3rd
  const slots = [top[1], top[0], top[2]];
  const rank = (e: BoardEntry) => list.findIndex((x) => x.uid === e.uid) + 1;

  const movedUp = board.rankAfter < board.rankBefore;
  const passed = movedUp ? board.before[board.rankAfter - 1] : undefined; // who used to sit where I am now
  const passedName = passed && passed.uid !== myUid ? passed.name : null;
  const places = board.rankBefore - board.rankAfter;

  return (
    <View style={styles.boardView}>
      <View style={styles.podium}>
        {slots.map((e, i) =>
          e ? (
            <PodiumSlot key={`${e.uid}-${rank(e)}`} entry={e} rank={rank(e)} first={i === 1} me={e.uid === myUid} photo={e.uid === myUid ? myPhoto : null} />
          ) : (
            <View key={`empty-${i}`} style={styles.slot} />
          ),
        )}
      </View>

      <View style={styles.bannerBox}>
        {revealed ? (
          <Animated.View
            entering={ZoomIn.springify().damping(11)}
            style={[styles.banner, { backgroundColor: movedUp ? theme.gold : 'rgba(255,255,255,0.2)' }]}
          >
            <Text style={[styles.bannerText, { color: movedUp ? '#2B1B0E' : '#FFFFFF' }]}>
              {movedUp
                ? `🚀 +${places} ${places === 1 ? 'place' : 'places'}! #${board.rankBefore} → #${board.rankAfter}${passedName ? ` · passed ${passedName}` : ''}`
                : `Your rank: #${board.rankAfter} ${kind === 'week' ? 'in 7 days' : kind === 'day' ? 'in 24h' : 'overall'}`}
            </Text>
          </Animated.View>
        ) : (
          <Text style={styles.bannerHint}>Your rank: #{board.rankBefore}</Text>
        )}
      </View>
    </View>
  );
}

function PodiumSlot({ entry, rank, first, me, photo }: { entry: BoardEntry; rank: number; first: boolean; me: boolean; photo: string | null }) {
  const theme = useTheme();
  const size = first ? 84 : 64;
  const ring = rank === 1 ? theme.gold : rank === 2 ? '#8FD3F4' : '#4ADE80';
  return (
    <Animated.View entering={ZoomIn.delay(rank * 90).springify()} style={[styles.slot, first && { marginBottom: spacing.md }]}>
      {rank === 1 ? <Text style={styles.crown}>👑</Text> : null}
      <View style={[styles.ring, { borderColor: ring, width: size + 8, height: size + 8, borderRadius: size }]}>
        <Avatar name={entry.name} photo={photo} size={size} />
        <View style={[styles.badge, { backgroundColor: ring }]}>
          <Text style={styles.badgeText}>{rank}</Text>
        </View>
      </View>
      <Text style={styles.podName} numberOfLines={1}>{me ? 'You' : entry.name}</Text>
      <Text style={[styles.podScore, { color: ring }]}>{entry.score}</Text>
    </Animated.View>
  );
}

interface RowModel {
  entry: BoardEntry;
  scoreBefore: number;
  scoreAfter: number;
  /** Index in the before / after top list (BOARD_SIZE when absent). */
  from: number;
  to: number;
}

function Rows({ board, myUid, myPhoto }: { board: Board; myUid: string; myPhoto: string | null }) {
  const theme = useTheme();
  const revealed = useReveal();

  const rows = useMemo<RowModel[]>(() => {
    const ids = new Map<string, RowModel>();
    board.before.forEach((e, i) => ids.set(e.uid, { entry: e, scoreBefore: e.score, scoreAfter: e.score, from: i, to: BOARD_SIZE }));
    board.after.forEach((e, i) => {
      const prev = ids.get(e.uid);
      ids.set(e.uid, prev ? { ...prev, entry: e, scoreAfter: e.score, to: i } : { entry: e, scoreBefore: e.score, scoreAfter: e.score, from: BOARD_SIZE, to: i });
    });
    return [...ids.values()];
  }, [board]);

  // A player outside the visible top list still gets a pinned row so they see their own rank.
  const meInList = rows.some((r) => r.entry.uid === myUid);

  return (
    <View>
      <View style={{ height: ROW_SLOTS * ROW_H }}>
        {rows.map((r) => (
          <AnimatedRow key={r.entry.uid} row={r} revealed={revealed} me={r.entry.uid === myUid} photo={r.entry.uid === myUid ? myPhoto : null} />
        ))}
      </View>
      {!meInList ? (
        <View style={[styles.row, styles.pinned, { borderColor: theme.primary, backgroundColor: theme.background }]}>
          <RankStar value={revealed ? board.rankAfter : board.rankBefore} />
          <Avatar name="You" photo={myPhoto} size={40} />
          <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>You</Text>
          <Text style={[styles.score, { color: theme.secondary }]}>{revealed ? board.scoreAfter : board.scoreBefore}</Text>
        </View>
      ) : null}
    </View>
  );
}

const slotY = (index: number) => (Math.min(Math.max(index, PODIUM_ROWS), BOARD_SIZE) - PODIUM_ROWS) * ROW_H;
const slotVisible = (index: number) => (index >= PODIUM_ROWS && index < BOARD_SIZE ? 1 : 0);

function AnimatedRow({ row, revealed, me, photo }: { row: RowModel; revealed: boolean; me: boolean; photo: string | null }) {
  const theme = useTheme();
  const y = useSharedValue(slotY(row.from));
  const opacity = useSharedValue(slotVisible(row.from));
  const lift = useSharedValue(0);

  useEffect(() => {
    if (!revealed) return;
    y.set(withSpring(slotY(row.to), { damping: 14, stiffness: 120 }));
    opacity.set(withTiming(slotVisible(row.to), { duration: 350 }));
    // The player's own row pops while it climbs.
    if (me && row.to < row.from) lift.set(withSequence(withTiming(1, { duration: 250 }), withDelay(700, withTiming(0, { duration: 300 }))));
  }, [revealed, row.to, row.from, me, y, opacity, lift]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ translateY: y.get() }, { scale: 1 + lift.get() * 0.04 }],
    zIndex: lift.get() > 0 ? 2 : 0,
  }));

  const shown = revealed ? row.to : row.from;
  return (
    <Animated.View
      style={[
        styles.row,
        styles.abs,
        style,
        { borderBottomColor: theme.border },
        me && { backgroundColor: theme.background, borderColor: theme.primary, borderWidth: 2, borderRadius: radius.md },
      ]}
    >
      <RankStar value={shown + 1} />
      <Avatar name={row.entry.name} photo={photo} size={40} />
      <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>{me ? 'You' : row.entry.name}</Text>
      <Text style={[styles.score, { color: theme.secondary }]}>{revealed ? row.scoreAfter : row.scoreBefore}</Text>
    </Animated.View>
  );
}

function RankStar({ value }: { value: number }) {
  const theme = useTheme();
  return (
    <View style={styles.star}>
      <Icon3D name="star" size={34} />
      <Animated.Text key={value} entering={FadeIn.duration(250)} style={[styles.starText, { color: theme.text }]}>{value}</Animated.Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.md, paddingBottom: spacing.sm },
  title: { color: '#FFFFFF', fontSize: 24, fontWeight: '900' },
  close: { position: 'absolute', right: spacing.md, width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  closeText: { color: '#FFFFFF', fontSize: 18, fontWeight: '900' },
  boardView: { paddingHorizontal: spacing.md, paddingTop: spacing.lg },
  podium: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: spacing.sm, minHeight: 190 },
  slot: { flex: 1, alignItems: 'center', gap: 2 },
  crown: { fontSize: 28, marginBottom: -4 },
  ring: { borderWidth: 4, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', bottom: -10, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#FFFFFF' },
  badgeText: { color: '#FFFFFF', fontWeight: '900', fontSize: 12 },
  podName: { color: '#FFFFFF', fontWeight: '800', fontSize: 14, marginTop: spacing.sm },
  podScore: { fontWeight: '900', fontSize: 18 },
  bannerBox: { minHeight: 50, alignItems: 'center', justifyContent: 'center', marginTop: spacing.sm },
  banner: { borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 8 },
  bannerText: { fontWeight: '900', fontSize: 14, textAlign: 'center' },
  bannerHint: { color: 'rgba(255,255,255,0.85)', fontWeight: '800' },
  card: { marginHorizontal: spacing.md, marginTop: spacing.sm, borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm },
  tabs: { flexDirection: 'row', borderRadius: radius.pill, padding: 4 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: radius.pill },
  tabText: { color: '#FFFFFF', fontWeight: '800' },
  row: { height: ROW_H, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.xs, borderBottomWidth: StyleSheet.hairlineWidth },
  abs: { position: 'absolute', left: 0, right: 0, top: 0 },
  pinned: { borderWidth: 2, borderRadius: radius.md, marginTop: spacing.xs },
  star: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  starText: { position: 'absolute', fontWeight: '900', fontSize: 13 },
  name: { flex: 1, fontWeight: '800', fontSize: 16 },
  score: { fontWeight: '900', fontSize: 18 },
  cta: { marginTop: spacing.sm },
});
