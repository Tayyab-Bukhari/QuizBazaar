import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react';
import { LIVES_PER_LEVEL, SECONDS_PER_QUESTION } from './constants';
import { coinsForCorrect, pickFiftyFiftyRemovals, scoreFor, starsFor } from './logic';
import type { Question } from './types';

type Phase = 'answering' | 'revealed' | 'noLives' | 'done';

interface State {
  index: number;
  lives: number;
  correct: number;
  streak: number;
  coinsEarned: number;
  secondsLeftTotal: number;
  timeLeft: number;
  selected: number | null; // -1 = timed out
  removed: number[];
  phase: Phase;
  total: number;
}

type Action =
  | { type: 'tick'; dt: number }
  | { type: 'answer'; selected: number; isCorrect: boolean; coins: number }
  | { type: 'advance' }
  | { type: 'fifty'; removed: number[] }
  | { type: 'skip' }
  | { type: 'extraLife' }
  | { type: 'giveUp' };

const freshQuestion = { timeLeft: SECONDS_PER_QUESTION, selected: null, removed: [] as number[] };

function next(s: State): State {
  if (s.index + 1 >= s.total) return { ...s, phase: 'done' };
  return { ...s, ...freshQuestion, index: s.index + 1, phase: 'answering' };
}

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'tick': {
      if (s.phase !== 'answering') return s;
      const timeLeft = s.timeLeft - a.dt;
      if (timeLeft > 0) return { ...s, timeLeft };
      // timeout = lose a life
      return { ...s, timeLeft: 0, selected: -1, streak: 0, lives: s.lives - 1, phase: 'revealed' };
    }
    case 'answer':
      if (s.phase !== 'answering') return s;
      return a.isCorrect
        ? {
            ...s,
            selected: a.selected,
            phase: 'revealed',
            correct: s.correct + 1,
            streak: s.streak + 1,
            coinsEarned: s.coinsEarned + a.coins,
            secondsLeftTotal: s.secondsLeftTotal + s.timeLeft,
          }
        : { ...s, selected: a.selected, phase: 'revealed', streak: 0, lives: s.lives - 1 };
    case 'advance':
      if (s.phase !== 'revealed') return s;
      return s.lives <= 0 ? { ...s, phase: 'noLives' } : next(s);
    case 'fifty':
      return s.phase === 'answering' ? { ...s, removed: a.removed } : s;
    case 'skip':
      return s.phase === 'answering' ? next(s) : s;
    case 'extraLife':
      return s.phase === 'noLives' ? next({ ...s, lives: 1 }) : s;
    case 'giveUp':
      return s.phase === 'noLives' ? { ...s, phase: 'done' } : s;
  }
}

interface Options {
  questions: Question[];
  /** Freeze the timer (e.g. while an ad is on screen). */
  paused: boolean;
  /** Called immediately for each correct answer so the global balance updates live. */
  onCoins: (amount: number) => void;
}

export function useQuizSession({ questions, paused, onCoins }: Options) {
  const [s, dispatch] = useReducer(reducer, {
    index: 0,
    lives: LIVES_PER_LEVEL,
    correct: 0,
    streak: 0,
    coinsEarned: 0,
    secondsLeftTotal: 0,
    phase: 'answering',
    total: questions.length,
    ...freshQuestion,
  });

  // Timer
  useEffect(() => {
    if (paused || s.phase !== 'answering') return;
    const id = setInterval(() => dispatch({ type: 'tick', dt: 0.1 }), 100);
    return () => clearInterval(id);
  }, [paused, s.phase, s.index]);

  // After revealing the answer, move on.
  useEffect(() => {
    if (s.phase !== 'revealed') return;
    const id = setTimeout(() => dispatch({ type: 'advance' }), 1000);
    return () => clearTimeout(id);
  }, [s.phase, s.index]);

  const question = questions[s.index];
  const stateRef = useRef(s);
  useEffect(() => {
    stateRef.current = s;
  }, [s]);

  const answer = useCallback(
    (selected: number) => {
      const cur = stateRef.current;
      if (cur.phase !== 'answering') return false;
      const isCorrect = selected === questions[cur.index].correctIndex;
      const coins = isCorrect ? coinsForCorrect(cur.streak + 1) : 0;
      dispatch({ type: 'answer', selected, isCorrect, coins });
      if (coins > 0) onCoins(coins);
      return isCorrect;
    },
    [questions, onCoins],
  );

  const applyFifty = useCallback(() => {
    const cur = stateRef.current;
    if (cur.phase === 'answering') dispatch({ type: 'fifty', removed: pickFiftyFiftyRemovals(questions[cur.index]) });
  }, [questions]);

  const applySkip = useCallback(() => dispatch({ type: 'skip' }), []);
  const extraLife = useCallback(() => dispatch({ type: 'extraLife' }), []);
  const giveUp = useCallback(() => dispatch({ type: 'giveUp' }), []);

  const result = useMemo(
    () => ({
      stars: starsFor(s.correct, s.total, s.lives),
      score: scoreFor(s.correct, s.secondsLeftTotal, s.lives),
    }),
    [s.correct, s.total, s.lives, s.secondsLeftTotal],
  );

  return { state: s, question, answer, applyFifty, applySkip, extraLife, giveUp, result };
}
