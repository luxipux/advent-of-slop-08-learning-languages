// Reads Orcish aloud with the browser's Web Speech API, if it has one. A gruff, slow English voice is the
// closest thing to an orc that every browser has.

export function canSpeak(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
}

let voice: SpeechSynthesisVoice | null = null;

function pickVoice(): void {
  if (!canSpeak()) return;
  const voices = speechSynthesis.getVoices();
  voice =
    voices.find((v) => /en[-_]GB/i.test(v.lang) && /male|daniel|george|arthur/i.test(v.name)) ??
    voices.find((v) => /^en/i.test(v.lang)) ??
    null;
}

if (canSpeak()) {
  pickVoice();
  speechSynthesis.addEventListener?.('voiceschanged', pickVoice);
}

/** Speak `text`. Returns false when speech is not available. */
export function speak(text: string, slow = false): boolean {
  if (!canSpeak()) return false;
  try {
    speechSynthesis.cancel();
    // Apostrophes are glottal stops in Orcish; a short pause reads better than "apostrophe".
    const utterance = new SpeechSynthesisUtterance(text.replace(/'/g, ' ').replace(/-/g, ' '));
    if (voice !== null) utterance.voice = voice;
    utterance.lang = voice?.lang ?? 'en-GB';
    utterance.rate = slow ? 0.55 : 0.8;
    utterance.pitch = 0.5;
    speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}
