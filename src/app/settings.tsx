import { Alert, StyleSheet, Switch, Text, View } from 'react-native';
import { useAds } from '@/ads/AdsProvider';
import { useAuth } from '@/auth/AuthContext';
import { Header } from '@/components/Header';
import { Button, Card, Screen } from '@/components/ui';
import { useGame } from '@/game/GameContext';
import { spacing, useTheme } from '@/theme';

export default function Settings() {
  const theme = useTheme();
  const { state, setSound, resetProgress } = useGame();
  const { showPrivacyOptions, adsSettled } = useAds();
  const { user, logOut } = useAuth();

  const openPrivacy = async () => {
    try {
      await showPrivacyOptions();
    } catch {
      Alert.alert('Privacy options', 'Privacy options are not available right now or not required in your region.');
    }
  };

  const confirmReset = () =>
    Alert.alert('Reset progress?', 'Coins, levels, stars and scores will be erased.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: resetProgress },
    ]);

  const confirmLogout = () =>
    Alert.alert('Log out?', 'Your progress is saved to your account.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: () => { void logOut(); } },
    ]);

  return (
    <Screen>
      <Header title="Settings" />
      <Card style={[styles.about, { marginBottom: spacing.md }]}>
        <Text style={[styles.label, { color: theme.text }]}>{user?.displayName ?? 'Account'}</Text>
        <Text style={{ color: theme.textMuted }}>{user?.email}</Text>
      </Card>
      <Card style={styles.row}>
        <Text style={[styles.label, { color: theme.text }]}>Sound & haptics</Text>
        <Switch
          value={state.soundOn}
          onValueChange={setSound}
          trackColor={{ true: theme.secondary }}
          accessibilityLabel="Sound and haptics"
        />
      </Card>

      <View style={styles.gap}>
        <Button label="Privacy options (ads consent)" variant="secondary" disabled={!adsSettled} onPress={openPrivacy} />
        <Button label="Reset progress" variant="ghost" onPress={confirmReset} />
        <Button label="Log out" variant="ghost" onPress={confirmLogout} />
      </View>

      <Card style={styles.about}>
        <Text style={[styles.label, { color: theme.text }]}>About</Text>
        <Text style={{ color: theme.textMuted }}>
          QuizBazaar v1.0.0{'\n'}Progress is saved to your account so you can pick up on any device. Ads are provided by Google AdMob.
        </Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontSize: 17, fontWeight: '800' },
  gap: { gap: spacing.sm, marginVertical: spacing.md },
  about: { gap: spacing.xs },
});
