import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRewardedAction } from '@/ads/useRewardedAction';
import { Header } from '@/components/Header';
import { Icon3D } from '@/components/Icon3D';
import { RewardDialog } from '@/components/RewardDialog';
import { Button, Card, Screen } from '@/components/ui';
import { DAILY_REWARD, HINT_COST, REWARDED_COINS } from '@/game/constants';
import { useGame } from '@/game/GameContext';
import { useNotifications } from '@/game/NotificationContext';
import { formatCountdown } from '@/game/logic';
import { spacing, useTheme } from '@/theme';

export default function Coins() {
  const theme = useTheme();
  const { state, addCoins, claimDaily, dailyAvailableInMs } = useGame();
  const { notifications } = useNotifications();
  const lastDecay = notifications.find((notification) => notification.kind === 'decay');
  const rewarded = useRewardedAction();
  const wait = dailyAvailableInMs();
  const [rewardOpen, setRewardOpen] = useState(false);

  return (
    <Screen>
      <Header title="Coins" showBack={false} />
      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        <Card style={styles.balance}>
          <View style={styles.balanceTop}>
            <View style={[styles.coinIcon, { backgroundColor: theme.background }]}><Icon3D name="coin" size={44} /></View>
            <View style={styles.balanceAmount}>
              <Text style={{ color: theme.textMuted, fontWeight: '700', fontSize: 13 }}>COIN BALANCE</Text>
              <Text style={[styles.big, { color: theme.text }]}>{state.coins}</Text>
            </View>
          </View>
          <View style={[styles.decayInfo, { backgroundColor: theme.background }]}>
            <View style={styles.decayIcon}><Icon3D name="flame" size={20} /></View>
            <View style={styles.decayText}>
              <Text style={[styles.decayTitle, { color: theme.text }]}>Last coin decay</Text>
              <Text numberOfLines={2} style={{ color: theme.textMuted, fontSize: 13 }}>
                {lastDecay ? `${lastDecay.message} · ${new Date(lastDecay.createdAt).toLocaleDateString()}` : 'No coins lost to decay yet.'}
              </Text>
            </View>
          </View>
        </Card>

        <Card style={styles.gap}>
          <View style={styles.titleRow}><Icon3D name="gift" size={36} /><Text style={[styles.title, { color: theme.text }]}>Daily reward</Text></View>
          <Text style={{ color: theme.textMuted }}>
            {wait === 0 ? `Claim ${DAILY_REWARD} free coins!` : `Next reward in ${formatCountdown(wait)}`}
          </Text>
          <Button
            label={wait === 0 ? `Claim ${DAILY_REWARD} 🪙` : 'Come back later'}
            disabled={wait > 0}
            onPress={() => { if (claimDaily()) setRewardOpen(true); }}
          />
        </Card>

        <Card style={styles.gap}>
          <View style={styles.titleRow}><Icon3D name="rocket" size={36} /><Text style={[styles.title, { color: theme.text }]}>Watch &amp; earn</Text></View>
          <Text style={{ color: theme.textMuted }}>Watch a short video to get {REWARDED_COINS} coins. Totally optional.</Text>
          <Button
            label={`Watch ad · +${REWARDED_COINS} 🪙`}
            variant="secondary"
            hint={rewarded.ready ? undefined : 'Ad not ready'}
            disabled={!rewarded.ready}
            onPress={() => rewarded.watch(() => addCoins(REWARDED_COINS))}
          />
        </Card>

        <Card style={styles.gap}>
          <Text style={[styles.title, { color: theme.text }]}>How to earn & spend</Text>
          <Line text="Correct answer" value="+10 🪙" />
          <Line text="Streak of 3+ in a row" value="bonus up to +10" />
          <Line text="50/50 hint" value={`-${HINT_COST.fifty} 🪙`} />
          <Line text="Skip question" value={`-${HINT_COST.skip} 🪙`} />
        </Card>
      </ScrollView>
      <RewardDialog visible={rewardOpen} coins={DAILY_REWARD} onClose={() => setRewardOpen(false)} />
    </Screen>
  );
}

function Line({ text, value }: { text: string; value: string }) {
  const theme = useTheme();
  return (
    <View style={styles.line}>
      <Text style={{ color: theme.textMuted }}>{text}</Text>
      <Text style={{ color: theme.text, fontWeight: '800' }}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md, paddingBottom: spacing.lg },
  balance: { gap: spacing.sm, padding: spacing.md },
  balanceTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  coinIcon: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  balanceAmount: { alignItems: 'flex-start', gap: 0 },
  big: { fontSize: 36, fontWeight: '900', lineHeight: 40 },
  decayInfo: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch', gap: spacing.sm, borderRadius: 14, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  decayIcon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  decayText: { flex: 1, gap: 1 },
  decayTitle: { fontSize: 13, fontWeight: '800' },
  gap: { gap: spacing.sm },
  title: { fontSize: 18, fontWeight: '900' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  line: { flexDirection: 'row', justifyContent: 'space-between' },
});
