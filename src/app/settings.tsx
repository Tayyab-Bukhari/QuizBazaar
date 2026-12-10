import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import * as Linking from 'expo-linking';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAds } from '@/ads/AdsProvider';
import { useAuth } from '@/auth/AuthContext';
import { Header } from '@/components/Header';
import { Button, Card, Screen } from '@/components/ui';
import { useGame } from '@/game/GameContext';
import { spacing, useTheme } from '@/theme';

export default function Settings() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [privacyUnavailable, setPrivacyUnavailable] = useState(false);
  const [deleteVisible, setDeleteVisible] = useState(false);
  const [deleteFinalConfirm, setDeleteFinalConfirm] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [deleteCountdown, setDeleteCountdown] = useState(10);
  const [deleteDeadline, setDeleteDeadline] = useState<number | null>(null);
  const [puzzleNumbers, setPuzzleNumbers] = useState<[number, number]>([4, 3]);
  const [puzzleAnswer, setPuzzleAnswer] = useState('');
  const [confirmation, setConfirmation] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);
  const { state, setSound, resetProgress } = useGame();
  const { showPrivacyOptions, adsSettled } = useAds();
  const { user, logOut, deleteAccount } = useAuth();
  const googleOnlyAccount = Boolean(
    user?.providerData.some((provider) => provider.providerId === 'google.com') &&
    !user.providerData.some((provider) => provider.providerId === 'password'),
  );

  const openWebDeletionRequest = () => {
    void Linking.openURL('https://quizbazaar-24d99.web.app/account-deletion/').catch(() => {
      setDeleteError('Could not open the deletion request page. Please try again.');
    });
  };

  useEffect(() => {
    if (!deleteVisible || deleteDeadline === null) return undefined;
    const tick = () => setDeleteCountdown(Math.max(0, Math.ceil((deleteDeadline - Date.now()) / 1000)));
    tick();
    const timer = setInterval(tick, 200);
    return () => clearInterval(timer);
  }, [deleteVisible, deleteDeadline]);

  const openDeleteConfirmation = () => {
    setDeleteError('');
    setDeletePassword('');
    setDeleteFinalConfirm(false);
    if (googleOnlyAccount) {
      setDeleteFinalConfirm(true);
      setDeleteVisible(true);
      return;
    }
    setPuzzleAnswer('');
    setPuzzleNumbers([Math.floor(Math.random() * 8) + 2, Math.floor(Math.random() * 8) + 2]);
    setDeleteCountdown(10);
    setDeleteDeadline(Date.now() + 10_000);
    setDeleteVisible(true);
  };

  const openPrivacy = async () => {
    try {
      await showPrivacyOptions();
    } catch {
      setPrivacyUnavailable(true);
    }
  };

  const confirmReset = () => setConfirmation({
    title: 'Reset progress?',
    message: 'Coins, levels, stars and scores will be erased.',
    confirmLabel: 'Reset',
    onConfirm: resetProgress,
  });

  const confirmLogout = () => setConfirmation({
    title: 'Log out?',
    message: 'Your progress is saved to your account.',
    confirmLabel: 'Log out',
    onConfirm: () => { void logOut(); },
  });

  const runDeleteAccount = async () => {
    setDeleteBusy(true);
    setDeleteError('');
    try {
      await deleteAccount(deletePassword || undefined);
      setDeleteVisible(false);
      setDeleteFinalConfirm(false);
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'Could not delete your account. Please try again.');
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <Screen>
      <ScrollView
        style={styles.settingsScroll}
        contentContainerStyle={[styles.settingsContent, { paddingBottom: Math.max(insets.bottom, spacing.lg) + spacing.xl }]}
        showsVerticalScrollIndicator={false}
      >
        <Header title="Settings" />
        <Card style={[styles.about, { marginBottom: spacing.md }]}>
          <Text style={[styles.label, { color: theme.text }]}>{user?.displayName ?? 'Account'}</Text>
          <Text style={{ color: theme.textMuted }}>{user?.email}</Text>
        </Card>
        <Card style={styles.row}>
          <Text style={[styles.label, { color: theme.text }]}>Sound & haptics</Text>
          <Switch
            value={state.soundOn}
            onValueChange={setSound}
            trackColor={{ true: theme.secondary }}
            accessibilityLabel="Sound and haptics"
          />
        </Card>

        <View style={styles.gap}>
          <Button label="Privacy options (ads consent)" variant="secondary" disabled={!adsSettled} onPress={openPrivacy} />
          <Button label="Reset progress" variant="ghost" onPress={confirmReset} />
          <Button label="Log out" variant="ghost" onPress={confirmLogout} />
        </View>

        <Card style={[styles.about, styles.sectionCard]}>
          <Text style={[styles.label, { color: theme.text }]}>About</Text>
          <Text style={{ color: theme.textMuted }}>
            QuizBazaar v1.0.0{'\n'}Progress is saved to your account so you can pick up on any device. Ads are provided by Google AdMob.
          </Text>
          <Pressable accessibilityRole="link" accessibilityLabel="Open Preesoft website" onPress={() => router.push('/preesoft')}>
            <Text style={{ color: theme.textMuted }}>
              Powered by <Text style={[styles.companyLink, { color: theme.primary }]}>Preesoft</Text>
            </Text>
          </Pressable>
        </Card>

        <Card style={[styles.about, styles.sectionCard]}>
          <Text style={[styles.label, { color: theme.danger }]}>Delete your account</Text>
          <Text style={{ color: theme.textMuted }}>Permanently delete your account and saved game data. If you can’t access the app, request deletion on the web.</Text>
          <Pressable
            accessibilityRole="button"
            onPress={openDeleteConfirmation}
            style={[styles.settingsDeleteButton, { backgroundColor: theme.danger }]}
          >
            <Text style={styles.settingsDeleteLabel}>Delete account</Text>
          </Pressable>
          <Pressable
            accessibilityRole="link"
            onPress={openWebDeletionRequest}
            style={[styles.webDeleteLink, { backgroundColor: theme.background, borderColor: theme.border }]}
          >
            <View style={styles.webDeleteCopy}>
              <Text style={[styles.webDeleteTitle, { color: theme.text }]}>Can’t access the app?</Text>
              <Text style={[styles.webDeleteSubtitle, { color: theme.textMuted }]}>Request account deletion on the web</Text>
            </View>
            <Text style={[styles.webDeleteArrow, { color: theme.primary }]}>↗</Text>
          </Pressable>
        </Card>
      </ScrollView>

      <Modal
        visible={deleteVisible && !deleteFinalConfirm}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => { if (!deleteBusy) setDeleteVisible(false); }}
      >
        <KeyboardAvoidingView style={styles.keyboardAvoiding} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.dialogBackdrop} accessibilityViewIsModal>
            <ScrollView
              style={styles.dialogScroll}
              contentContainerStyle={styles.dialogScrollContent}
              keyboardShouldPersistTaps="handled"
            >
              <View style={[styles.dialog, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.dialogTitle, { color: theme.text }]}>Delete account?</Text>
                <Text style={[styles.dialogBody, { color: theme.textMuted }]}>This permanently deletes your QuizBazaar account and all saved progress, profile, and leaderboard data.</Text>
                {user?.providerData.some((provider) => provider.providerId === 'password') ? (
                  <TextInput
                    value={deletePassword}
                    onChangeText={setDeletePassword}
                    placeholder="Password"
                    placeholderTextColor={theme.textMuted}
                    secureTextEntry
                    autoCapitalize="none"
                    style={[styles.passwordInput, { color: theme.text, borderColor: theme.border }]}
                    accessibilityLabel="Account password"
                  />
                ) : null}
                <Text style={[styles.dialogBody, { color: theme.textMuted }]}>Solve to confirm: {puzzleNumbers[0]} + {puzzleNumbers[1]} = ?</Text>
                <TextInput
                  value={puzzleAnswer}
                  onChangeText={setPuzzleAnswer}
                  placeholder="Answer"
                  placeholderTextColor={theme.textMuted}
                  keyboardType="number-pad"
                  inputMode="numeric"
                  style={[styles.passwordInput, { color: theme.text, borderColor: theme.border }]}
                  accessibilityLabel="Puzzle answer"
                />
                {deleteCountdown > 0 ? (
                  <Text style={[styles.dialogHint, { color: theme.textMuted }]}>Delete becomes available in {deleteCountdown} seconds.</Text>
                ) : null}
                <Text style={[styles.dialogHint, { color: theme.textMuted }]}>You can cancel at any time. Deletion is permanent.</Text>
                {deleteError ? <Text style={styles.errorText}>{deleteError}</Text> : null}
                <View style={styles.dialogActions}>
                  <Button label="Cancel" variant="ghost" disabled={deleteBusy} onPress={() => setDeleteVisible(false)} style={styles.actionButton} />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ disabled: deleteBusy || deleteCountdown > 0 || Number(puzzleAnswer) !== puzzleNumbers[0] + puzzleNumbers[1] }}
                    disabled={deleteBusy || deleteCountdown > 0 || Number(puzzleAnswer) !== puzzleNumbers[0] + puzzleNumbers[1]}
                    onPress={() => setDeleteFinalConfirm(true)}
                    style={[styles.destructiveButton, (deleteBusy || deleteCountdown > 0 || Number(puzzleAnswer) !== puzzleNumbers[0] + puzzleNumbers[1]) && styles.disabledButton]}
                  >
                    {deleteBusy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.destructiveButtonLabel}>Delete</Text>}
                  </Pressable>
                </View>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={deleteVisible && deleteFinalConfirm}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => {
          if (!deleteBusy) {
            setDeleteFinalConfirm(false);
            if (googleOnlyAccount) setDeleteVisible(false);
          }
        }}
      >
        <KeyboardAvoidingView style={styles.keyboardAvoiding} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.dialogBackdrop} accessibilityViewIsModal>
            <View style={[styles.dialog, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[styles.dialogTitle, { color: theme.text }]}>{googleOnlyAccount ? 'Request deletion online' : 'Are you sure?'}</Text>
              <Text style={[styles.dialogBody, { color: theme.textMuted }]}>
                {googleOnlyAccount
                  ? 'This account uses Google sign-in, which this app no longer supports. We can’t verify and delete this account here. Your account and saved game data have not been deleted. Submit a deletion request on our website to continue.'
                  : 'Your QuizBazaar account and all saved progress, profile, game history, and leaderboard data will be permanently deleted. This cannot be undone.'}
              </Text>
              {deleteError ? <Text style={styles.errorText}>{deleteError}</Text> : null}
              <View style={styles.dialogActions}>
                <Button
                  label="Go back"
                  variant="ghost"
                  disabled={deleteBusy}
                  onPress={() => {
                    if (googleOnlyAccount) setDeleteVisible(false);
                    else setDeleteFinalConfirm(false);
                  }}
                  style={styles.actionButton}
                />
                {googleOnlyAccount ? (
                  <Pressable
                    accessibilityRole="link"
                    onPress={openWebDeletionRequest}
                    style={styles.destructiveButton}
                  >
                    <Text numberOfLines={1} adjustsFontSizeToFit style={styles.destructiveButtonLabel}>Open request page</Text>
                  </Pressable>
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    disabled={deleteBusy}
                    onPress={() => { void runDeleteAccount(); }}
                    style={[styles.destructiveButton, deleteBusy && styles.disabledButton]}
                  >
                    {deleteBusy ? <ActivityIndicator color="#FFFFFF" /> : <Text numberOfLines={1} adjustsFontSizeToFit style={styles.destructiveButtonLabel}>Delete account</Text>}
                  </Pressable>
                )}
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={privacyUnavailable}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setPrivacyUnavailable(false)}
      >
        <View style={styles.dialogBackdrop} accessibilityViewIsModal>
          <View style={[styles.dialog, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.dialogTitle, { color: theme.text }]}>Privacy options</Text>
            <Text style={[styles.dialogBody, { color: theme.textMuted }]}>
              Privacy options are not available right now or not required in your region.
            </Text>
            <Button label="Got it" onPress={() => setPrivacyUnavailable(false)} style={styles.dialogButton} />
          </View>
        </View>
      </Modal>

      <Modal
        visible={confirmation !== null}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setConfirmation(null)}
      >
        {confirmation ? (
          <View style={styles.dialogBackdrop} accessibilityViewIsModal>
            <View style={[styles.dialog, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[styles.dialogTitle, { color: theme.text }]}>{confirmation.title}</Text>
              <Text style={[styles.dialogBody, { color: theme.textMuted }]}>{confirmation.message}</Text>
              <View style={styles.dialogActions}>
                <Button
                  label="Cancel"
                  variant="ghost"
                  onPress={() => setConfirmation(null)}
                  style={styles.actionButton}
                />
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    const onConfirm = confirmation.onConfirm;
                    setConfirmation(null);
                    onConfirm();
                  }}
                  style={styles.destructiveButton}
                >
                  <Text style={styles.destructiveButtonLabel}>{confirmation.confirmLabel}</Text>
                </Pressable>
              </View>
            </View>
          </View>
        ) : null}
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  settingsScroll: { flex: 1 },
  settingsContent: { paddingBottom: spacing.xl },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontSize: 17, fontWeight: '800' },
  gap: { gap: spacing.sm, marginVertical: spacing.md },
  about: { gap: spacing.xs },
  sectionCard: { marginTop: spacing.md },
  companyLink: { fontWeight: '800', textDecorationLine: 'underline' },
  settingsDeleteButton: {
    minHeight: 56,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#9E2623',
    borderBottomWidth: 5,
    borderBottomColor: '#7D1D1B',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsDeleteLabel: { color: '#FFFFFF', fontSize: 17, fontWeight: '900' },
  webDeleteLink: {
    minHeight: 64,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  webDeleteCopy: { flex: 1, gap: 2 },
  webDeleteTitle: { fontWeight: '800', fontSize: 15 },
  webDeleteSubtitle: { fontSize: 13 },
  webDeleteArrow: { fontSize: 22, fontWeight: '800', marginLeft: spacing.sm },
  dialogBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
  },
  keyboardAvoiding: { flex: 1 },
  dialogScroll: { width: '100%', maxHeight: '100%' },
  dialogScrollContent: { flexGrow: 1, justifyContent: 'center', padding: spacing.sm },
  dialog: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 24,
    borderWidth: 2,
    borderBottomWidth: 6,
    padding: spacing.md,
    gap: spacing.sm,
  },
  dialogTitle: { fontSize: 24, fontWeight: '900' },
  dialogBody: { fontSize: 16, lineHeight: 22 },
  dialogHint: { fontSize: 14, lineHeight: 19 },
  passwordInput: { minHeight: 48, borderWidth: 1, borderRadius: 12, paddingHorizontal: spacing.md, fontSize: 16 },
  errorText: { color: '#D64545', fontSize: 14, lineHeight: 20 },
  dialogButton: { alignSelf: 'flex-end', minWidth: 112, marginTop: spacing.xs },
  dialogActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm, marginTop: spacing.xs },
  actionButton: { flex: 1, minWidth: 0 },
  destructiveButton: {
    minHeight: 56,
    flex: 1,
    minWidth: 0,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#B83232',
    borderBottomWidth: 5,
    borderBottomColor: '#812222',
    backgroundColor: '#D64545',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  destructiveButtonLabel: { color: '#FFFFFF', fontSize: 16, fontWeight: '900' },
  disabledButton: { backgroundColor: '#84919B', borderColor: '#6D7A84', borderBottomColor: '#56616A' },
});
