// Reads Orcish aloud with the browser's Web Speech API. It speaks each word's English-style respelling (`say`), not
// the raw spelling, and only ever with an English voice: a slow, low English voice is the nearest thing to an orc
// that every device has, and a Polish or German default voice would read the respelling in its own language.

import { chooseVoice, englishVoices, PITCH, RATE, SLOW_RATE, toSpeech } from '../logic/voice.ts';

export type SpeechState = 'none' | 'loading' | 'no-english' | 'ready';

const supported =
  typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

let voices: SpeechSynthesisVoice[] = [];
let preferred = '';
// Some browsers fill the voice list a moment after load; after this long, an empty list means there are none.
let settled = false;
const listeners = new Set<() => void>();

function loadVoices(): void {
  if (!supported) return;
  voices = speechSynthesis.getVoices();
  for (const listener of listeners) listener();
}

if (supported) {
  loadVoices();
  speechSynthesis.addEventListener?.('voiceschanged', () => {
    settled = true;
    loadVoices();
  });
  window.setTimeout(() => {
    settled = true;
    loadVoices();
  }, 2000);
}

/** Calls `listener` whenever the browser's voice list changes. */
export function onVoicesChanged(listener: () => void): void {
  listeners.add(listener);
}

export function speechState(): SpeechState {
  if (!supported) return 'none';
  if (voices.length === 0) return settled ? 'no-english' : 'loading';
  return englishVoices(voices).length > 0 ? 'ready' : 'no-english';
}

/** True unless speech is missing or the device has no English voice. */
export function canSpeak(): boolean {
  const state = speechState();
  return state === 'ready' || state === 'loading';
}

export function availableVoices(): SpeechSynthesisVoice[] {
  return englishVoices(voices);
}

export function currentVoice(): SpeechSynthesisVoice | null {
  return chooseVoice(voices, preferred);
}

export function setPreferredVoice(voiceURI: string): void {
  preferred = voiceURI;
}

/** Speak a respelling. Returns false when it cannot be spoken in English. */
export function speak(say: string, slow = false): boolean {
  const state = speechState();
  if (state === 'none' || state === 'no-english') return false;
  try {
    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(toSpeech(say));
    const voice = currentVoice();
    // Voices not loaded yet: ask for English anyway rather than the device language.
    if (voice !== null) utterance.voice = voice;
    utterance.lang = voice?.lang ?? 'en-GB';
    utterance.rate = slow ? SLOW_RATE : RATE;
    utterance.pitch = PITCH;
    speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export function stopSpeaking(): void {
  if (supported) speechSynthesis.cancel();
}
