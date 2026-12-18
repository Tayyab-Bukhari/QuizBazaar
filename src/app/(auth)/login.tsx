import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { authErrorMessage } from '@/auth/errors';
import { useAuth } from '@/auth/AuthContext';
import { loadRememberChoice } from '@/auth/rememberMe';
import { validateEmail } from '@/auth/validation';
import { AuthLayout } from '@/components/AuthLayout';
import { GoogleButton } from '@/components/GoogleButton';
import { Input, type TextInputHandle } from '@/components/Input';
import { Button } from '@/components/ui';
import { radius, useTheme } from '@/theme';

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
  const [remember, setRemember] = useState(true);

  // Restore the last choice and, if the user was remembered, their email.
  useEffect(() => {
    let alive = true;
    void loadRememberChoice().then((c) => {
      if (!alive) return;
      setRemember(c.remember);
      if (c.email) setEmail((cur) => cur || c.email);
    });
    return () => { alive = false; };
  }, []);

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
      await logIn(email, password, remember);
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

      <View style={styles.optionsRow}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: remember }}
          accessibilityLabel="Remember me"
          onPress={() => setRemember((r) => !r)}
          hitSlop={8}
          style={styles.remember}
        >
          <View style={[styles.box, { borderColor: remember ? theme.primary : theme.border, backgroundColor: remember ? theme.primary : theme.surface }]}>
            {remember ? <Text style={[styles.tick, { color: theme.primaryText }]}>✓</Text> : null}
          </View>
          <Text style={{ color: theme.text, fontWeight: '700' }}>Remember me</Text>
        </Pressable>
        <Link href="/forgot-password" asChild>
          <Pressable accessibilityRole="link">
            <Text style={{ color: theme.secondary, fontWeight: '800' }}>Forgot password?</Text>
          </Pressable>
        </Link>
      </View>

      <Button label={busy ? 'Logging in…' : 'Log in'} onPress={submit} disabled={busy} />

      <GoogleButton onError={setFormError} disabled={busy} remember={remember} />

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

const styles = StyleSheet.create({
  optionsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  remember: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  box: { width: 24, height: 24, borderRadius: radius.sm / 2, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  tick: { fontSize: 15, fontWeight: '900', lineHeight: 18 },
});
