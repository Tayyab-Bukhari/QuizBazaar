import { useRef, useState } from 'react';
import { Pressable, Text } from 'react-native';
import { Link } from 'expo-router';
import { authErrorMessage } from '@/auth/errors';
import { useAuth } from '@/auth/AuthContext';
import { validateEmail } from '@/auth/validation';
import { AuthLayout } from '@/components/AuthLayout';
import { GoogleButton } from '@/components/GoogleButton';
import { Input, type TextInputHandle } from '@/components/Input';
import { Button } from '@/components/ui';
import { useTheme } from '@/theme';

export default function Login() {
  const theme = useTheme();
  const { logIn } = useAuth();
  const passwordRef = useRef<TextInputHandle>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (busy) return;
    const eErr = validateEmail(email);
    const pErr = password ? null : 'Enter your password';
    setEmailError(eErr);
    setPasswordError(pErr);
    setFormError(null);
    if (eErr || pErr) return;
    setBusy(true);
    try {
      await logIn(email, password);
      // The route gate sends the user to Home, or to the verification screen if the email isn't verified.
    } catch (e) {
      setFormError(authErrorMessage(e));
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to continue your progress">
      <Input
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={emailError}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        autoCorrect={false}
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <Input
        ref={passwordRef}
        label="Password"
        secure
        value={password}
        onChangeText={setPassword}
        error={passwordError}
        autoCapitalize="none"
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      {formError ? <Text style={{ color: theme.danger, textAlign: 'center' }} accessibilityLiveRegion="polite">{formError}</Text> : null}

      <Link href="/forgot-password" asChild>
        <Pressable accessibilityRole="link" style={{ alignSelf: 'flex-end' }}>
          <Text style={{ color: theme.secondary, fontWeight: '800' }}>Forgot password?</Text>
        </Pressable>
      </Link>

      <Button label={busy ? 'Logging in…' : 'Log in'} onPress={submit} disabled={busy} />

      <GoogleButton onError={setFormError} disabled={busy} />

      <Link href="/signup" asChild>
        <Pressable accessibilityRole="link">
          <Text style={{ color: theme.textMuted, textAlign: 'center' }}>
            New here? <Text style={{ color: theme.primary, fontWeight: '900' }}>Create an account</Text>
          </Text>
        </Pressable>
      </Link>
    </AuthLayout>
  );
}
