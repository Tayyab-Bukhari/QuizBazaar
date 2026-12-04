import { useCallback, useEffect, useState } from 'react';
import { Text } from 'react-native';
import { authErrorMessage } from '@/auth/errors';
import { useAuth } from '@/auth/AuthContext';
import { AuthLayout } from '@/components/AuthLayout';
import { Button } from '@/components/ui';
import { useTheme } from '@/theme';

const RESEND_COOLDOWN_S = 60;
const POLL_MS = 4000;

export default function VerifyEmail() {
  const theme = useTheme();
  const { user, resendVerification, refreshVerification, logOut } = useAuth();
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_S); // an email was just sent at signup
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  // Auto-detect verification (user taps the link in their mail app, then returns here).
  // On success the auth status flips to 'verified' and the route gate moves us to Home.
  useEffect(() => {
    const id = setInterval(() => { void refreshVerification().catch(() => undefined); }, POLL_MS);
    return () => clearInterval(id);
  }, [refreshVerification]);

  const check = useCallback(async () => {
    setChecking(true);
    setError(null);
    setMessage(null);
    try {
      const ok = await refreshVerification();
      if (!ok) setError("We haven't seen your verification yet. Open the link in the email, then try again.");
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setChecking(false);
    }
  }, [refreshVerification]);

  const resend = async () => {
    setSending(true);
    setError(null);
    setMessage(null);
    try {
      await resendVerification();
      setMessage('Verification email sent. Check your inbox and spam folder.');
      setCooldown(RESEND_COOLDOWN_S);
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setSending(false);
    }
  };

  return (
    <AuthLayout title="Verify your email" subtitle={`We sent a verification link to\n${user?.email ?? 'your email'}`}>
      <Text style={{ color: theme.textMuted, textAlign: 'center' }}>
        Open the email and tap the link to confirm your account. Then come back here — you&apos;ll be signed in automatically.
      </Text>
      {message ? <Text style={{ color: theme.success, textAlign: 'center' }} accessibilityLiveRegion="polite">{message}</Text> : null}
      {error ? <Text style={{ color: theme.danger, textAlign: 'center' }} accessibilityLiveRegion="polite">{error}</Text> : null}

      <Button label={checking ? 'Checking…' : "I've verified my email"} onPress={check} disabled={checking} />
      <Button
        label={cooldown > 0 ? `Resend email (${cooldown}s)` : 'Resend email'}
        variant="secondary"
        onPress={resend}
        disabled={cooldown > 0 || sending}
      />
      <Button label="Use a different account" variant="ghost" onPress={() => { void logOut(); }} />
    </AuthLayout>
  );
}
