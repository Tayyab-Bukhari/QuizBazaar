import { Modal, StyleSheet, Text } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeIn, FadeInDown, ZoomIn } from 'react-native-reanimated';
import { Icon3D } from '@/components/Icon3D';
import { CoinsFlyAway } from '@/components/CoinsFlyAway';
import { Button } from '@/components/ui';
import { useGame } from '@/game/GameContext';
import { radius, spacing, useTheme } from '@/theme';

/** Friendly "we missed you" pop-up shown when coins were taken for not playing for 24 hours. */
export function DecayDialog() {
  const theme = useTheme();
  const router = useRouter();
  const { state, dismissDecay } = useGame();
  const n = state.decayNotice;
  const close = dismissDecay;
  const coinsAfter = state.coins;
  return (
    <Modal visible={!!n} transparent animationType="none" statusBarTranslucent onRequestClose={close}>
      {n ? (
        <Animated.View entering={FadeIn} style={styles.backdrop} accessibilityViewIsModal>
          <Animated.View
            entering={ZoomIn.springify().damping(12)}
            style={[styles.dialog, { backgroundColor: theme.surface, borderColor: theme.danger }]}
          >
            <CoinsFlyAway before={coinsAfter + n.amount} after={coinsAfter} />
            <Text style={[styles.title, { color: theme.text }]}>We missed you!</Text>
            <Text style={{ color: theme.textMuted, fontSize: 15, textAlign: 'center' }}>
              You did not play for {n.days === 1 ? '24 hours' : `${n.days} days`}, some of your coins flew away:
            </Text>
            <Animated.View entering={ZoomIn.delay(900).springify()} style={[styles.pill, { borderColor: theme.danger, backgroundColor: theme.background }]}>
              <Icon3D name="coin" size={36} />
              <Text style={[styles.amount, { color: theme.danger }]}>-{n.amount}</Text>
            </Animated.View>
            <Text style={{ color: theme.textMuted, textAlign: 'center' }}>Play a game every day to keep your coins safe.</Text>
            <Animated.View entering={FadeInDown.delay(500)} style={styles.btn}>
              <Button label="Play now 🚀" onPress={() => { close(); router.push('/categories'); }} />
              <Button label="Later" variant="ghost" onPress={close} />
            </Animated.View>
          </Animated.View>
        </Animated.View>
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  dialog: { width: '100%', maxWidth: 380, borderRadius: radius.lg, borderWidth: 3, borderBottomWidth: 7, padding: spacing.lg, alignItems: 'center', gap: spacing.sm },
  title: { fontSize: 28, fontWeight: '900' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderRadius: radius.pill, borderWidth: 2, paddingHorizontal: spacing.lg, paddingVertical: spacing.xs },
  amount: { fontSize: 34, fontWeight: '900' },
  btn: { alignSelf: 'stretch', marginTop: spacing.sm, gap: spacing.xs },
});
