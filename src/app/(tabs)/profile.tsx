import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/auth/AuthContext';
import { Header } from '@/components/Header';
import { Button, Card, Screen } from '@/components/ui';
import { useGame } from '@/game/GameContext';
import { radius, spacing, useTheme } from '@/theme';

export default function Profile() {
  const theme = useTheme();
  const router = useRouter();
  const { user, logOut } = useAuth();
  const { state } = useGame();

  const name = user?.displayName?.trim() || 'Player';
  const stars = Object.values(state.progress).reduce(
    (sum, p) => sum + (p?.stars.reduce((a, b) => a + (b ?? 0), 0) ?? 0),
    0,
  );
  const best = state.scores[0]?.score ?? 0;

  const confirmLogout = () =>
    Alert.alert('Log out?', 'Your progress is saved to your account.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: () => { void logOut(); } },
    ]);

  return (
    <Screen>
      <Header title="Profile" showBack={false} />
      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        <Card style={styles.top}>
          <View style={[styles.avatar, { backgroundColor: theme.primary }]}>
            <Text style={[styles.avatarText, { color: theme.primaryText }]}>{name.charAt(0).toUpperCase()}</Text>
          </View>
          <Text style={[styles.name, { color: theme.text }]}>{name}</Text>
          <Text style={{ color: theme.textMuted }}>{user?.email}</Text>
        </Card>

        <View style={styles.stats}>
          <Stat label="Coins" value={`🪙 ${state.coins}`} />
          <Stat label="Levels won" value={String(state.levelsCompleted)} />
        </View>
        <View style={styles.stats}>
          <Stat label="Stars" value={`⭐ ${stars}`} />
          <Stat label="Best score" value={String(best)} />
        </View>

        <Button label="⚙️  Settings" variant="secondary" onPress={() => router.push('/settings')} />
        <Button label="Log out" variant="ghost" onPress={confirmLogout} />
      </ScrollView>
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  const theme = useTheme();
  return (
    <Card style={styles.stat}>
      <Text style={{ color: theme.textMuted, fontWeight: '700' }}>{label}</Text>
      <Text style={{ color: theme.text, fontSize: 22, fontWeight: '900' }}>{value}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md, paddingBottom: spacing.lg },
  top: { alignItems: 'center', gap: 4 },
  avatar: { width: 80, height: 80, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm },
  avatarText: { fontSize: 36, fontWeight: '900' },
  name: { fontSize: 22, fontWeight: '900' },
  stats: { flexDirection: 'row', gap: spacing.md },
  stat: { flex: 1, gap: 4 },
});
