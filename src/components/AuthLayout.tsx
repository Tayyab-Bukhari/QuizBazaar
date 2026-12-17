import { createContext, useCallback, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Keyboard, KeyboardAvoidingView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Logo } from '@/components/Logo';
import { Screen } from '@/components/ui';
import { spacing, useTheme } from '@/theme';

type AuthTextInput = ComponentRef<typeof TextInput>;
type AuthScrollView = ComponentRef<typeof ScrollView>;

export const AuthInputContext = createContext<(input: AuthTextInput) => void>(() => undefined);

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const theme = useTheme();
  const scrollRef = useRef<AuthScrollView>(null);
  const focusedInput = useRef<AuthTextInput | null>(null);
  const scrollOffset = useRef(0);
  const keyboardTop = useRef<number | null>(null);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  const revealInput = useCallback((input: AuthTextInput) => {
    focusedInput.current = input;
    const top = keyboardTop.current;
    if (top === null) return;

    requestAnimationFrame(() => {
      input.measureInWindow((_x, y, _width, height) => {
        const overlap = y + height + spacing.md - top;
        if (overlap > 0) {
          scrollRef.current?.scrollTo({ y: scrollOffset.current + overlap, animated: true });
        }
      });
    });
  }, []);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (event) => {
      keyboardTop.current = event.endCoordinates.screenY;
      setKeyboardVisible(true);
      if (focusedInput.current) revealInput(focusedInput.current);
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => {
      keyboardTop.current = null;
      focusedInput.current = null;
      setKeyboardVisible(false);
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, [revealInput]);

  return (
    <Screen safeBottom={!keyboardVisible}>
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <AuthInputContext.Provider value={revealInput}>
          <ScrollView
            ref={scrollRef}
            contentContainerStyle={[styles.scroll, keyboardVisible && styles.scrollWithKeyboard]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={(event) => { scrollOffset.current = event.nativeEvent.contentOffset.y; }}
          >
            <Logo size={keyboardVisible ? 48 : 80} style={[styles.logo, keyboardVisible && styles.logoWithKeyboard]} />
            <Text accessibilityRole="header" style={[styles.brand, keyboardVisible && styles.brandWithKeyboard, { color: theme.primary }]}>QuizBazaar</Text>
            <Text style={[styles.title, keyboardVisible && styles.titleWithKeyboard, { color: theme.text }]}>{title}</Text>
            {subtitle ? <Text style={[styles.sub, keyboardVisible && styles.subWithKeyboard, { color: theme.textMuted }]}>{subtitle}</Text> : null}
            <View style={styles.form}>{children}</View>
          </ScrollView>
        </AuthInputContext.Provider>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', paddingVertical: spacing.md },
  scrollWithKeyboard: { justifyContent: 'flex-start', paddingVertical: spacing.sm },
  logo: { alignSelf: 'center' },
  logoWithKeyboard: { marginBottom: 0 },
  brand: { fontSize: 21, fontWeight: '900', textAlign: 'center', marginTop: spacing.sm, letterSpacing: 0.3 },
  brandWithKeyboard: { fontSize: 16, marginTop: 0 },
  title: { fontSize: 30, fontWeight: '900', textAlign: 'center', marginTop: spacing.xs },
  titleWithKeyboard: { fontSize: 24, marginTop: 0 },
  sub: { textAlign: 'center', marginTop: 4 },
  subWithKeyboard: { marginTop: 0 },
  form: { marginTop: spacing.md, gap: 12 },
});
