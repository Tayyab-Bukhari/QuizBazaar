import { useRef, useState } from 'react';
import { Pressable, Text } from 'react-native';
import { Link } from 'expo-router';
import * as Linking from 'expo-linking';
import { authErrorMessage } from '@/auth/errors';
import { useAuth } from '@/auth/AuthContext';
import { validateEmail, validateName, validatePassword } from '@/auth/validation';
import { AuthLayout } from '@/components/AuthLayout';
import { GoogleButton } from '@/components/GoogleButton';
import { Input, type TextInputHandle } from '@/components/Input';
import { PasswordStrengthBar } from '@/components/PasswordStrengthBar';
import { Button } from '@/components/ui';
import { PRIVACY_POLICY_URL } from '@/config/links';
import { useTheme } from '@/theme';

type Errors = { name?: string | null; email?: string | null; password?: string | null; confirm?: string | null };

export default function SignUp() {
  const theme = useTheme();
  const { signUp } = useAuth();
  const emailRef = useRef<TextInputHandle>(null);
  const passwordRef = useRef<TextInputHandle>(null);
  const confirmRef = useRef<TextInputHandle>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (busy) return;
    const next: Errors = {
      name: validateName(name),
      email: validateEmail(email),
      password: validatePassword(password, name, email),
      confirm: confirm === password ? null : 'Passwords do not match',
    };
    setErrors(next);
    setFormError(null);
    if (Object.values(next).some(Boolean)) return;
    setBusy(true);
    try {
      await signUp(name, email, password);
      // Gate routes to the verification screen; the verification email has been sent.
    } catch (e) {
      setFormError(authErrorMessage(e));
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Create account" subtitle="Your progress is saved to your account">
      <Input
        label="Name"
        value={name}
        onChangeText={setName}
        error={errors.name}
        autoComplete="name"
        textContentType="name"
        returnKeyType="next"
        onSubmitEditing={() => emailRef.current?.focus()}
      />
      <Input
        ref={emailRef}
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={errors.email}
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
        onChangeText={(value) => {
          setPassword(value);
          setErrors((current) => ({ ...current, password: null }));
        }}
        error={errors.password}
        placeholder="8+ chars, A-Z, 0-9 and a symbol"
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="next"
        onSubmitEditing={() => confirmRef.current?.focus()}
      />
      <PasswordStrengthBar password={password} name={name} email={email} showHint={!errors.password} />
      <Input
        ref={confirmRef}
        label="Confirm password"
        secure
        value={confirm}
        onChangeText={setConfirm}
        error={errors.confirm}
        autoCapitalize="none"
        autoComplete="new-password"
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      {formError ? <Text style={{ color: theme.danger, textAlign: 'center' }} accessibilityLiveRegion="polite">{formError}</Text> : null}

      <Text style={{ color: theme.textMuted, textAlign: 'center', fontSize: 12 }}>
        By signing up you agree to our{' '}
        <Text
          accessibilityRole="link"
          style={{ color: theme.primary, fontWeight: '800' }}
          onPress={() => { void Linking.openURL(PRIVACY_POLICY_URL).catch(() => undefined); }}
        >
          Privacy Policy
        </Text>
        .
      </Text>

      <Button label={busy ? 'Creating account…' : 'Sign up'} onPress={submit} disabled={busy} />

      <GoogleButton onError={setFormError} disabled={busy} />

      <Link href="/login" asChild>
        <Pressable accessibilityRole="link">
          <Text style={{ color: theme.textMuted, textAlign: 'center' }}>
            Already have an account? <Text style={{ color: theme.primary, fontWeight: '900' }}>Log in</Text>
          </Text>
        </Pressable>
      </Link>
    </AuthLayout>
  );
}
