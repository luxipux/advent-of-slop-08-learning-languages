// Plays the recorded Orcish words (public/audio/<id>.mp3, synthesized with Piper and shaped after the Warcraft III /
// WoW orc lines) and falls back to the browser's Web Speech synthesis only when a recording cannot be loaded.

import { audioUrl, hasRecording, SLOW_PLAYBACK_RATE } from '../logic/audio.ts';
import { speak as speakText, stopSpeaking } from './speech.ts';

export interface SpokenWord {
  id: string;
  say: string;
}

export const ZUG_ZUG: SpokenWord = { id: 'zug-zug', say: 'ZOG zog' };
export const LOK_TAR_OGAR: SpokenWord = { id: 'lok-tar-ogar', say: 'look-TAR OH-gar' };

const cache = new Map<string, HTMLAudioElement>();
const broken = new Set<string>();
let current: HTMLAudioElement | null = null;
// Counts every play request, so a late failure of an older request never interrupts a newer one.
let token = 0;
let gestureSeen = false;

if (typeof window !== 'undefined') {
  const seen = () => {
    gestureSeen = true;
  };
  for (const type of ['pointerdown', 'keydown', 'touchstart']) {
    window.addEventListener(type, seen, { capture: true, passive: true });
  }
}

function setPitchPreserved(audio: HTMLAudioElement): void {
  const a = audio as HTMLAudioElement & { preservesPitch?: boolean; mozPreservesPitch?: boolean; webkitPreservesPitch?: boolean };
  a.preservesPitch = true;
  a.mozPreservesPitch = true;
  a.webkitPreservesPitch = true;
}

function audioFor(id: string): HTMLAudioElement {
  let audio = cache.get(id);
  if (audio === undefined) {
    audio = new Audio(audioUrl(id, import.meta.env.BASE_URL));
    audio.preload = 'auto';
    cache.set(id, audio);
  }
  return audio;
}

/** Downloads all recordings in the background, so the first play starts at once. */
export function preloadRecordings(ids: readonly string[]): void {
  for (const id of ids) if (hasRecording(id)) audioFor(id);
}

/** Stops any recording and any browser speech. */
export function stopAll(): void {
  token++;
  if (current !== null) {
    current.pause();
    current = null;
  }
  stopSpeaking();
}

/**
 * Plays a word's recording. Returns false only when nothing can be played: no recording (or it failed to load) and
 * no English browser voice. A play blocked by the browser's autoplay rule (no click yet) is not a failure.
 */
export function playWord(word: SpokenWord, slow = false): boolean {
  stopAll();
  const mine = token;
  if (!hasRecording(word.id) || broken.has(word.id)) return speakText(word.say, slow);
  const audio = audioFor(word.id);
  current = audio;
  try {
    audio.currentTime = 0;
  } catch {
    // Not loaded yet: it starts from the beginning anyway.
  }
  audio.playbackRate = slow ? SLOW_PLAYBACK_RATE : 1;
  setPitchPreserved(audio);

  const giveUp = () => {
    if (mine !== token) return;
    broken.add(word.id);
    current = null;
    // Without a user gesture the browser voice would be blocked too; just stay quiet until the next click.
    if (gestureSeen) speakText(word.say, slow);
  };
  audio.addEventListener('error', giveUp, { once: true });
  const started = audio.play();
  started?.catch((error: unknown) => {
    if (mine !== token) return;
    const name = error instanceof Error ? error.name : '';
    if (name === 'NotAllowedError') return; // autoplay blocked: the user can press the speaker button
    if (name === 'AbortError') return; // interrupted by pause(), e.g. the next word started
    if (audio.error === null && name !== 'NotSupportedError') return; // the file itself did not fail
    giveUp();
  });
  return true;
}
