// XP, combo bonuses, hearts, daily streak and peon ranks. Pure functions, so they can be tested.

export const XP_CORRECT = 2;
export const COMBO_EVERY = 5;
export const COMBO_BONUS = 3;
export const XP_LESSON = 10;
export const XP_PERFECT = 5;
export const XP_REVIEW_SESSION = 5;

/** XP for one right answer; `combo` counts right answers in a row including this one. */
export function answerXp(combo: number): number {
  return XP_CORRECT + (combo > 0 && combo % COMBO_EVERY === 0 ? COMBO_BONUS : 0);
}

/** XP for finishing a lesson, with a bonus for no mistakes. */
export function lessonXp(mistakes: number): number {
  return XP_LESSON + (mistakes === 0 ? XP_PERFECT : 0);
}

export interface Rank {
  name: string;
  min: number;
  title: string;
}

export const RANKS: readonly Rank[] = [
  { name: 'Peon', min: 0, title: 'Hauls gold. Says "zug zug". Gets poked a lot.' },
  { name: 'Grunt', min: 120, title: 'Knows a war cry or two. Trusted with an axe.' },
  { name: 'Blademaster', min: 350, title: 'Speaks of honor and rarely trips on an apostrophe.' },
  { name: 'Warchief', min: 700, title: 'Lok\'tar ogar! The Horde answers to you.' },
];

export interface RankInfo {
  rank: Rank;
  next: Rank | null;
  /** 0..1 towards the next rank (1 at the top). */
  progress: number;
}

export function rankFor(xp: number): RankInfo {
  let index = 0;
  for (let i = 0; i < RANKS.length; i++) if (xp >= (RANKS[i]?.min ?? Infinity)) index = i;
  const rank = RANKS[index] as Rank;
  const next = RANKS[index + 1] ?? null;
  const progress = next === null ? 1 : (xp - rank.min) / (next.min - rank.min);
  return { rank, next, progress: Math.max(0, Math.min(1, progress)) };
}

export const MAX_HEARTS = 5;
export const HEART_REFILL_MS = 20 * 60_000;

export interface Hearts {
  hearts: number;
  /** When the refill clock last ticked. */
  since: number;
}

/** Hearts after time has passed: one back every HEART_REFILL_MS, up to MAX_HEARTS. */
export function refillHearts(state: Hearts, now: number): Hearts {
  if (state.hearts >= MAX_HEARTS) return { hearts: MAX_HEARTS, since: now };
  const gained = Math.floor(Math.max(0, now - state.since) / HEART_REFILL_MS);
  const hearts = Math.min(MAX_HEARTS, state.hearts + gained);
  return { hearts, since: hearts >= MAX_HEARTS ? now : state.since + gained * HEART_REFILL_MS };
}

export function loseHeart(state: Hearts, now: number): Hearts {
  const current = refillHearts(state, now);
  // A full bar starts its refill clock at the first lost heart.
  return { hearts: Math.max(0, current.hearts - 1), since: current.hearts >= MAX_HEARTS ? now : current.since };
}

export function gainHeart(state: Hearts, now: number): Hearts {
  const current = refillHearts(state, now);
  return { hearts: Math.min(MAX_HEARTS, current.hearts + 1), since: current.since };
}

/** Local calendar day as YYYY-MM-DD. */
export function dayKey(date: Date): string {
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function previousDay(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y ?? 1970, (m ?? 1) - 1, (d ?? 1) - 1));
}

export interface Streak {
  count: number;
  lastDay: string | null;
}

/** Record practice on `today`: same day keeps the streak, the next day extends it, a gap restarts it. */
export function practiceStreak(streak: Streak, today: string): Streak {
  if (streak.lastDay === today) return streak;
  if (streak.lastDay !== null && streak.lastDay === previousDay(today)) return { count: streak.count + 1, lastDay: today };
  return { count: 1, lastDay: today };
}

/** The streak as it should be shown today: broken if the last practice was before yesterday. */
export function visibleStreak(streak: Streak, today: string): number {
  if (streak.lastDay === today || streak.lastDay === previousDay(today)) return streak.count;
  return 0;
}

/** Title for a Trial of the Horde score. */
export function trialTitle(score: number): string {
  if (score >= 25) return 'Warchief';
  if (score >= 17) return 'Blademaster';
  if (score >= 9) return 'Grunt';
  return 'Peon';
}
