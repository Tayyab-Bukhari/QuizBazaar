import { Modal, StyleSheet, Text } from 'react-native';
import Animated, { FadeIn, FadeInDown, ZoomIn } from 'react-native-reanimated';
import { Icon3D, type Icon3DName } from '@/components/Icon3D';
import { Floating } from '@/components/Motion';
import { Button } from '@/components/ui';
import { radius, spacing, useTheme } from '@/theme';

export interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  icon?: Icon3DName;
  /** Label of the main (safe) button, which closes the dialog. */
  cancelLabel?: string;
  /** Label of the action the dialog is asking about. */
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
}

/** Friendly animated confirmation pop-up in the app's own style (mascot + big buttons). */
export function ConfirmDialog({
  visible, title, message, icon = 'owl', cancelLabel = 'Stay', confirmLabel, onCancel, onConfirm,
}: ConfirmDialogProps) {
  const theme = useTheme();
  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent onRequestClose={onCancel}>
      {visible ? (
        <Animated.View entering={FadeIn} style={styles.backdrop} accessibilityViewIsModal>
          <Animated.View
            entering={ZoomIn.springify().damping(13)}
            style={[styles.dialog, { backgroundColor: theme.surface, borderColor: theme.border }]}
          >
            <Floating amplitude={8}>
              <Icon3D name={icon} size={110} />
            </Floating>
            <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
            <Text style={[styles.body, { color: theme.textMuted }]}>{message}</Text>
            <Animated.View entering={FadeInDown.delay(250)} style={styles.buttons}>
              <Button label={cancelLabel} onPress={onCancel} />
              <Button label={confirmLabel} variant="ghost" onPress={onConfirm} />
            </Animated.View>
          </Animated.View>
        </Animated.View>
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  dialog: { width: '100%', maxWidth: 380, borderRadius: radius.lg, borderWidth: 2, borderBottomWidth: 6, padding: spacing.lg, alignItems: 'center', gap: spacing.sm },
  title: { fontSize: 26, fontWeight: '900', textAlign: 'center' },
  body: { textAlign: 'center', fontSize: 15 },
  buttons: { alignSelf: 'stretch', gap: spacing.sm, marginTop: spacing.sm },
});
