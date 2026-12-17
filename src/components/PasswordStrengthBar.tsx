import { StyleSheet, Text, View } from 'react-native';
import { passwordStrength, validatePassword } from '@/auth/validation';
import { radius, spacing, useTheme } from '@/theme';

interface Props {
  password: string;
  name: string;
  email: string;
  /** Shows what is still missing while the password is weak. */
  showHint: boolean;
}

/** Three-segment strength meter: Weak, Perfect, Excellent. Hidden until the user types. */
export function PasswordStrengthBar({ password, name, email, showHint }: Props) {
  const theme = useTheme();
  if (!password) return null;

  const strength = passwordStrength(password, name, email);
  const filled = { Weak: 1, Perfect: 2, Excellent: 3 }[strength];
  const color = { Weak: theme.danger, Perfect: theme.gold, Excellent: theme.success }[strength];
  const hint = showHint ? validatePassword(password, name, email) : null;

  return (
    <View style={styles.wrap} accessibilityLiveRegion="polite">
      <View style={styles.bar}>
        {[1, 2, 3].map((step) => (
          <View key={step} style={[styles.segment, { backgroundColor: step <= filled ? color : theme.border }]} />
        ))}
      </View>
      <Text style={[styles.label, { color: theme.text }]}>Password strength: {strength}</Text>
      {hint ? <Text style={[styles.hint, { color: theme.textMuted }]}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  bar: { flexDirection: 'row', gap: spacing.xs },
  segment: { flex: 1, height: 6, borderRadius: radius.pill },
  label: { fontSize: 13, fontWeight: '800' },
  hint: { fontSize: 13 },
});
