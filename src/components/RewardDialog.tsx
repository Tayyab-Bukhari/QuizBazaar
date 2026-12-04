import { Modal, StyleSheet, Text } from 'react-native';
import Animated, { FadeIn, FadeInDown, ZoomIn } from 'react-native-reanimated';
import { Icon3D } from '@/components/Icon3D';
import { Confetti, Floating } from '@/components/Motion';
import { Button } from '@/components/ui';
import { radius, spacing, useTheme } from '@/theme';

/** Animated "you got coins" celebration, shown after claiming a reward. */
export function RewardDialog({ visible, coins, onClose }: { visible: boolean; coins: number; onClose: () => void }) {
  const theme = useTheme();
  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <Animated.View entering={FadeIn} style={styles.backdrop} accessibilityViewIsModal>
        <Confetti />
        <Animated.View
          entering={ZoomIn.springify().damping(12)}
          style={[styles.dialog, { backgroundColor: theme.surface, borderColor: theme.gold }]}
        >
          <Floating amplitude={8}>
            <Icon3D name="gift" size={120} />
          </Floating>
          <Text style={[styles.title, { color: theme.text }]}>Yay! 🎉</Text>
          <Text style={{ color: theme.textMuted, fontSize: 15 }}>Your daily reward is here</Text>
          <Animated.View entering={ZoomIn.delay(350).springify()} style={[styles.pill, { borderColor: theme.gold, backgroundColor: theme.background }]}>
            <Icon3D name="coin" size={40} />
            <Text style={[styles.amount, { color: theme.text }]}>+{coins}</Text>
          </Animated.View>
          <Animated.View entering={FadeInDown.delay(600)} style={styles.btn}>
            <Button label="Awesome!" onPress={onClose} />
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  dialog: { width: '100%', maxWidth: 380, borderRadius: radius.lg, borderWidth: 3, borderBottomWidth: 7, padding: spacing.lg, alignItems: 'center', gap: spacing.sm },
  title: { fontSize: 30, fontWeight: '900' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderRadius: radius.pill, borderWidth: 2, paddingHorizontal: spacing.lg, paddingVertical: spacing.xs, marginTop: spacing.xs },
  amount: { fontSize: 36, fontWeight: '900' },
  btn: { alignSelf: 'stretch', marginTop: spacing.sm },
});
