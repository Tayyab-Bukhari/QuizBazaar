import type * as ExpoAudio from 'expo-audio';

type AudioPlayer = ExpoAudio.AudioPlayer;

/**
 * Loaded lazily: a build made before expo-audio was added has no native module, and importing it
 * would crash the quiz screen. In that case sound is simply unavailable.
 */
let audio: typeof ExpoAudio | null | undefined;
function lib(): typeof ExpoAudio | null {
  if (audio === undefined) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      audio = require('expo-audio') as typeof ExpoAudio;
    } catch {
      audio = null;
    }
  }
  return audio;
}

/**
 * Quiz sound effects and background music. Players are created lazily and reused.
 * Every call is best effort: audio must never break gameplay.
 */
let correct: AudioPlayer | null = null;
let wrong: AudioPlayer | null = null;
let music: AudioPlayer | null = null;
let modeSet = false;

const MUSIC_VOLUME = 0.25;

function ensureMode() {
  if (modeSet) return;
  modeSet = true;
  // Mixes with other apps, so a podcast or call isn't cut off. Music is not allowed to continue in the background.
  lib()?.setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers', shouldPlayInBackground: false }).catch(() => undefined);
}

function playEffect(kind: 'correct' | 'wrong') {
  try {
    const a = lib();
    if (!a) return;
    ensureMode();
    if (kind === 'correct') correct ??= a.createAudioPlayer(require('../../assets/sounds/correct.mp3'));
    else wrong ??= a.createAudioPlayer(require('../../assets/sounds/wrong.mp3'));
    const p = kind === 'correct' ? correct : wrong;
    if (!p) return;
    void p.seekTo(0);
    p.play();
  } catch {
    // ignore
  }
}

export const playCorrect = () => playEffect('correct');
export const playWrong = () => playEffect('wrong');

export function startMusic() {
  try {
    const a = lib();
    if (!a) return;
    ensureMode();
    if (!music) {
      music = a.createAudioPlayer(require('../../assets/sounds/music.mp3'));
      music.loop = true;
      music.volume = MUSIC_VOLUME;
    }
    if (!music.playing) music.play();
  } catch {
    // ignore
  }
}

export function stopMusic() {
  try {
    if (!music) return;
    music.pause();
    void music.seekTo(0);
  } catch {
    // ignore
  }
}
