import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Header } from '@/components/Header';
import { spacing, useTheme } from '@/theme';

export default function PreesoftWebsite() {
  const theme = useTheme();

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.screen, { backgroundColor: theme.background }]}>
      <View style={styles.content}>
        <Header title="Preesoft" />
        <WebView
          source={{ uri: 'https://preesoft.com/' }}
          style={[styles.webView, { backgroundColor: theme.background }]}
          startInLoadingState
          renderLoading={() => (
            <View style={styles.loading}>
              <ActivityIndicator color={theme.primary} />
              <Text style={{ color: theme.textMuted }}>Loading website…</Text>
            </View>
          )}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flex: 1, paddingHorizontal: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.xs },
  webView: { flex: 1, borderRadius: 12, overflow: 'hidden' },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
});
