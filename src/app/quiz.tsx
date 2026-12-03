import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Redirect, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useRewardedAction } from '@/ads/useRewardedAction';
import { Header } from '@/components/Header';
import { OfflineNotice, Skeleton } from '@/components/Feedback';
import { Button, Card, CoinBadge, Screen } from '@/components/ui';
import { HINT_COST, LIVES_PER_LEVEL, SECONDS_PER_QUESTION } from '@/game/constants';
import { useGame } from '@/game/GameContext';
import { useCatalog } from '@/game/CatalogContext';
import type { Category, Question } from '@/game/types';
import { getQuestions } from '@/services/questionService';
import { useQuizSession } from '@/game/useQuizSession';
import { radius, spacing, useTheme } from '@/theme';

// NOTE: no banner/native/interstitial here - no ads during active gameplay.
// The only ads on this screen are user-initiated rewarded ads (free hint / extra life).

export default function Quiz() {
  const params = useLocalSearchParams<{ category: string; level: string }>();
  const category = params.category ?? '';
  const level = Number(params.level);
  const { status, getCategory, reload } = useCatalog();
  const cat = getCategory(category);
  const valid = Number.isInteger(level) && level >= 1;
  const [attempt, setAttempt] = useState(0);
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!cat || !valid || level > cat.totalLevels) return;
    let alive = true;
    getQuestions(cat.id, level).then(
      (q) => { if (alive) setQuestions(q); },
      () => { if (alive) setFailed(true); },
    );
    return () => { alive = false; };
  }, [cat, level, valid, attempt]);

  const retry = useCallback(() => {
    if (status === 'error') reload();
    setFailed(false);
    setQuestions(null);
    setAttempt((n) => n + 1);
  }, [status, reload]);

  if (status === 'error' || failed) {
    return <Screen><Header title="Quiz" /><OfflineNotice onRetry={retry} /></Screen>;
  }
  if (status === 'ready' && (!cat || !valid || level > cat.totalLevels)) return <Redirect href="/categories" />;
  if (!cat || !questions) {
    return (
      <Screen>
        <Header title="Loading…" />
        <Skeleton height={10} radius={5} />
        <Skeleton height={110} radius={16} style={{ marginTop: spacing.lg }} />
        <View style={{ marginTop: spacing.md, gap: spacing.sm }}>
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} height={54} radius={radius.md} />)}
        </View>
      </Screen>
    );
  }
  return <QuizBody cat={cat} level={level} questions={questions} />;
}

