import { forwardRef, useContext, useRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { AuthInputContext } from '@/components/AuthLayout';
import { radius, spacing, useTheme } from '@/theme';

interface Props extends TextInputProps {
  label: string;
  error?: string | null;
  /** Adds a show/hide toggle. */
  secure?: boolean;
}

export type TextInputHandle = ComponentRef<typeof TextInput>;

export const Input = forwardRef<TextInputHandle, Props>(function Input({ label, error, secure, style, ...rest }, ref) {
  const theme = useTheme();
  const inputRef = useRef<TextInputHandle>(null);
  const revealInput = useContext(AuthInputContext);
  const [hidden, setHidden] = useState(true);
  const setRefs = (input: TextInputHandle | null) => {
    inputRef.current = input;
    if (typeof ref === 'function') ref(input);
    else if (ref) ref.current = input;
  };
  return (
    <View style={styles.wrap}>
      <Text style={[styles.label, { color: theme.text }]}>{label}</Text>
      <View
        style={[
          styles.field,
          { backgroundColor: theme.surface, borderColor: error ? theme.danger : theme.border },
        ]}
      >
        <TextInput
          ref={setRefs}
          accessibilityLabel={label}
          placeholderTextColor={theme.textMuted}
          secureTextEntry={secure ? hidden : false}
          style={[styles.input, { color: theme.text }, style]}
          {...rest}
          onFocus={(event) => {
            if (inputRef.current) revealInput(inputRef.current);
            rest.onFocus?.(event);
          }}
        />
        {secure ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            hitSlop={10}
            onPress={() => setHidden((h) => !h)}
          >
            <Text style={{ color: theme.secondary, fontWeight: '800' }}>{hidden ? 'Show' : 'Hide'}</Text>
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={[styles.error, { color: theme.danger }]}>{error}</Text> : null}
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  label: { fontWeight: '800' },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minHeight: 52,
  },
  input: { flex: 1, fontSize: 16, paddingVertical: 10 },
  error: { fontSize: 13 },
});
