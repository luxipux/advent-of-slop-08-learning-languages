// Builds the exercises of a lesson and checks answers.

import type { Entry, Unit } from '../data/vocab.ts';

export type Rng = () => number;

export type Exercise =
  | { kind: 'intro'; entry: Entry }
  | { kind: 'pickMeaning'; entry: Entry; options: string[]; answer: number }
  | { kind: 'pickOrcish'; entry: Entry; options: string[]; answer: number }
  | { kind: 'listen'; entry: Entry; options: string[]; answer: number }
  | { kind: 'type'; entry: Entry }
  | { kind: 'tiles'; entry: Entry; toOrcish: boolean; tiles: string[]; answer: string[] }
  | { kind: 'match'; entries: Entry[] };

export type GradedExercise = Exclude<Exercise, { kind: 'intro' }>;

export function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j] as T, copy[i] as T];
  }
  return copy;
}

/** Lower case, no accents, no apostrophes, hyphens, spaces or punctuation: "Lok'tar ogar!" -> "loktarogar". */
export function normalize(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

export function isTypedCorrect(input: string, entry: Entry): boolean {
  const typed = normalize(input);
  if (typed === '') return false;
  return [entry.orcish, ...(entry.alts ?? [])].some((form) => normalize(form) === typed);
}

export function tokens(text: string): string[] {
  return text.split(/\s+/).filter((token) => token !== '');
}

export function tilesCorrect(chosen: readonly string[], answer: readonly string[]): boolean {
  return normalize(chosen.join(' ')) === normalize(answer.join(' '));
}

export function sameGroup(a: Entry, b: Entry): boolean {
  return a.id !== b.id && a.group !== undefined && a.group === b.group;
}

/** Up to `count` entries, no two of them in the same group, so match-the-pairs is never ambiguous. */
export function distinctEntries(entries: readonly Entry[], count: number): Entry[] {
  const out: Entry[] = [];
  for (const entry of entries) {
    if (out.length === count) break;
    if (!out.some((other) => sameGroup(entry, other))) out.push(entry);
  }
  return out;
}

function options(
  entry: Entry,
  pool: readonly Entry[],
  field: 'short' | 'orcish',
  rng: Rng,
): { options: string[]; answer: number } {
  const right = entry[field];
  const seen = new Set([normalize(right)]);
  const wrong: string[] = [];
  for (const other of shuffle(pool, rng)) {
    const value = other[field];
    if (seen.has(normalize(value)) || sameGroup(entry, other)) continue;
    seen.add(normalize(value));
    wrong.push(value);
    if (wrong.length === 3) break;
  }
  const all = shuffle([right, ...wrong], rng);
  return { options: all, answer: all.indexOf(right) };
}

function tileExercise(entry: Entry, pool: readonly Entry[], rng: Rng): GradedExercise | null {
  const orcishTokens = tokens(entry.orcish);
  const englishTokens = tokens(entry.short);
  const toOrcish = orcishTokens.length >= 2 && (englishTokens.length < 2 || rng() < 0.5);
  if (!toOrcish && englishTokens.length < 2) return null;
  const answer = toOrcish ? orcishTokens : englishTokens;
  const used = new Set(answer.map(normalize));
  const extras: string[] = [];
  for (const other of shuffle(pool, rng)) {
    if (other.id === entry.id) continue;
    for (const token of tokens(toOrcish ? other.orcish : other.short)) {
      if (used.has(normalize(token))) continue;
      used.add(normalize(token));
      extras.push(token);
      if (extras.length >= 3) break;
    }
    if (extras.length >= 3) break;
  }
  return { kind: 'tiles', entry, toOrcish, tiles: shuffle([...answer, ...extras], rng), answer };
}

const SINGLE_KINDS = ['pickMeaning', 'pickOrcish', 'listen', 'type', 'tiles'] as const;

/** One exercise for `entry`, of `kind` if possible. `pool` gives the wrong options. */
export function exerciseFor(
  entry: Entry,
  kind: (typeof SINGLE_KINDS)[number],
  pool: readonly Entry[],
  rng: Rng,
): GradedExercise {
  switch (kind) {
    case 'pickMeaning':
      return { kind, entry, ...options(entry, pool, 'short', rng) };
    case 'pickOrcish':
    case 'listen':
      return { kind, entry, ...options(entry, pool, 'orcish', rng) };
    case 'type':
      return { kind, entry };
    case 'tiles':
      return tileExercise(entry, pool, rng) ?? { kind: 'pickMeaning', entry, ...options(entry, pool, 'short', rng) };
  }
}

export interface LessonPlan {
  newEntries: Entry[];
  practice: Entry[];
}

/** Lesson 0 teaches the first half of a unit, lesson 1 the rest, lesson 2 reviews it with a few older words. */
export function lessonPlan(units: readonly Unit[], unitIndex: number, lessonIndex: number, rng: Rng): LessonPlan {
  const unit = units[unitIndex];
  if (unit === undefined) throw new Error(`No unit ${unitIndex}`);
  const half = Math.ceil(unit.entries.length / 2);
  if (lessonIndex === 0) return { newEntries: unit.entries.slice(0, half), practice: unit.entries.slice(0, half) };
  if (lessonIndex === 1) return { newEntries: unit.entries.slice(half), practice: unit.entries };
  const older = shuffle(units.slice(0, unitIndex).flatMap((u) => u.entries), rng).slice(0, 3);
  return { newEntries: [], practice: [...unit.entries, ...older] };
}

export const GRADED_PER_LESSON = 8;

/**
 * The exercises of a lesson: each new word is introduced, then tested right away, then the rest is a mix of
 * exercise kinds over the practice words, with one match-the-pairs round.
 */
export function buildLesson(plan: LessonPlan, distractors: readonly Entry[], rng: Rng): Exercise[] {
  const pool = [...new Map([...plan.practice, ...distractors].map((e) => [e.id, e])).values()];
  const out: Exercise[] = [];
  let graded = 0;
  // Fresh words get easy recognition exercises first.
  for (const entry of plan.newEntries) {
    out.push({ kind: 'intro', entry });
    out.push(exerciseFor(entry, graded % 2 === 0 ? 'pickMeaning' : 'pickOrcish', pool, rng));
    graded++;
  }
  const kinds = shuffle(['tiles', 'type', 'listen', 'pickOrcish', 'pickMeaning', 'tiles', 'type'] as const, rng);
  const practice = plan.practice.length > 0 ? plan.practice : plan.newEntries;
  let matchDone = distinctEntries(practice, 4).length < 3;
  let order = shuffle(practice, rng);
  let i = 0;
  while (graded < GRADED_PER_LESSON) {
    if (!matchDone && graded >= Math.floor(GRADED_PER_LESSON / 2)) {
      out.push({ kind: 'match', entries: distinctEntries(shuffle(practice, rng), 4) });
      matchDone = true;
      graded++;
      continue;
    }
    if (order.length === 0) order = shuffle(practice, rng);
    const entry = order.shift() as Entry;
    out.push(exerciseFor(entry, kinds[i % kinds.length] ?? 'pickMeaning', pool, rng));
    i++;
    graded++;
  }
  return out;
}

/** Quick review: one exercise per due word, kinds rotating. */
export function buildReview(entries: readonly Entry[], distractors: readonly Entry[], rng: Rng): GradedExercise[] {
  const kinds = ['pickMeaning', 'type', 'pickOrcish', 'tiles', 'listen'] as const;
  return entries.map((entry, i) => exerciseFor(entry, kinds[i % kinds.length] ?? 'pickMeaning', distractors, rng));
}

/** Words an exercise tests, for spaced repetition. */
export function entriesOf(exercise: Exercise): Entry[] {
  return exercise.kind === 'match' ? exercise.entries : [exercise.entry];
}
