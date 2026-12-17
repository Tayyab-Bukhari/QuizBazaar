import { useEffect } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Header } from '@/components/Header';
import { Card, Screen } from '@/components/ui';
import { useNotifications, type GameNotification } from '@/game/NotificationContext';
import { spacing, useTheme } from '@/theme';

const ICON: Record<GameNotification['kind'], string> = { reward: '🎁', decay: '🪙', rank: '🏅', leaderboard: '🏆', general: '🔔' };
const ago = (timestamp: number) => {
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000));
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
};

export default function Notifications() {
  const theme = useTheme();
  const { notifications, markAllRead, clearNotifications } = useNotifications();
  useEffect(() => { markAllRead(); }, [markAllRead]);
  return (
    <Screen safeBottom>
      <Header title="Notifications" showBack />
      {notifications.length > 0 ? (
        <Pressable onPress={clearNotifications} accessibilityRole="button" style={styles.clear}><Text style={{ color: theme.primary, fontWeight: '800' }}>Clear all</Text></Pressable>
      ) : null}
      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<View style={styles.empty}><Text style={{ fontSize: 48 }}>🔔</Text><Text style={[styles.emptyTitle, { color: theme.text }]}>You’re all caught up</Text><Text style={{ color: theme.textMuted, textAlign: 'center' }}>Rewards, coin changes, and rank updates will show up here.</Text></View>}
        renderItem={({ item }) => <Card style={[styles.row, { backgroundColor: theme.surface }]}><Text style={styles.icon}>{ICON[item.kind]}</Text><View style={styles.content}><Text style={[styles.title, { color: theme.text }]}>{item.title}</Text><Text style={{ color: theme.textMuted }}>{item.message}</Text><Text style={[styles.time, { color: theme.textMuted }]}>{ago(item.createdAt)}</Text></View></Card>}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  clear: { alignSelf: 'flex-end', paddingVertical: spacing.xs },
  list: { gap: spacing.sm, paddingVertical: spacing.sm, flexGrow: 1 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  icon: { fontSize: 28 },
  content: { flex: 1, gap: 3 },
  title: { fontSize: 16, fontWeight: '900' },
  time: { fontSize: 12, marginTop: 3 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, padding: spacing.lg },
  emptyTitle: { fontSize: 20, fontWeight: '900' },
});
