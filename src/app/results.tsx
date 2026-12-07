import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { isInterstitialLevel } from '@/ads/adFrequency';
import { BannerSlot } from '@/ads/BannerSlot';
import { RewardedInterstitialPrompt } from '@/ads/RewardedInterstitialPrompt';
import { useInterstitialGate } from '@/ads/useInterstitialGate';
import { useRewardedAction } from '@/ads/useRewardedAction';
import { useAuth } from '@/auth/AuthContext';
import { useProfile } from '@/auth/ProfileContext';
import { LeaderboardPopup } from '@/components/LeaderboardPopup';
import { Icon3D, type Icon3DName } from '@/components/Icon3D';
import { Confetti, Floating } from '@/components/Motion';
import { Button, CoinBadge, Screen } from '@/components/ui';
import { useCatalog } from '@/game/CatalogContext';
import { useGame } from '@/game/GameContext';
import { dayKey, updateDailyCoins } from '@/services/dailyStatsService';
import { submitGame } from '@/services/gameSync';
import type { Boards } from '@/services/leaderboardService';
import { radius, spacing, useTheme } from '@/theme';

const CHEERS = ['Almost!', 'Nice job!', 'Awesome!', 'Genius! 🌟'];

export default function Results() {
  const p = useLocalSearchParams<{
    category: string; level: string; correct: string; total: string; coins: string; stars: string; score: string;
  }>();
  const router = useRouter();
  const theme = useTheme();
  const { state, addCoins } = useGame();
  const { getCategory, status } = useCatalog();
  const rewarded = useRewardedAction();
  const continueAfterInterstitial = useInterstitialGate();
  const [doubled, setDoubled] = useState(false);
  const { user } = useAuth();
  const profile = useProfile();
  const [boards, setBoards] = useState<Boards | null>(null);
  const [boardOpen, setBoardOpen] = useState(false);
  const submission = useRef<Promise<Boards | null> | null>(null);

  // Count this game's score once, then pop the leaderboard up (silently skipped when offline).
  const uid = user?.uid;
  const myName = profile.name || 'Player';
  const gained = Math.max(0, Math.round(Number(p.score)) || 0);
  useEffect(() => {
    if (!uid) return;
    // The ref keeps a single submission per screen even if this effect re-runs.
    submission.current ??= submitGame(uid, myName, {
      category: p.category ?? '',
      level,
      score: gained,
      stars,
      correct: Number(p.correct) || 0,
      questions: Number(p.total) || 0,
      coinsEarned: coins,
      coinsBalance: state.coins,
      highestScoreAllTime: Math.max(gained, ...state.scores.map((x) => x.score)),
    });
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    submission.current.then(
      (b) => {
        if (!alive || !b) return;
        setBoards(b);
        timer = setTimeout(() => setBoardOpen(true), 1600); // let the stars land first
      },
      () => {},
    );
    return () => { alive = false; if (timer) clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- submit once per screen; name/score are fixed for this game
  }, [uid]);

  // Coins can still change on this screen (double-coins ad, bonus prompt): keep today's stored balance current.
  const playDay = useRef(dayKey());
  useEffect(() => {
    if (!uid) return;
    const t = setTimeout(() => { updateDailyCoins(uid, playDay.current, state.coins).catch(() => {}); }, 3000);
    return () => clearTimeout(t);
  }, [uid, state.coins]);

  const onBonus = useCallback((c: number) => addCoins(c), [addCoins]);

  const cat = getCategory(p.category ?? '');
  const level = Number(p.level);
  const stars = Number(p.stars);
  const coins = Number(p.coins);
  if (status === 'loading') return <Screen><View /></Screen>;
  if (!cat || !Number.isInteger(level)) return <Redirect href="/home" />;

  const passed = stars > 0;
  const hasNext = passed && level < cat.totalLevels;
  const goQuiz = (lvl: number) =>
    router.replace({ pathname: '/quiz', params: { category: cat.id, level: String(lvl) } });

  const onNext = () => continueAfterInterstitial(state.levelsCompleted, () => goQuiz(level + 1));

  const shownCoins = doubled ? coins * 2 : coins;

  return (
    <Screen bottom={<BannerSlot />}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <Animated.View entering={FadeInDown} style={[styles.chip, { backgroundColor: cat.color }]}>
          <Text style={styles.chipText}>{cat.icon}  {cat.name} · Level {level}</Text>
        </Animated.View>

        <Animated.View entering={ZoomIn.springify()}>
          <Floating amplitude={8}>
            <Icon3D name={passed ? 'trophy' : 'owl'} size={116} />
          </Floating>
        </Animated.View>

        <Text style={[styles.title, { color: theme.text }]}>{passed ? CHEERS[stars] : 'Almost there!'}</Text>
        <Text style={[styles.sub, { color: theme.textMuted }]}>
          {passed ? 'You finished the level.' : 'Practice makes perfect, give it another go!'}
        </Text>

        <View style={styles.starsRow} accessibilityLabel={`${stars} of 3 stars`}>
          {[0, 1, 2].map((i) => (
            <Animated.View key={i} entering={ZoomIn.delay(350 + i * 250).springify()}>
              <Icon3D
                name="star"
                size={i === 1 ? 70 : 54}
                style={{ opacity: i < stars ? 1 : 0.2, marginTop: i === 1 ? 0 : 12 }}
              />
            </Animated.View>
          ))}
        </View>

        <Animated.View entering={FadeInDown.delay(900)} style={styles.tiles}>
          <StatTile icon="bulb" value={`${p.correct}/${p.total}`} label="Correct" color={theme.secondary} />
          <StatTile icon="rocket" value={String(p.score)} label="Score" color={theme.primary} />
          <StatTile key={`c-${doubled}`} icon="coin" value={`+${shownCoins}`} label="Coins" color={theme.gold} bounce={doubled} />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(1050)} style={styles.balance}>
          <Text style={{ color: theme.textMuted, fontWeight: '700' }}>Your balance</Text>
          <CoinBadge coins={state.coins} />
        </Animated.View>

        {coins > 0 && !doubled ? (
          <Animated.View entering={FadeInDown.delay(1150)} style={styles.full}>
            <Button
              label={`🎬 Watch ad to double coins (+${coins})`}
              variant="secondary"
              hint={rewarded.ready ? undefined : 'Ad not ready'}
              disabled={!rewarded.ready}
              onPress={() => rewarded.watch(() => { addCoins(coins); setDoubled(true); })}
            />
          </Animated.View>
        ) : null}
      </ScrollView>

      {/* Actions stay pinned below the scrolling content; extra space keeps them clear of the banner */}
      <View style={styles.actions}>
        {hasNext ? (
          <Button label="Next Level ▶" onPress={onNext} />
        ) : (
          <Button label="Retry" onPress={() => goQuiz(level)} />
        )}
        <View style={styles.row}>
          {hasNext ? <Button label="Retry" variant="secondary" onPress={() => goQuiz(level)} style={styles.half} /> : null}
          <Button label="🏠 Home" variant="ghost" onPress={() => router.replace('/home')} style={hasNext ? styles.half : styles.full} />
        </View>
      </View>

      {passed ? <Confetti /> : null}

      {uid ? (
        <LeaderboardPopup
          visible={boardOpen}
          boards={boards}
          myUid={uid}
          myPhoto={profile.photo}
          onClose={() => setBoardOpen(false)}
        />
      ) : null}

      <RewardedInterstitialPrompt
        enabled={passed && !isInterstitialLevel(state.levelsCompleted)}
        onReward={onBonus}
      />
    </Screen>
  );
}

