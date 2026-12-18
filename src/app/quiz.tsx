import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Redirect, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  FadeInDown,
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { playCorrect, playWrong, startMusic, stopMusic } from '@/audio/sound';
import { useRewardedAction } from '@/ads/useRewardedAction';
import { Header } from '@/components/Header';
import { Icon3D } from '@/components/Icon3D';
import { CoinPop, Pulse } from '@/components/Motion';
import { HintButton } from '@/components/quiz/HintButton';
import { QuitDialog } from '@/components/quiz/QuitDialog';
import { QuizOption, type OptionState } from '@/components/quiz/QuizOption';
import { OfflineNotice, Skeleton } from '@/components/Feedback';
import { Button, Card, CoinBadge, Screen } from '@/components/ui';
import { HINT_COST, LIVES_PER_LEVEL, SECONDS_PER_QUESTION } from '@/game/constants';
import { coinsForCorrect } from '@/game/logic';
import { useGame } from '@/game/GameContext';
import { useCatalog } from '@/game/CatalogContext';
import type { Category, Question } from '@/game/types';
import { getQuestions } from '@/services/questionService';
import { track } from '@/services/telemetry';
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

const PRAISE = ['Awesome!', 'Great job!', 'Nice one!', 'Brilliant!', 'You got it!'];

