import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Logo } from '@/components/Logo';
import { Screen } from '@/components/ui';
import { spacing, useTheme } from '@/theme';

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <Screen>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Logo size={88} style={styles.logo} />
          <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
          {subtitle ? <Text style={[styles.sub, { color: theme.textMuted }]}>{subtitle}</Text> : null}
          <View style={styles.form}>{children}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', paddingVertical: spacing.lg },
  logo: { alignSelf: 'center' },
  title: { fontSize: 30, fontWeight: '900', textAlign: 'center', marginTop: spacing.sm },
  sub: { textAlign: 'center', marginTop: 4 },
  form: { marginTop: spacing.lg, gap: spacing.md },
});
