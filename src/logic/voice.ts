// Picking a voice and turning a respelling into something a speech engine reads well. Pure, so it can be tested.

export interface VoiceLike {
  name: string;
  lang: string;
  voiceURI: string;
  default?: boolean;
  localService?: boolean;
}

export const RATE = 0.85;
export const SLOW_RATE = 0.6;
export const PITCH = 0.6;

export function isEnglish(voice: VoiceLike): boolean {
  return /^en(?:[-_]|$)/i.test(voice.lang);
}

function rank(voice: VoiceLike): number {
  if (/^en[-_]GB$/i.test(voice.lang)) return 0;
  if (/^en[-_]US$/i.test(voice.lang)) return 1;
  return 2;
}

/** English voices only, British first, then American, then other English, keeping the browser's order otherwise. */
export function englishVoices<V extends VoiceLike>(voices: readonly V[]): V[] {
  return voices
    .map((voice, index) => ({ voice, index }))
    .filter(({ voice }) => isEnglish(voice))
    .sort((a, b) => rank(a.voice) - rank(b.voice) || a.index - b.index)
    .map(({ voice }) => voice);
}

/**
 * The voice to speak Orcish with: the learner's choice if it is an English voice that still exists, else the best
 * English voice. Never the device's default language: a Polish phone must not read "zoog zoog" in Polish.
 */
export function chooseVoice<V extends VoiceLike>(voices: readonly V[], preferredURI = ''): V | null {
  const english = englishVoices(voices);
  return english.find((voice) => voice.voiceURI === preferredURI) ?? english[0] ?? null;
}

/**
 * Text for the speech engine: lower case (so capitals are not spelled out as letters), an apostrophe becomes a short
 * pause, hyphens stay as syllable breaks, word order is kept.
 */
export function toSpeech(say: string): string {
  return say
    .toLowerCase()
    .replace(/\s*'\s*/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface Syllable {
  text: string;
  stressed: boolean;
  /** What follows: a hyphen, a space or nothing. */
  join: string;
}

/** Splits a respelling into syllables, marking the stressed ones (written in capitals). */
export function syllables(say: string): Syllable[] {
  const out: Syllable[] = [];
  const pattern = /([^\s-]+)([\s-]*)/g;
  for (const match of say.matchAll(pattern)) {
    const text = match[1] ?? '';
    const join = (match[2] ?? '').includes('-') ? '-' : (match[2] ?? '') === '' ? '' : ' ';
    out.push({ text, stressed: /[A-Z]{2,}/.test(text) || /^[A-Z]$/.test(text), join });
  }
  return out;
}