function QuizBody({ cat, level, questions }: { cat: Category; level: number; questions: Question[] }) {
  const router = useRouter();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { state: game, addCoins, spendCoins, completeLevel } = useGame();
  const rewarded = useRewardedAction();
  const [quitOpen, setQuitOpen] = useState(false);
  const leaving = useRef(false);

  const session = useQuizSession({ questions, paused: rewarded.showing || quitOpen, onCoins: addCoins });
  const { state: s, question } = session;

  const haptic = (type: Haptics.NotificationFeedbackType) => {
    if (game.soundOn) void Haptics.notificationAsync(type);
  };

  // Light background music while the quiz is on screen (pauses during an opt-in ad or when sound is off).
  const musicOn = game.soundOn && !rewarded.showing;
  useEffect(() => {
    if (!musicOn) return;
    startMusic();
    const sub = AppState.addEventListener('change', (next) => (next === 'active' ? startMusic() : stopMusic()));
    return () => { sub.remove(); stopMusic(); };
  }, [musicOn]);

  // Haptic and sound on timeout
  useEffect(() => {
    if (s.selected === -1) {
      haptic(Haptics.NotificationFeedbackType.Warning);
      if (game.soundOn) playWrong();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.selected, s.index]);

  // Timer bar
  const bar = useSharedValue(1);
  useEffect(() => {
    bar.set(withTiming(s.timeLeft / SECONDS_PER_QUESTION, { duration: 100 }));
  }, [s.timeLeft, bar]);
  const barStyle = useAnimatedStyle(() => ({ width: `${Math.max(0, bar.value) * 100}%` }));
  const timeColor = s.timeLeft > 8 ? theme.success : s.timeLeft > 4 ? theme.gold : theme.danger;

  // Shake the question card on a wrong answer / timeout
  const shake = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

  const [pop, setPop] = useState<{ id: number; amount: number } | null>(null);

  const onAnswer = (i: number) => {
    const gain = coinsForCorrect(s.streak + 1);
    const ok = session.answer(i);
    if (ok) {
      setPop((p) => ({ id: (p?.id ?? 0) + 1, amount: gain }));
    } else {
      shake.set(withSequence(withTiming(-8, { duration: 50 }), withTiming(8, { duration: 80 }), withTiming(0, { duration: 50 })));
    }
    haptic(ok ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error);
    if (game.soundOn) (ok ? playCorrect : playWrong)();
  };

  // Level finished -> save and go to results (once)
  const finished = useRef(false);
  useEffect(() => {
    if (s.phase !== 'done' || finished.current) return;
    finished.current = true;
    leaving.current = true;
    const { stars, score } = session.result;
    completeLevel(cat.id, level, stars, score);
    track('level_end', { level_name: `${cat.id}-${level}`, category: cat.id, level, success: stars > 0, stars, score, correct: s.correct, questions: s.total });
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

  // Leaving mid-game: header back button AND the Android hardware/gesture back both ask first.
  const askToQuit = useCallback(() => setQuitOpen(true), []);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (leaving.current) return false;
      setQuitOpen((open) => !open); // pressing back again on the dialog = "keep playing"
      return true;
    });
    return () => sub.remove();
  }, []);

  const quit = () => {
    leaving.current = true;
    setQuitOpen(false);
    if (router.canGoBack()) router.back();
    else router.replace('/home');
  };

  const canHint = s.phase === 'answering' && !quitOpen;
  const buyFifty = () => { if (spendCoins(HINT_COST.fifty)) session.applyFifty(); };
  const buySkip = () => { if (spendCoins(HINT_COST.skip)) session.applySkip(); };

  if (s.phase === 'done') return <Screen><View /></Screen>;

  const revealed = s.phase !== 'answering';
  const gotItRight = revealed && s.selected === question.correctIndex;
  const optionState = (i: number): OptionState => {
    if (!revealed) return 'idle';
    if (i === question.correctIndex) return 'correct';
    if (s.selected === i) return 'wrong';
    return 'dim';
  };

  return (
    <Screen>
      <Stack.Screen options={{ gestureEnabled: false }} />
      <Header title={`${cat.name} · L${level}`} onBack={askToQuit} />

      <View style={styles.stats}>
        <View style={styles.lives} accessibilityLabel={`${s.lives} lives left`}>
          {Array.from({ length: LIVES_PER_LEVEL }, (_, i) => (
            // key changes when a heart is lost, which replays the pop animation
            <Animated.View key={`${i}-${i < s.lives}`} entering={ZoomIn.springify()}>
              <Icon3D name={i < s.lives ? 'heart' : 'heartEmpty'} size={32} />
            </Animated.View>
          ))}
        </View>
        {s.streak >= 3 ? (
          <Animated.View entering={ZoomIn.springify()} style={[styles.streak, { backgroundColor: theme.primary + '26' }]}>
            <Icon3D name="flame" size={24} />
            <Text style={{ color: theme.text, fontWeight: '900' }}>{s.streak} streak</Text>
          </Animated.View>
        ) : null}
        <CoinBadge coins={game.coins} />
      </View>

      {/* Question progress dots */}
      <View style={styles.dots} accessibilityLabel={`Question ${s.index + 1} of ${s.total}`}>
        {Array.from({ length: s.total }, (_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              { backgroundColor: i < s.index ? theme.secondary : i === s.index ? theme.primary : theme.border },
              i === s.index && styles.dotActive,
            ]}
          />
        ))}
      </View>

      {/* Timer */}
      <View style={styles.timerRow}>
        <View style={[styles.track, { backgroundColor: theme.border }]}>
          <Animated.View style={[styles.fill, { backgroundColor: timeColor }, barStyle]} />
        </View>
        <Pulse active={s.timeLeft <= 5 && s.phase === 'answering'}>
          <View style={[styles.clock, { borderColor: timeColor, backgroundColor: theme.surface }]}>
            <Text style={{ color: timeColor, fontWeight: '900', fontSize: 16 }}>{Math.ceil(s.timeLeft)}</Text>
          </View>
        </Pulse>
      </View>

      {/* Question */}
      <Animated.View key={question.id} entering={FadeInDown.springify().damping(14)} style={shakeStyle}>
        <Card style={styles.qCard}>
          <View style={[styles.qChip, { backgroundColor: cat.color }]}>
            <Text style={styles.qChipText}>{cat.icon}  Question {s.index + 1}</Text>
          </View>
          <Text style={[styles.question, { color: theme.text }]}>{question.text}</Text>
        </Card>
      </Animated.View>

      {/* Feedback line: praise, explanation or the right answer */}
      <View style={styles.feedback}>
        {revealed ? (
          <Animated.View key={`fb-${question.id}`} entering={ZoomIn.springify()} style={styles.feedbackInner}>
            <Icon3D name={gotItRight ? 'star' : s.selected === -1 ? 'flame' : 'bulb'} size={30} />
            <Text style={[styles.feedbackText, { color: gotItRight ? theme.success : theme.danger }]} numberOfLines={3}>
              {gotItRight
                ? `${PRAISE[s.index % PRAISE.length]}${question.explanation ? ` ${question.explanation}` : ''}`
                : `${s.selected === -1 ? "Time's up!" : 'Oops!'} ${question.explanation ?? `Answer: ${question.options[question.correctIndex]}`}`}
            </Text>
          </Animated.View>
        ) : null}
      </View>

      {/* Answers */}
      <View key={`opts-${question.id}`} style={styles.options}>
        {question.options.map((opt, i) => (
          <QuizOption
            key={i}
            index={i}
            text={opt}
            state={optionState(i)}
            removed={s.removed.includes(i)}
            disabled={revealed || quitOpen}
            onPress={() => onAnswer(i)}
          />
        ))}
      </View>

      {/* Hints: sit above the system navigation bar */}
      <View style={[styles.hints, { paddingBottom: Math.max(insets.bottom, spacing.sm) + spacing.xs }]}>
        <HintButton
          icon="bulb"
          label="50/50"
          cost={HINT_COST.fifty}
          affordable={game.coins >= HINT_COST.fifty}
          disabled={!canHint || s.removed.length > 0 || game.coins < HINT_COST.fifty}
          onPress={buyFifty}
        />
        <HintButton
          icon="rocket"
          label="Skip"
          cost={HINT_COST.skip}
          affordable={game.coins >= HINT_COST.skip}
          disabled={!canHint || game.coins < HINT_COST.skip}
          onPress={buySkip}
        />
        <HintButton
          icon="gift"
          label="Free hint"
          caption={rewarded.ready ? 'Watch ad' : 'Ad not ready'}
          disabled={!canHint || s.removed.length > 0 || !rewarded.ready}
          onPress={() => rewarded.watch(session.applyFifty)}
        />
      </View>

      {pop ? <CoinPop key={pop.id} amount={pop.amount} /> : null}

      {s.phase === 'noLives' && !quitOpen ? (
        <View style={styles.overlay}>
          <Animated.View entering={ZoomIn.springify()} style={styles.dialogWrap}>
            <Card style={styles.dialog}>
              <View style={styles.center}><Icon3D name="heartEmpty" size={90} /></View>
              <Text style={[styles.dialogTitle, { color: theme.text }]}>Out of lives</Text>
              <Text style={{ color: theme.textMuted, textAlign: 'center' }}>Watch a short video to get 1 more life and keep going!</Text>
              <Button
                label="🎬 Watch ad: +1 life"
                hint={rewarded.ready ? undefined : 'Ad not ready'}
                disabled={!rewarded.ready}
                onPress={() => rewarded.watch(session.extraLife)}
              />
              <Button label="End level" variant="ghost" onPress={session.giveUp} />
            </Card>
          </Animated.View>
        </View>
      ) : null}

      {quitOpen ? <QuitDialog onKeepPlaying={() => setQuitOpen(false)} onQuit={quit} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  lives: { flexDirection: 'row', gap: 2 },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 2 },
  dots: { flexDirection: 'row', gap: 4, marginBottom: spacing.sm },
  dot: { flex: 1, height: 6, borderRadius: 3 },
  dotActive: { height: 8, marginTop: -1 },
  timerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  track: { flex: 1, height: 14, borderRadius: 7, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 7 },
  clock: { width: 44, height: 44, borderRadius: 22, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  qCard: { minHeight: 120, justifyContent: 'center', gap: spacing.sm },
  qChip: { alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 3 },
  qChipText: { color: '#FFFFFF', fontWeight: '900', fontSize: 12 },
  question: { fontSize: 21, fontWeight: '900', textAlign: 'center' },
  feedback: { minHeight: 48, justifyContent: 'center', marginVertical: 2 },
  feedbackInner: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, justifyContent: 'center' },
  feedbackText: { flexShrink: 1, fontWeight: '900', fontSize: 14, textAlign: 'center' },
  options: { gap: spacing.sm },
  hints: { flexDirection: 'row', gap: spacing.sm, marginTop: 'auto', paddingTop: spacing.sm },
  overlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  dialogWrap: { width: '100%', maxWidth: 360 },
  dialog: { alignItems: 'stretch', gap: spacing.sm },
  center: { alignItems: 'center' },
  dialogTitle: { fontSize: 22, fontWeight: '900', textAlign: 'center' },
});
