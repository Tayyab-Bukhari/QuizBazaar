import { useState } from 'react';
import { Text } from 'react-native';
import { useRouter } from 'expo-router';
import { authErrorMessage } from '@/auth/errors';
import { useAuth } from '@/auth/AuthContext';
import { validateEmail } from '@/auth/validation';
import { AuthLayout } from '@/components/AuthLayout';
import { Input } from '@/components/Input';
import { Button } from '@/components/ui';
import { useTheme } from '@/theme';

export default function ForgotPassword() {
  const theme = useTheme();
  const router = useRouter();
  const { sendPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (busy) return;
    const err = validateEmail(email);
    setError(err);
    setFormError(null);
    if (err) return;
    setBusy(true);
    try {
      await sendPasswordReset(email);
      setSent(true);
    } catch (e) {
      setFormError(authErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const toLogin = () => (router.canGoBack() ? router.back() : router.replace('/login'));

  if (sent) {
    return (
      <AuthLayout title="Check your email" subtitle={`If an account exists for ${email.trim()}, we've sent a link to reset your password.`}>
        <Text style={{ color: theme.textMuted, textAlign: 'center' }}>
          Open the link in the email, choose a new password, then come back and log in. Check your spam folder if you don&apos;t see it.
        </Text>
        <Button label="Back to log in" onPress={toLogin} />
        <Button label="Send again" variant="ghost" onPress={() => setSent(false)} />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Forgot password?" subtitle="Enter your email and we'll send you a reset link">
      <Input
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={error}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        autoCorrect={false}
        returnKeyType="send"
        onSubmitEditing={submit}
      />
      {formError ? <Text style={{ color: theme.danger, textAlign: 'center' }} accessibilityLiveRegion="polite">{formError}</Text> : null}
      <Button label={busy ? 'Sending…' : 'Send reset link'} onPress={submit} disabled={busy} />
      <Button label="Back to log in" variant="ghost" onPress={toLogin} />
    </AuthLayout>
  );
}
