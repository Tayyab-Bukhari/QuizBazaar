import { useState } from 'react';
import { Text, View, StyleSheet } from 'react-native';
import { authErrorMessage } from '@/auth/errors';
import { useAuth } from '@/auth/AuthContext';
import { Button } from '@/components/ui';
import { spacing, useTheme } from '@/theme';

/** "or" divider + Continue with Google. Reports errors through onError; a dismissed picker is silent. */
export function GoogleButton({ onError, disabled }: { onError: (message: string | null) => void; disabled?: boolean }) {
  const theme = useTheme();
  const { logInWithGoogle } = useAuth();
  const [busy, setBusy] = useState(false);

  const press = async () => {
    if (busy) return;
    setBusy(true);
    onError(null);
    try {
      await logInWithGoogle(); // on success the route gate moves to Home
    } catch (e) {
      onError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.divider}>
        <View style={[styles.line, { backgroundColor: theme.border }]} />
        <Text style={{ color: theme.textMuted }}>or</Text>
        <View style={[styles.line, { backgroundColor: theme.border }]} />
      </View>
      <Button label={busy ? 'Opening Google…' : 'G  Continue with Google'} variant="ghost" onPress={press} disabled={busy || disabled} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  divider: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  line: { flex: 1, height: 1 },
});
