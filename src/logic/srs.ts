// Spaced repetition: a small Leitner system. Each word sits in a box; a right answer moves it up a box and pushes
// its next review further out, a wrong answer drops it back to box 0 for a quick retry.

export interface CardState {
  box: number;
  /** Epoch ms when the word is due for review. */
  due: number;
  right: number;
  wrong: number;
}

export type Deck = Record<string, CardState>;

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/** Wait after landing in box i. Box 0 is "again soon". */
export const INTERVALS: readonly number[] = [MINUTE, 10 * MINUTE, DAY, 3 * DAY, 7 * DAY, 16 * DAY, 35 * DAY];
export const MAX_BOX = INTERVALS.length - 1;

export function newCard(now: number): CardState {
  return { box: 0, due: now, right: 0, wrong: 0 };
}

export function reviewCard(card: CardState | undefined, correct: boolean, now: number): CardState {
  const current = card ?? newCard(now);
  if (correct) {
    const box = Math.min(current.box + 1, MAX_BOX);
    return { box, due: now + (INTERVALS[box] ?? DAY), right: current.right + 1, wrong: current.wrong };
  }
  return { box: 0, due: now + (INTERVALS[0] ?? MINUTE), right: current.right, wrong: current.wrong + 1 };
}

/** Ids of cards due at `now`, the most overdue (then the weakest) first. */
export function dueIds(deck: Deck, now: number): string[] {
  return Object.entries(deck)
    .filter(([, card]) => card.due <= now)
    .sort(([, a], [, b]) => a.due - b.due || a.box - b.box)
    .map(([id]) => id);
}

/** Ids of all learned cards, weakest first: for practice when nothing is due. */
export function weakestIds(deck: Deck): string[] {
  return Object.entries(deck)
    .sort(([, a], [, b]) => a.box - b.box || b.wrong - a.wrong || a.due - b.due)
    .map(([id]) => id);
}

/** When the next card becomes due, or null for an empty deck. */
export function nextDue(deck: Deck): number | null {
  let next: number | null = null;
  for (const card of Object.values(deck)) if (next === null || card.due < next) next = card.due;
  return next;
}

/** 0..1, how well a word is known. */
export function strength(card: CardState | undefined): number {
  return card === undefined ? 0 : card.box / MAX_BOX;
}
