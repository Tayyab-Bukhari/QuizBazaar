import { StyleSheet, Text, View } from 'react-native';
import { Button } from '@/components/ui';
import { Floating } from '@/components/Motion';
import { Icon3D, type Icon3DName } from '@/components/Icon3D';
import { spacing, useTheme } from '@/theme';

/** Friendly full-area placeholder with a floating 3D illustration. */
export function EmptyState({
  icon,
  title,
  message,
  actionLabel,
  onAction,
}: {
  icon: Icon3DName;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const theme = useTheme();
  return (
    <View style={styles.wrap}>
      <Floating>
        <Icon3D name={icon} size={150} />
      </Floating>
      <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
      {message ? <Text style={[styles.msg, { color: theme.textMuted }]}>{message}</Text> : null}
      {actionLabel && onAction ? <Button label={actionLabel} onPress={onAction} style={styles.btn} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, padding: spacing.lg },
  title: { fontSize: 22, fontWeight: '900', textAlign: 'center', marginTop: spacing.sm },
  msg: { textAlign: 'center', fontSize: 15 },
  btn: { alignSelf: 'stretch', marginTop: spacing.md },
});
