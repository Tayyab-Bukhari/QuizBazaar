import { useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/auth/AuthContext';
import { useProfile } from '@/auth/ProfileContext';
import { Avatar } from '@/components/Avatar';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Header } from '@/components/Header';
import { BadgeDetailsDialog } from '@/components/BadgeDetailsDialog';
import { BadgeTile } from '@/components/BadgeTile';
import { ACHIEVEMENTS, type Achievement } from '@/game/achievements';
import { ThemePicker } from '@/components/ThemePicker';
import { Input } from '@/components/Input';
import { Button, Card, Screen } from '@/components/ui';
import { useGame } from '@/game/GameContext';
import { radius, spacing, useTheme } from '@/theme';

export default function Profile() {
  const theme = useTheme();
  const router = useRouter();
  const { user, logOut } = useAuth();
  const { name, photo, hasCustomPhoto, updateName, changePhoto, removePhoto } = useProfile();
  const { state, setSound } = useGame();

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoOptionsOpen, setPhotoOptionsOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [selectedBadge, setSelectedBadge] = useState<Achievement | null>(null);

  const earned = ACHIEVEMENTS.filter((a) => a.unlocked(state)).length;
  // Preview: earned badges first, then the next locked ones.
  const preview = [...ACHIEVEMENTS].sort((x, y) => Number(y.unlocked(state)) - Number(x.unlocked(state))).slice(0, 3);
  const best = state.scores[0]?.score ?? 0;
  const provider = user?.providerData.some((p) => p.providerId === 'google.com') ? 'Google account (legacy)' : 'Email account';

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      Alert.alert('Something went wrong', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const onAvatarPress = () => {
    if (busy) return;
    setPhotoOptionsOpen(true);
  };

  const choosePhoto = (source: 'camera' | 'gallery') => {
    setPhotoOptionsOpen(false);
    setPhotoUploading(true);
    void changePhoto(source)
      .catch((e: unknown) => Alert.alert('Something went wrong', e instanceof Error ? e.message : 'Please try again.'))
      .finally(() => setPhotoUploading(false));
  };

  const clearPhoto = () => {
    setPhotoOptionsOpen(false);
    void run(removePhoto);
  };

  const startEdit = () => { setDraft(name === 'Player' ? '' : name); setNameError(null); setEditing(true); };

  const saveName = async () => {
    setBusy(true);
    setNameError(null);
    try {
      await updateName(draft);
      setEditing(false);
    } catch (e) {
      setNameError(e instanceof Error ? e.message : 'Could not save name');
    } finally {
      setBusy(false);
    }
  };

  const confirmLogout = () => setLogoutOpen(true);

  return (
    <Screen>
      <Header title="Profile" showBack={false} />
      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Card style={styles.top}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Change profile photo"
            onPress={onAvatarPress}
            style={styles.avatarWrap}
          >
            <Avatar name={name} photo={photo} size={96} />
            {photoUploading ? (
              <View style={[styles.uploadOverlay, { backgroundColor: theme.primary }]} accessibilityLabel="Uploading profile photo" accessibilityRole="progressbar">
                <ActivityIndicator size="large" color={theme.primaryText} />
                <Text style={[styles.uploadLabel, { color: theme.primaryText }]}>Uploading</Text>
              </View>
            ) : (
              <View style={[styles.edit, { backgroundColor: theme.secondary, borderColor: theme.surface }]}>
                <Text style={styles.editIcon}>✎</Text>
              </View>
            )}
          </Pressable>

          {editing ? (
            <View style={styles.editForm}>
              <Input
                label="Display name"
                value={draft}
                onChangeText={setDraft}
                error={nameError}
                autoFocus
                maxLength={30}
                returnKeyType="done"
                onSubmitEditing={saveName}
              />
              <View style={styles.row}>
                <Button label="Cancel" variant="ghost" onPress={() => setEditing(false)} disabled={busy} style={styles.flex} />
                <Button label={busy ? 'Saving…' : 'Save'} onPress={saveName} disabled={busy} style={styles.flex} />
              </View>
            </View>
          ) : (
            <>
              <Pressable accessibilityRole="button" accessibilityLabel="Edit name" onPress={startEdit} style={styles.nameRow}>
                <Text style={[styles.name, { color: theme.text }]}>{name}</Text>
                <Text style={{ color: theme.secondary, fontSize: 16 }}>✎</Text>
              </Pressable>
              <Text style={{ color: theme.textMuted }}>{user?.email}</Text>
              <Text style={{ color: theme.textMuted, fontSize: 12 }}>{provider}</Text>
            </>
          )}
        </Card>

        <Card style={styles.statsCard}>
          <Stat label="Coins" value={`🪙 ${state.coins}`} />
          <Stat label="Best score" value={String(best)} divider />
        </Card>

        <View style={styles.sectionRow}>
          <Text style={[styles.section, { color: theme.text }]}>My badges</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Show all badges" onPress={() => router.push('/badges')} hitSlop={8}>
            <View style={[styles.showAll, { backgroundColor: theme.surface, borderColor: theme.border }]}><Text style={{ color: theme.text, fontWeight: '900', fontSize: 14 }}>{`Show all (${earned}/${ACHIEVEMENTS.length}) ›`}</Text></View>
          </Pressable>
        </View>
        <View style={styles.badges}>
          {preview.map((a) => <BadgeTile key={a.id} a={a} got={a.unlocked(state)} onPress={() => setSelectedBadge(a)} />)}
        </View>

        <Card style={styles.soundRow}>
          <View style={styles.flex}>
            <Text style={[styles.soundTitle, { color: theme.text }]}>Sound & music</Text>
            <Text style={{ color: theme.textMuted, fontSize: 12 }}>Answer sounds, quiz music and vibration</Text>
          </View>
          <Switch
            value={state.soundOn}
            onValueChange={setSound}
            trackColor={{ true: theme.secondary }}
            accessibilityLabel="Sound and music"
          />
        </Card>

        <ThemePicker />

        <Button label="⚙️  Settings" variant="secondary" onPress={() => router.push('/settings')} />
        <Button label="Log out" variant="ghost" onPress={confirmLogout} />
      </ScrollView>
      <BadgeDetailsDialog badge={selectedBadge} onClose={() => setSelectedBadge(null)} />
      <ConfirmDialog
        visible={logoutOpen}
        title="Leaving already?"
        message="Your progress is saved to your account. Log back in any time to pick up where you stopped."
        confirmLabel="Yes, log out"
        onCancel={() => setLogoutOpen(false)}
        onConfirm={() => {
          setLogoutOpen(false);
          void logOut();
        }}
      />
      <Modal
        visible={photoOptionsOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPhotoOptionsOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.photoDialog, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.dialogTitle, { color: theme.text }]}>Profile photo</Text>
            <Text style={[styles.dialogMessage, { color: theme.textMuted }]}>Choose a photo for your profile.</Text>
            <Button label="Take a photo" onPress={() => choosePhoto('camera')} style={styles.dialogButton} />
            <Button label="Choose from gallery" variant="secondary" onPress={() => choosePhoto('gallery')} style={styles.dialogButton} />
            {hasCustomPhoto ? (
              <Button label="Remove photo" variant="ghost" onPress={clearPhoto} style={styles.dialogButton} />
            ) : null}
            <Button label="Cancel" variant="ghost" onPress={() => setPhotoOptionsOpen(false)} style={styles.dialogButton} />
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

function Stat({ label, value, divider }: { label: string; value: string; divider?: boolean }) {
  const theme = useTheme();
  return (
    <View style={styles.statHalf}>
      {divider ? <View style={[styles.divider, { backgroundColor: theme.border }]} /> : null}
      <Text style={{ color: theme.textMuted, fontWeight: '700' }}>{label}</Text>
      <Text style={{ color: theme.text, fontSize: 22, fontWeight: '900' }}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm, paddingBottom: spacing.xl },
  top: { alignItems: 'center', gap: 4 },
  avatarWrap: { marginBottom: spacing.sm },
  uploadOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 999, alignItems: 'center', justifyContent: 'center', gap: 3, opacity: 0.92 },
  uploadLabel: { fontSize: 10, fontWeight: '900' },
  edit: {
    position: 'absolute', right: -2, bottom: -2, width: 32, height: 32, borderRadius: radius.pill,
    borderWidth: 3, alignItems: 'center', justifyContent: 'center',
  },
  editIcon: { color: '#FFFFFF', fontWeight: '900' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  name: { fontSize: 22, fontWeight: '900' },
  editForm: { alignSelf: 'stretch', gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
  statsCard: { flexDirection: 'row', paddingHorizontal: 0, paddingVertical: spacing.sm },
  statHalf: { width: '50%', alignItems: 'center', gap: 0, paddingHorizontal: spacing.sm },
  divider: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 2, borderRadius: 1 },
  section: { fontSize: 20, fontWeight: '900' },
  showAll: { borderRadius: radius.pill, borderWidth: 1, borderBottomWidth: 3, paddingHorizontal: spacing.md, paddingVertical: 6 },
  soundRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  soundTitle: { fontSize: 17, fontWeight: '800' },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.sm },
  modalBackdrop: { flex: 1, justifyContent: 'center', padding: spacing.lg, backgroundColor: 'rgba(0,0,0,0.55)' },
  photoDialog: { borderRadius: radius.lg, borderWidth: 2, borderBottomWidth: 4, padding: spacing.md, gap: spacing.sm },
  dialogTitle: { fontSize: 22, fontWeight: '900', textAlign: 'center' },
  dialogMessage: { textAlign: 'center', marginBottom: spacing.xs },
  dialogButton: { alignSelf: 'stretch' },
});