function StatTile({
  icon, value, label, color, bounce = false,
}: { icon: Icon3DName; value: string; label: string; color: string; bounce?: boolean }) {
  const theme = useTheme();
  return (
    <Animated.View
      entering={bounce ? ZoomIn.springify() : undefined}
      style={[styles.tile, { backgroundColor: theme.surface, borderColor: color }]}
    >
      <Icon3D name={icon} size={34} />
      <Text style={[styles.tileValue, { color: theme.text }]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      <Text style={{ color: theme.textMuted, fontSize: 12, fontWeight: '700' }}>{label}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, paddingVertical: spacing.md },
  chip: { borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 4 },
  chipText: { color: '#FFFFFF', fontWeight: '900', fontSize: 13 },
  title: { fontSize: 30, fontWeight: '900' },
  sub: { textAlign: 'center' },
  starsRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center', gap: 4, marginVertical: spacing.xs },
  tiles: { flexDirection: 'row', gap: spacing.sm, width: '100%' },
  tile: {
    flex: 1, alignItems: 'center', gap: 2, borderRadius: radius.lg, borderWidth: 2, borderBottomWidth: 5,
    paddingVertical: spacing.sm, paddingHorizontal: 4,
  },
  tileValue: { fontSize: 22, fontWeight: '900' },
  balance: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  full: { width: '100%', flex: undefined },
  half: { flex: 1 },
  row: { flexDirection: 'row', gap: spacing.sm },
  actions: { gap: spacing.sm, paddingTop: spacing.sm, paddingBottom: spacing.lg },
});
