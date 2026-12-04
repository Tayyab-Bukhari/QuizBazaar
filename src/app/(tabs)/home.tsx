import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeInDown, FadeInUp, ZoomIn } from 'react-native-reanimated';
import { useProfile } from '@/auth/ProfileContext';
import { Avatar } from '@/components/Avatar';
import { Icon3D, type Icon3DName } from '@/components/Icon3D';
import { Floating, Pulse } from '@/components/Motion';
import { TapOwl } from '@/components/TapOwl';
import { RewardDialog } from '@/components/RewardDialog';
import { Button, Card, CoinBadge, Screen } from '@/components/ui';
import { ACHIEVEMENTS, totalStars } from '@/game/achievements';
import { DAILY_REWARD } from '@/game/constants';
import { FUN_FACTS } from '@/game/funFacts';
import { useGame } from '@/game/GameContext';
import { formatCountdown } from '@/game/logic';
import { radius, spacing, useTheme } from '@/theme';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return 'Good night';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function Home() {
  const router = useRouter();
  const theme = useTheme();
  const { state, dailyAvailableInMs, claimDaily } = useGame();
  const { name, photo } = useProfile();
  const [, tick] = useState(0);
  const [rewardOpen, setRewardOpen] = useState(false);
  const [speech, setSpeech] = useState<string | null>(null);
  const speechTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // show the owl's reply, then go back to the default greeting after a moment
  const say = useCallback((text: string) => {
    setSpeech(text);
    if (speechTimer.current) clearTimeout(speechTimer.current);
    speechTimer.current = setTimeout(() => setSpeech(null), 2500);
  }, []);
  useEffect(() => () => { if (speechTimer.current) clearTimeout(speechTimer.current); }, []);
  const [fact] = useState(() => FUN_FACTS[Math.floor(Math.random() * FUN_FACTS.length)]);

  // refresh the "come back in" label every minute
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 60000);
    return () => clearInterval(id);
  }, []);

  const wait = dailyAvailableInMs();
  const firstName = name.split(' ')[0];
  const badges = ACHIEVEMENTS.filter((a) => a.unlocked(state)).length;

  return (
    <Screen>
      <View style={styles.top}>
        <Pressable accessibilityRole="button" accessibilityLabel="Open profile" onPress={() => router.push('/profile')} style={styles.who}>
          <Avatar name={name} photo={photo} size={52} />
          <View style={styles.flex}>
            <Text style={{ color: theme.textMuted, fontSize: 13 }}>{greeting()} 👋</Text>
            <Text numberOfLines={1} style={[styles.name, { color: theme.text }]}>{name}</Text>
          </View>
        </Pressable>
        <CoinBadge coins={state.coins} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Mascot + speech bubble */}
        <Animated.View entering={FadeInUp} style={styles.hero}>
          <TapOwl size={130} onSay={say} />
          <View style={[styles.bubble, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={[styles.tail, { backgroundColor: theme.surface, borderColor: theme.border }]} />
            {speech ? (
              <Text style={[styles.bubbleTitle, { color: theme.text }]}>{speech}</Text>
            ) : (
              <>
                <Text style={[styles.bubbleTitle, { color: theme.text }]}>Hi {firstName}! I&apos;m Quizzy 🦉</Text>
                <Text style={{ color: theme.textMuted }}>Ready to test your brain and win coins? Tap me!</Text>
              </>
            )}
          </View>
        </Animated.View>

        <Button label="🚀  Play now" onPress={() => router.push('/categories')} />
        <Button label="🏆  Leaderboard" variant="secondary" onPress={() => router.push('/leaderboard')} />

        {/* Progress tiles */}
        <Text style={[styles.section, { color: theme.text }]}>My adventure</Text>
        <View style={styles.tiles}>
          <Tile icon="trophy" value={state.levelsCompleted} label="Levels won" color="#F5B301" delay={0} />
          <Tile icon="star" value={totalStars(state)} label="Stars" color="#F2762E" delay={80} />
          <Tile icon="medal" value={`${badges}/${ACHIEVEMENTS.length}`} label="Badges" color="#1F9AA3" delay={160} />
        </View>

        {/* Daily reward */}
        <Pulse active={wait === 0}>
          <Card style={[styles.daily, wait === 0 && { borderColor: theme.gold }]}>
            <Floating amplitude={6}>
              <Icon3D name="gift" size={72} />
            </Floating>
            <View style={styles.flex}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>Daily reward</Text>
              <Text style={{ color: theme.textMuted, marginBottom: spacing.sm }}>
                {wait === 0 ? `Your ${DAILY_REWARD} free coins are ready!` : `Next reward in ${formatCountdown(wait)}`}
              </Text>
              <Button
                label={wait === 0 ? `Claim ${DAILY_REWARD} 🪙` : 'Come back later'}
                disabled={wait > 0}
                onPress={() => { if (claimDaily()) setRewardOpen(true); }}
                style={styles.claim}
              />
            </View>
          </Card>
        </Pulse>

        {/* Fun fact */}
        <Animated.View entering={FadeInDown.delay(200)}>
          <Card style={styles.fact}>
            <Icon3D name="bulb" size={52} />
            <View style={styles.flex}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>Did you know?</Text>
              <Text style={{ color: theme.textMuted }}>{fact}</Text>
            </View>
          </Card>
        </Animated.View>
      </ScrollView>
      <RewardDialog visible={rewardOpen} coins={DAILY_REWARD} onClose={() => setRewardOpen(false)} />
    </Screen>
  );
}

function Tile({ icon, value, label, color, delay }: { icon: Icon3DName; value: number | string; label: string; color: string; delay: number }) {
  const theme = useTheme();
  return (
    <Animated.View entering={ZoomIn.delay(delay).springify()} style={styles.tileWrap}>
      <View style={[styles.tile, { backgroundColor: theme.surface, borderColor: color }]}>
        <Icon3D name={icon} size={44} />
        <Text style={[styles.tileValue, { color: theme.text }]}>{value}</Text>
        <Text style={{ color: theme.textMuted, fontSize: 12, fontWeight: '700' }}>{label}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
  name: { fontSize: 18, fontWeight: '900' },
  scroll: { gap: spacing.md, paddingVertical: spacing.md },
  hero: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  bubble: { flex: 1, borderRadius: radius.lg, borderWidth: 2, padding: spacing.md, gap: 2 },
  tail: {
    position: 'absolute', left: -9, top: 40, width: 16, height: 16, borderLeftWidth: 2, borderBottomWidth: 2,
    transform: [{ rotate: '45deg' }],
  },
  bubbleTitle: { fontSize: 17, fontWeight: '900' },
  section: { fontSize: 20, fontWeight: '900', marginTop: spacing.sm },
  tiles: { flexDirection: 'row', gap: spacing.sm },
  tileWrap: { flex: 1 },
  tile: { alignItems: 'center', gap: 2, borderRadius: radius.lg, borderWidth: 2, borderBottomWidth: 5, paddingVertical: spacing.md },
  tileValue: { fontSize: 22, fontWeight: '900' },
  daily: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  claim: { minHeight: 46, paddingVertical: 4 },
  cardTitle: { fontSize: 18, fontWeight: '900' },
  fact: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