function QuizBody({ cat, level, questions }: { cat: Category; level: number; questions: Question[] }) {
  const router = useRouter();
  const theme = useTheme();
  const { state: game, addCoins, spendCoins, completeLevel } = useGame();
  const rewarded = useRewardedAction();

  const session = useQuizSession({ questions, paused: rewarded.showing, onCoins: addCoins });
  const { state: s, question } = session;

  const haptic = (type: Haptics.NotificationFeedbackType) => {
    if (game.soundOn) void Haptics.notificationAsync(type);
  };

  // Haptic on timeout
  useEffect(() => {
    if (s.selected === -1) haptic(Haptics.NotificationFeedbackType.Warning);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.selected, s.index]);

  // Timer bar
  const bar = useSharedValue(1);
  useEffect(() => {
    bar.set(withTiming(s.timeLeft / SECONDS_PER_QUESTION, { duration: 100 }));
  }, [s.timeLeft, bar]);
  const barStyle = useAnimatedStyle(() => ({ width: `${Math.max(0, bar.value) * 100}%` }));

  // Shake on wrong answer
  const shake = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

  const onAnswer = (i: number) => {
    const ok = session.answer(i);
    haptic(ok ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error);
    if (!ok) shake.set(withSequence(withTiming(-8, { duration: 50 }), withTiming(8, { duration: 80 }), withTiming(0, { duration: 50 })));
  };

  // Level finished -> save and go to results (once)
  const finished = useRef(false);
  useEffect(() => {
    if (s.phase !== 'done' || finished.current) return;
    finished.current = true;
    const { stars, score } = session.result;
    completeLevel(cat.id, level, stars, score);
    router.replace({
      pathname: '/results',
      params: {
        category: cat.id,
        level: String(level),
        correct: String(s.correct),
        total: String(s.total),
        coins: String(s.coinsEarned),
        stars: String(stars),
        score: String(score),
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.phase]);

  const canHint = s.phase === 'answering';

  const buyFifty = () => {
    if (spendCoins(HINT_COST.fifty)) session.applyFifty();
  };
  const buySkip = () => {
    if (spendCoins(HINT_COST.skip)) session.applySkip();
  };
  const confirmQuit = () =>
    Alert.alert('Quit level?', 'Your progress in this level will be lost.', [
      { text: 'Keep playing', style: 'cancel' },
      { text: 'Quit', style: 'destructive', onPress: () => router.replace('/home') },
    ]);

  if (s.phase === 'done') return <Screen><View /></Screen>;

  return (
    <Screen>
      <Stack.Screen options={{ gestureEnabled: false }} />
      <Header title={`${cat.name} · L${level}`} onBack={confirmQuit} />

      <View style={styles.stats}>
        <Text style={[styles.lives]}>
          {Array.from({ length: LIVES_PER_LEVEL }, (_, i) => (i < s.lives ? '❤️' : '🖤')).join('')}
        </Text>
        <Text style={{ color: theme.textMuted, fontWeight: '700' }}>
          {s.index + 1}/{s.total}{s.streak >= 3 ? `  🔥${s.streak}` : ''}
        </Text>
        <CoinBadge coins={game.coins} />
      </View>

      <View style={[styles.track, { backgroundColor: theme.border }]}>
        <Animated.View
          style={[styles.fill, { backgroundColor: s.timeLeft <= 5 ? theme.danger : theme.secondary }, barStyle]}
        />
      </View>
      <Text style={{ color: theme.textMuted, textAlign: 'right', marginTop: 2 }}>{Math.ceil(s.timeLeft)}s</Text>

      <Animated.View key={question.id} entering={FadeIn} style={shakeStyle}>
        <Card style={styles.qCard}>
          <Text style={[styles.question, { color: theme.text }]}>{question.text}</Text>
        </Card>
      </Animated.View>

      <View style={styles.options}>
        {question.options.map((opt, i) => {
          if (s.removed.includes(i)) return <View key={i} style={styles.optionGap} />;
          const revealed = s.phase !== 'answering';
          const isCorrect = i === question.correctIndex;
          const isWrongPick = revealed && s.selected === i && !isCorrect;
          const bg = revealed && isCorrect ? theme.success : isWrongPick ? theme.danger : theme.surface;
          const fg = revealed && (isCorrect || isWrongPick) ? '#FFFFFF' : theme.text;
          return (
            <Pressable
              key={i}
              accessibilityRole="button"
              disabled={revealed}
              onPress={() => onAnswer(i)}
              style={[styles.option, { backgroundColor: bg, borderColor: theme.border }]}
            >
              <Text style={[styles.optionText, { color: fg }]}>{opt}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.hints}>
        <Button
          label={`50/50 · ${HINT_COST.fifty}🪙`}
          variant="secondary"
          disabled={!canHint || s.removed.length > 0 || game.coins < HINT_COST.fifty}
          onPress={buyFifty}
          style={styles.hintBtn}
        />
        <Button
          label={`Skip · ${HINT_COST.skip}🪙`}
          variant="secondary"
          disabled={!canHint || game.coins < HINT_COST.skip}
          onPress={buySkip}
          style={styles.hintBtn}
        />
        <Button
          label="🎬 Free hint"
          hint={rewarded.ready ? undefined : 'Ad not ready'}
          disabled={!canHint || s.removed.length > 0 || !rewarded.ready}
          onPress={() => rewarded.watch(session.applyFifty)}
          style={styles.hintBtn}
        />
      </View>

      {s.phase === 'noLives' ? (
        <View style={styles.overlay}>
          <Card style={styles.dialog}>
            <Text style={styles.big}>💔</Text>
            <Text style={[styles.dialogTitle, { color: theme.text }]}>Out of lives</Text>
            <Button
              label="🎬 Watch ad: +1 life & continue"
              hint={rewarded.ready ? undefined : 'Ad not ready'}
              disabled={!rewarded.ready}
              onPress={() => rewarded.watch(session.extraLife)}
            />
            <Button label="End level" variant="ghost" onPress={session.giveUp} />
          </Card>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  lives: { fontSize: 20 },
  track: { height: 10, borderRadius: 5, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 5 },
  qCard: { marginTop: spacing.sm, minHeight: 110, justifyContent: 'center' },
  question: { fontSize: 20, fontWeight: '800', textAlign: 'center' },
  options: { marginTop: spacing.md, gap: spacing.sm },
  option: { borderRadius: radius.md, borderWidth: 2, paddingVertical: 14, paddingHorizontal: spacing.md },
  optionGap: { height: 54 },
  optionText: { fontSize: 17, fontWeight: '700', textAlign: 'center' },
  hints: { flexDirection: 'row', gap: spacing.sm, marginTop: 'auto', paddingVertical: spacing.md },
  hintBtn: { flex: 1, paddingHorizontal: spacing.sm },
  overlay: {
    position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  dialog: { width: '100%', maxWidth: 360, alignItems: 'stretch', gap: spacing.sm },
  big: { fontSize: 48, textAlign: 'center' },
  dialogTitle: { fontSize: 22, fontWeight: '900', textAlign: 'center' },
});
