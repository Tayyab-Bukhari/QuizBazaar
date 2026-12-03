import { Alert, StyleSheet, Switch, Text, View } from 'react-native';
import { useAds } from '@/ads/AdsProvider';
import { Header } from '@/components/Header';
import { Button, Card, Screen } from '@/components/ui';
import { useGame } from '@/game/GameContext';
import { spacing, useTheme } from '@/theme';

export default function Settings() {
  const theme = useTheme();
  const { state, setSound, resetProgress } = useGame();
  const { showPrivacyOptions, adsSettled } = useAds();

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

  return (
    <Screen>
      <Header title="Settings" />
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
      </View>

      <Card style={styles.about}>
        <Text style={[styles.label, { color: theme.text }]}>About</Text>
        <Text style={{ color: theme.textMuted }}>
          QuizBazaar v1.0.0{'\n'}Progress is stored on this device only. Ads are provided by Google AdMob.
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
