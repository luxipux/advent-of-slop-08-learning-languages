// Everything the learner earns, kept in localStorage.

import type { Deck } from './srs.ts';
import { MAX_HEARTS, type Streak } from './scoring.ts';

export interface SaveState {
  v: 1;
  xp: number;
  streak: Streak;
  hearts: number;
  heartsSince: number;
  /** Lessons finished per unit id. */
  progress: Record<string, number>;
  deck: Deck;
  bestTrial: number;
  orcName: string;
  answered: number;
  correct: number;
  /** voiceURI of the chosen English voice, '' for automatic. */
  voice: string;
}

export const STORAGE_KEY = 'grunt-academy-v1';

export function freshState(now: number): SaveState {
  return {
    v: 1,
    xp: 0,
    streak: { count: 0, lastDay: null },
    hearts: MAX_HEARTS,
    heartsSince: now,
    progress: {},
    deck: {},
    bestTrial: 0,
    orcName: '',
    answered: 0,
    correct: 0,
    voice: '',
  };
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const num = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

/** Accepts whatever was stored and returns a valid state, keeping what can be kept. */
export function mergeState(raw: unknown, now: number): SaveState {
  const base = freshState(now);
  if (!isRecord(raw) || raw.v !== 1) return base;
  const streak = isRecord(raw.streak) ? raw.streak : {};
  const progress: Record<string, number> = {};
  if (isRecord(raw.progress)) for (const [k, v] of Object.entries(raw.progress)) progress[k] = Math.max(0, num(v, 0));
  const deck: Deck = {};
  if (isRecord(raw.deck)) {
    for (const [k, v] of Object.entries(raw.deck)) {
      if (!isRecord(v)) continue;
      deck[k] = { box: num(v.box, 0), due: num(v.due, now), right: num(v.right, 0), wrong: num(v.wrong, 0) };
    }
  }
  return {
    v: 1,
    xp: Math.max(0, num(raw.xp, 0)),
    streak: {
      count: Math.max(0, num(streak.count, 0)),
      lastDay: typeof streak.lastDay === 'string' ? streak.lastDay : null,
    },
    hearts: Math.min(MAX_HEARTS, Math.max(0, num(raw.hearts, MAX_HEARTS))),
    heartsSince: num(raw.heartsSince, now),
    progress,
    deck,
    bestTrial: Math.max(0, num(raw.bestTrial, 0)),
    orcName: typeof raw.orcName === 'string' ? raw.orcName.slice(0, 24) : '',
    answered: Math.max(0, num(raw.answered, 0)),
    correct: Math.max(0, num(raw.correct, 0)),
    voice: typeof raw.voice === 'string' ? raw.voice.slice(0, 300) : '',
  };
}

export function loadState(now: number): SaveState {
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    return mergeState(text === null ? null : JSON.parse(text), now);
  } catch {
    return freshState(now);
  }
}

export function saveState(state: SaveState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Private mode or full storage: progress lives for this visit only.
  }
}
