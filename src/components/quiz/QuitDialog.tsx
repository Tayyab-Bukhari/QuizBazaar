import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { Icon3D } from '@/components/Icon3D';
import { Floating } from '@/components/Motion';
import { Button } from '@/components/ui';
import { radius, spacing, useTheme } from '@/theme';

/** "Leave the quiz?" confirmation shown over the game. The timer is paused while it's open. */
export function QuitDialog({ onKeepPlaying, onQuit }: { onKeepPlaying: () => void; onQuit: () => void }) {
  const theme = useTheme();
  return (
    <Animated.View entering={FadeIn} style={styles.backdrop} accessibilityViewIsModal>
      <Animated.View
        entering={ZoomIn.springify().damping(14)}
        style={[styles.dialog, { backgroundColor: theme.surface, borderColor: theme.border }]}
      >
        <Floating amplitude={6}>
          <Icon3D name="owl" size={110} />
        </Floating>
        <Text style={[styles.title, { color: theme.text }]}>Leave the quiz?</Text>
        <Text style={[styles.body, { color: theme.textMuted }]}>
          If you quit now, you&apos;ll lose your progress in this level. The coins you already earned stay with you.
        </Text>
        <View style={styles.buttons}>
          <Button label="Keep playing" onPress={onKeepPlaying} />
          <Button label="Yes, quit" variant="ghost" onPress={onQuit} />
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    zIndex: 10,
  },
  dialog: { width: '100%', maxWidth: 380, borderRadius: radius.lg, borderWidth: 2, borderBottomWidth: 6, padding: spacing.lg, alignItems: 'center', gap: spacing.sm },
  title: { fontSize: 24, fontWeight: '900', textAlign: 'center' },
  body: { textAlign: 'center', fontSize: 15 },
  buttons: { alignSelf: 'stretch', gap: spacing.sm, marginTop: spacing.sm },
});
