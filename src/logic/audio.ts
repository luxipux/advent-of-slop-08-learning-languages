// Where the recorded Orcish words live. Pure, so it can be tested.

/** The words that have a recording in public/audio/<id>.mp3 (all 31). */
export const RECORDED_IDS: readonly string[] = [
  'zug-zug', 'throm-ka', 'aka-magosh', 'mok-rah', 'lok-tar', 'lok-tar-ogar', 'lok-narash', 'gol-kosh', 'mok-thorin-ka',
  'kagh', 'dabu', 'swobu', 'lok-regar', 'bin-mog', 'ur-gora', 'mak-gora', 'mak-rogahn', 'dae-mon', 'kek', 'mag-har',
  'om-gora', 'dra-gora', 'am-osh', 'blood-thunder', 'grommash', 'garrosh', 'dranosh', 'nagrand', 'oshu-gun', 'wor-gol',
  'lok-tra',
];

const RECORDED = new Set(RECORDED_IDS);

export function hasRecording(id: string): boolean {
  return RECORDED.has(id);
}

/** Relative URL of a word's recording, e.g. "./audio/zug-zug.mp3": works under any GitHub Pages subpath. */
export function audioUrl(id: string, base = './'): string {
  const prefix = base === '' ? './' : base.endsWith('/') ? base : `${base}/`;
  return `${prefix}audio/${encodeURIComponent(id)}.mp3`;
}

/** Playback speed for the "slower" button. The pitch is kept. */
export const SLOW_PLAYBACK_RATE = 0.7;
