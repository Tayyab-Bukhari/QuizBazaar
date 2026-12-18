import { Modal, StyleSheet, Text, View } from 'react-native';
import { Icon3D } from '@/components/Icon3D';
import { Button } from '@/components/ui';
import { type Achievement } from '@/game/achievements';
import { useGame } from '@/game/GameContext';
import { useNotifications } from '@/game/NotificationContext';
import { radius, spacing, useTheme } from '@/theme';

const fmt = (n: number) => n.toLocaleString('en-US');

export function BadgeDetailsDialog({ badge, onClose }: { badge: Achievement | null; onClose: () => void }) {
  const theme = useTheme();
  const { state } = useGame();
  const { notifications } = useNotifications();
  if (!badge) return null;

  const got = badge.unlocked(state);
  const current = Math.min(badge.current(state), badge.target);
  // The unlock time comes from the "Achievement unlocked" notification saved on this device.
  const when = notifications.find((n) => n.id === `achievement-${badge.id}`)?.createdAt;
  const date = when ? new Date(when).toLocaleString(undefined, { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.dialog, { backgroundColor: theme.surface, borderColor: got ? theme.gold : theme.border }]}>
          <View>
            <Icon3D name={badge.icon} size={96} style={{ opacity: got ? 1 : 0.3 }} />
            {!got ? <View style={styles.lock}><Icon3D name="lock" size={36} /></View> : null}
          </View>
          <Text style={[styles.title, { color: theme.text }]}>{badge.title}</Text>
          <View style={[styles.pill, { backgroundColor: got ? theme.gold : theme.border }]}>
            <Text style={{ color: got ? '#3A2A00' : theme.textMuted, fontWeight: '900' }}>{got ? 'Earned' : 'Locked'}</Text>
          </View>

          <View style={styles.block}>
            <Text style={[styles.label, { color: theme.textMuted }]}>How to get it</Text>
            <Text style={[styles.value, { color: theme.text }]}>{badge.description}</Text>
          </View>

          <View style={styles.block}>
            <Text style={[styles.label, { color: theme.textMuted }]}>{got ? 'When you got it' : 'Your progress'}</Text>
            {got ? (
              <Text style={[styles.value, { color: theme.text }]}>
                {date ?? 'Earned, but the date was not recorded (unlocked before dates were saved).'}
              </Text>
            ) : (
              <>
                <Text style={[styles.value, { color: theme.text }]}>{`${fmt(current)} / ${fmt(badge.target)} ${badge.unit}`}</Text>
                <View style={[styles.track, { backgroundColor: theme.border }]}>
                  <View style={[styles.fill, { width: `${Math.max((current / badge.target) * 100, 2)}%`, backgroundColor: theme.secondary }]} />
                </View>
                <Text style={{ color: theme.textMuted }}>{`${fmt(badge.target - current)} more to go. Keep playing to unlock it.`}</Text>
              </>
            )}
          </View>

          <Button label="Close" variant="ghost" onPress={onClose} style={styles.close} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', padding: spacing.lg, backgroundColor: 'rgba(0,0,0,0.55)' },
  dialog: { alignItems: 'center', gap: spacing.sm, borderRadius: radius.lg, borderWidth: 2, borderBottomWidth: 4, padding: spacing.md },
  lock: { position: 'absolute', right: -6, bottom: -6 },
  title: { fontSize: 24, fontWeight: '900' },
  pill: { borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 4 },
  block: { alignSelf: 'stretch', gap: 4 },
  label: { fontSize: 12, fontWeight: '800', textTransform: 'uppercase' },
  value: { fontSize: 16, fontWeight: '800' },
  track: { height: 12, borderRadius: radius.pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.pill },
  close: { alignSelf: 'stretch' },
});
