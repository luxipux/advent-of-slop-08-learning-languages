// Grunt Academy: learn real Warcraft Orcish, one "zug zug" at a time.

import './style.css';
import { ALL_ENTRIES, ENTRY_BY_ID, type Entry, LESSONS_PER_UNIT, type Status, UNITS } from './data/vocab.ts';
import {
  buildLesson,
  buildReview,
  entriesOf,
  type Exercise,
  exerciseFor,
  type GradedExercise,
  lessonPlan,
  shuffle,
} from './logic/lesson.ts';
import {
  answerXp,
  dayKey,
  gainHeart,
  HEART_REFILL_MS,
  lessonXp,
  loseHeart,
  MAX_HEARTS,
  practiceStreak,
  rankFor,
  RANKS,
  refillHearts,
  trialTitle,
  visibleStreak,
  XP_REVIEW_SESSION,
} from './logic/scoring.ts';
import { cleanName, decodeResult, encodeResult } from './logic/share.ts';
import { dueIds, nextDue, reviewCard, strength, weakestIds } from './logic/srs.ts';
import { loadState, saveState } from './logic/storage.ts';
import { el, pronLine, type Rendered, renderExercise } from './ui/exercises.ts';
import { createMascot, type Mascot } from './ui/mascot.ts';
import {
  availableVoices,
  currentVoice,
  onVoicesChanged,
  setPreferredVoice,
  speak,
  speechState,
  stopSpeaking,
} from './ui/speech.ts';

const root = document.querySelector<HTMLElement>('#app');
if (root === null) throw new Error('Missing #app in index.html');
const app: HTMLElement = root;

let state = loadState(Date.now());
setPreferredVoice(state.voice);

// ---------------------------------------------------------------- state helpers

function syncHearts(): void {
  const hearts = refillHearts({ hearts: state.hearts, since: state.heartsSince }, Date.now());
  state.hearts = hearts.hearts;
  state.heartsSince = hearts.since;
}

function commit(): void {
  saveState(state);
  drawStats();
}

function today(): string {
  return dayKey(new Date());
}

function unitDone(index: number): number {
  const unit = UNITS[index];
  return unit === undefined ? 0 : Math.min(LESSONS_PER_UNIT, state.progress[unit.id] ?? 0);
}

function unitUnlocked(index: number): boolean {
  return index === 0 || unitDone(index - 1) >= LESSONS_PER_UNIT;
}

function nextLesson(): { unit: number; lesson: number } | null {
  for (let u = 0; u < UNITS.length; u++) if (unitDone(u) < LESSONS_PER_UNIT) return { unit: u, lesson: unitDone(u) };
  return null;
}

function learnedEntries(): Entry[] {
  return ALL_ENTRIES.filter((e) => state.deck[e.id] !== undefined);
}

function dueEntries(): Entry[] {
  return dueIds(state.deck, Date.now())
    .map((id) => ENTRY_BY_ID.get(id))
    .filter((e): e is Entry => e !== undefined);
}

function fallbackMeaning(entry: Entry): Extract<GradedExercise, { kind: 'pickMeaning' }> {
  return exerciseFor(entry, 'pickMeaning', ALL_ENTRIES, Math.random) as Extract<GradedExercise, { kind: 'pickMeaning' }>;
}

function duration(ms: number): string {
  const minutes = Math.ceil(ms / 60_000);
  if (minutes <= 1) return 'a minute';
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 36) return `${hours} h`;
  return `${Math.round(hours / 24)} days`;
}

const pick = <T>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)] as T;

// ---------------------------------------------------------------- shell

const stats = el('div', { class: 'stats' });
const brand = el(
  'a',
  { class: 'brand', href: '#/' },
  el('span', { class: 'brand-mark', 'aria-hidden': 'true', text: '⚒' }),
  el('span', { class: 'brand-name' }, 'Grunt ', el('b', { text: 'Academy' })),
);
const gear = el('button', { type: 'button', class: 'gear', 'aria-label': 'Settings', title: 'Settings', text: '⚙' });
const header = el('header', { class: 'topbar' }, brand, el('div', { class: 'topbar-right' }, stats, gear));
const view = el('main', { class: 'view', id: 'view', tabindex: '-1' });

const TABS = [
  { hash: '#/', label: 'Learn', icon: '🪓' },
  { hash: '#/review', label: 'Review', icon: '🔁' },
  { hash: '#/words', label: 'Words', icon: '📜' },
  { hash: '#/trial', label: 'Trial', icon: '🏆' },
];
const tabLinks = TABS.map((tab) =>
  el(
    'a',
    { class: 'tab', href: tab.hash },
    el('span', { class: 'tab-icon', 'aria-hidden': 'true', text: tab.icon }),
    el('span', { class: 'tab-label', text: tab.label }),
  ),
);
const reviewBadge = el('span', { class: 'tab-badge', hidden: '' });
tabLinks[1]?.append(reviewBadge);
const tabs = el('nav', { class: 'tabs', 'aria-label': 'Sections' }, ...tabLinks);

const footer = el(
  'footer',
  { class: 'footer' },
  el(
    'p',
    {},
    el('strong', { text: 'Unofficial fan project. ' }),
    'World of Warcraft, Warcraft and Orcish lore © Blizzard Entertainment. No official art, logos or audio are used: ',
    'Gruk the peon is hand-drawn SVG and the voice is your browser’s own speech synthesis.',
  ),
  el(
    'p',
    {},
    'Vocabulary and meanings from ',
    el('a', { href: 'https://warcraft.wiki.gg/wiki/Orcish_(language)', target: '_blank', rel: 'noopener', text: 'Warcraft Wiki' }),
    ' and ',
    el('a', { href: 'https://wowpedia.fandom.com/wiki/Orcish_(language)', target: '_blank', rel: 'noopener', text: 'Wowpedia' }),
    '. Uncertain and fan readings are marked.',
  ),
);

app.append(header, tabs, view, footer);

function drawStats(): void {
  syncHearts();
  const streak = visibleStreak(state.streak, today());
  const { rank } = rankFor(state.xp);
  stats.replaceChildren(
    el('span', { class: 'stat rank-pill', title: 'Peon rank', text: rank.name }),
    el('span', { class: `stat${streak > 0 ? ' lit' : ''}`, title: 'Day streak', 'aria-label': `${streak} day streak` }, '🔥 ', String(streak)),
    el('span', { class: 'stat', title: 'Hearts', 'aria-label': `${state.hearts} of ${MAX_HEARTS} hearts` }, '❤️ ', String(state.hearts)),
    el('span', { class: 'stat', title: 'Experience', 'aria-label': `${state.xp} XP` }, '⚡ ', String(state.xp)),
  );
  const due = dueEntries().length;
  reviewBadge.hidden = due === 0;
  reviewBadge.textContent = String(due);
}

window.setInterval(drawStats, 30_000);

// ---------------------------------------------------------------- settings

const settings = el('dialog', { class: 'settings', 'aria-labelledby': 'settings-title' });
document.body.append(settings);

function drawSettings(): void {
  const close = el('button', { type: 'button', class: 'button secondary', text: 'Done' });
  close.addEventListener('click', () => settings.close());
  const voiceBox = el('div', { class: 'voice-box' });
  const speech = speechState();
  if (speech === 'none') {
    voiceBox.append(el('p', { class: 'muted', text: 'This browser cannot speak. Listening exercises show the shout in writing instead.' }));
  } else if (speech === 'no-english') {
    voiceBox.append(
      el('p', { class: 'muted', text: 'No English voice found on this device, so Gruk stays quiet rather than read Orcish in another language. Add an English voice in your system text-to-speech settings; until then listening exercises are written.' }),
    );
  } else if (speech === 'loading') {
    voiceBox.append(el('p', { class: 'muted', text: 'Looking for voices…' }));
  } else {
    const voices = availableVoices();
    if (voices.length > 1) {
      const select = el('select', { id: 'voice-select', class: 'voice-select' });
      select.append(el('option', { value: '', text: 'Automatic (best English voice)' }));
      for (const voice of voices) select.append(el('option', { value: voice.voiceURI, text: `${voice.name} · ${voice.lang}` }));
      select.value = voices.some((v) => v.voiceURI === state.voice) ? state.voice : '';
      select.addEventListener('change', () => {
        state.voice = select.value;
        setPreferredVoice(state.voice);
        commit();
        speak('ZOOG zoog');
      });
      voiceBox.append(el('label', { for: 'voice-select', class: 'eyebrow', text: 'Voice (English only)' }), select);
    } else {
      voiceBox.append(el('p', { class: 'muted', text: `Voice: ${currentVoice()?.name ?? 'your browser’s English voice'}` }));
    }
    const test = el('button', { type: 'button', class: 'button secondary', text: '🔊 Test: Lok’tar ogar!' });
    test.addEventListener('click', () => speak('loke-TAR OH-gar'));
    voiceBox.append(test);
  }
  settings.replaceChildren(
    el('h2', { id: 'settings-title', text: 'Settings' }),
    el('h3', { class: 'eyebrow', text: 'Pronunciation' }),
    el('p', { class: 'small', text: 'Words are read from an English-style respelling (stressed syllable in capitals), slowly and low, with an English voice.' }),
    voiceBox,
    close,
  );
}

gear.addEventListener('click', () => {
  drawSettings();
  settings.showModal();
});
onVoicesChanged(() => {
  if (settings.open) drawSettings();
});

// ---------------------------------------------------------------- keys & routing

let onKey: ((event: KeyboardEvent) => void) | null = null;
let cleanup: (() => void) | null = null;

document.addEventListener('keydown', (event) => {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
  onKey?.(event);
});

function leaveSession(): void {
  cleanup?.();
  cleanup = null;
  onKey = null;
  document.body.classList.remove('in-session');
  stopSpeaking();
}

function show(...children: (Node | string)[]): void {
  view.className = 'view';
  view.replaceChildren(...children);
  window.scrollTo(0, 0);
}

function route(): void {
  leaveSession();
  const hash = location.hash || '#/';
  for (const [i, tab] of TABS.entries()) {
    const active = hash === tab.hash || (tab.hash === '#/trial' && hash.startsWith('#/r/'));
    tabLinks[i]?.classList.toggle('active', active);
    if (active) tabLinks[i]?.setAttribute('aria-current', 'page');
    else tabLinks[i]?.removeAttribute('aria-current');
  }
  if (hash.startsWith('#/r/')) showShared(hash.slice(4));
  else if (hash === '#/review') showReview();
  else if (hash === '#/words') showWords();
  else if (hash === '#/trial') showTrialIntro();
  else showHome();
  drawStats();
}

window.addEventListener('hashchange', route);

// ---------------------------------------------------------------- shared bits

const STATUS_LABEL: Record<Status, string> = {
  official: 'Official',
  uncertain: 'Uncertain meaning',
  fan: 'Fan reading',
};

function statusBadge(status: Status): HTMLElement {
  return el('span', { class: `status status-${status}`, text: STATUS_LABEL[status] });
}

function entryDetails(entry: Entry): HTMLElement {
  return el(
    'div',
    { class: 'entry-details' },
    el('p', { class: 'entry-context', text: entry.context }),
    entry.note === undefined ? null : el('p', { class: 'entry-note' }, statusBadge(entry.status), ' ', entry.note),
    el('p', { class: 'entry-source', text: `Source: ${entry.source}` }),
  );
}

function rankCard(): HTMLElement {
  const info = rankFor(state.xp);
  const ladder = el(
    'ol',
    { class: 'ladder', 'aria-label': 'Peon ranks' },
    ...RANKS.map((r) =>
      el('li', { class: state.xp >= r.min ? (r === info.rank ? 'now' : 'done') : '' }, el('span', { text: r.name })),
    ),
  );
  const bar = el('div', { class: 'bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100' });
  bar.setAttribute('aria-valuenow', String(Math.round(info.progress * 100)));
  bar.append(el('span', { style: `width:${Math.round(info.progress * 100)}%` }));
  return el(
    'section',
    { class: 'card rank-card', 'aria-label': 'Your rank' },
    el('p', { class: 'eyebrow', text: 'Peon rank' }),
    el('h2', { class: 'rank-name', text: info.rank.name }),
    el('p', { class: 'muted', text: info.rank.title }),
    bar,
    el(
      'p',
      { class: 'small' },
      info.next === null ? `${state.xp} XP. Nobody outranks you.` : `${info.next.min - state.xp} XP to ${info.next.name}`,
    ),
    ladder,
  );
}

const CHEERS: [string, string][] = [
  ['Zug zug!', 'Okay, will do!'],
  ["Lok'tar!", 'Victory!'],
  ['Dabu.', 'Yes. (Agreement.)'],
  ["Gol'kosh!", 'By my axe!'],
];

const GRUMBLES = [
  'Bah! Even a peon knows that one.',
  'Grr. My axe is disappointed.',
  'Again. With more honor this time.',
  "Close to ur'gora, that. Try again!",
  'Me pretend me did not see that.',
];

function cheer(mascot: Mascot, combo: number): void {
  if (combo >= 5 && combo % 5 === 0) mascot.say("Lok'tar ogar!", `Victory or death! ${combo} in a row!`, 'happy');
  else if (combo >= 3) mascot.say('Zug zug! Zug zug!', `${combo} in a row. Okay, okay!`, 'happy');
  else {
    const [line, gloss] = pick(CHEERS);
    mascot.say(line, gloss, 'happy');
  }
}

// ---------------------------------------------------------------- home

function showHome(): void {
  const next = nextLesson();
  const fresh = state.answered === 0;
  const mascot = createMascot({
    greeting: fresh
      ? ['Zug zug! New peon, eh? First word: “zug zug”.', 'It means “okay, will do”. Say it. Mean it.']
      : next === null
        ? ["Lok'tar! You finished every unit.", 'Now prove it in the Trial of the Horde.']
        : pick<[string, string]>([
            ['Zug zug! Back to work.', 'Okay, will do!'],
            ['Throm-ka, peon.', 'A greeting. Now pick up the axe.'],
            ["Aka'magosh!", 'A blessing on you and yours.'],
          ]),
  });

  syncHearts();
  const cta = el('button', { type: 'button', class: 'cta' }, 'Zug zug!');
  let caption: string;
  if (state.hearts === 0) {
    caption = 'Out of hearts: earn one back in the review deck';
    cta.addEventListener('click', () => (location.hash = '#/review'));
  } else if (next === null) {
    caption = 'All units done: take the Trial of the Horde';
    cta.addEventListener('click', () => (location.hash = '#/trial'));
  } else {
    const unit = UNITS[next.unit];
    caption = `${fresh ? 'Start' : 'Continue'}: Unit ${next.unit + 1} · Lesson ${next.lesson + 1}, ${unit?.title ?? ''}`;
    cta.addEventListener('click', () => startLesson(next.unit, next.lesson));
  }

  const due = dueEntries().length;
  const hero = el(
    'section',
    { class: 'hero' },
    mascot.element,
    el(
      'div',
      { class: 'hero-cta' },
      cta,
      el('p', { class: 'cta-caption', text: caption }),
      due > 0 ? el('a', { class: 'pill-link', href: '#/review', text: `🔁 ${due} word${due === 1 ? '' : 's'} due for review` }) : null,
    ),
  );

  const path = el('ol', { class: 'path', 'aria-label': 'Lesson path' });
  UNITS.forEach((unit, u) => {
    const open = unitUnlocked(u);
    const done = unitDone(u);
    const nodes = el('div', { class: 'nodes' });
    for (let l = 0; l < LESSONS_PER_UNIT; l++) {
      const status = !open ? 'locked' : l < done ? 'done' : l === done ? 'current' : 'later';
      const label = l === LESSONS_PER_UNIT - 1 ? 'Unit review' : `Lesson ${l + 1}`;
      const node = el(
        'button',
        {
          type: 'button',
          class: `node node-${status}`,
          'aria-label': `Unit ${u + 1}, ${label}: ${status === 'done' ? 'done, practice again' : status}`,
        },
        el('span', { class: 'node-icon', 'aria-hidden': 'true', text: status === 'done' ? '✔' : status === 'locked' || status === 'later' ? '🔒' : l === LESSONS_PER_UNIT - 1 ? '★' : String(l + 1) }),
        el('span', { class: 'node-label', text: label }),
      );
      node.addEventListener('click', () => {
        if (status === 'locked') mascot.say(`Not yet, peon. Finish Unit ${u} first.`, undefined, 'grumpy');
        else if (status === 'later') mascot.say('One lesson at a time. Zug zug.', undefined, 'grumpy');
        else startLesson(u, l);
      });
      nodes.append(node);
    }
    path.append(
      el(
        'li',
        { class: `unit${open ? '' : ' locked'}${done >= LESSONS_PER_UNIT ? ' complete' : ''}` },
        el(
          'div',
          { class: 'unit-head' },
          el('span', { class: 'unit-icon', 'aria-hidden': 'true', text: unit.icon }),
          el(
            'div',
            {},
            el('p', { class: 'eyebrow', text: `Unit ${u + 1} · ${done}/${LESSONS_PER_UNIT}` }),
            el('h3', { text: unit.title }),
            el('p', { class: 'muted', text: unit.blurb }),
          ),
        ),
        nodes,
        el(
          'p',
          { class: 'unit-words' },
          ...unit.entries.map((e) => el('span', { class: `chip${state.deck[e.id] ? ' known' : ''}`, text: open ? e.orcish : '???' })),
        ),
      ),
    );
  });
  path.append(
    el(
      'li',
      { class: 'unit trial-unit' },
      el(
        'div',
        { class: 'unit-head' },
        el('span', { class: 'unit-icon', 'aria-hidden': 'true', text: '🏆' }),
        el(
          'div',
          {},
          el('p', { class: 'eyebrow', text: 'Final' }),
          el('h3', { text: 'Trial of the Horde' }),
          el('p', { class: 'muted', text: '60 seconds, every word, one shareable score.' }),
        ),
      ),
      el('a', { class: 'button secondary', href: '#/trial', text: next === null ? 'Take the Trial' : 'Take it early' }),
    ),
  );

  show(
    el(
      'div',
      { class: 'home-grid' },
      el('div', { class: 'home-side' }, hero, rankCard()),
      el('div', { class: 'home-main' }, el('h2', { class: 'section-title', text: 'The path' }), path),
    ),
  );
  view.classList.add('wide');
}

// ---------------------------------------------------------------- lessons & reviews

interface SessionResult {
  correct: number;
  answered: number;
  mistakes: number;
  xp: number;
  outOfHearts: boolean;
}

function startLesson(unitIndex: number, lessonIndex: number): void {
  syncHearts();
  if (state.hearts === 0) {
    showOutOfHearts();
    return;
  }
  const plan = lessonPlan(UNITS, unitIndex, lessonIndex, Math.random);
  const distractors = UNITS.slice(0, unitIndex + 1).flatMap((u) => u.entries);
  const exercises = buildLesson(plan, distractors, Math.random);
  const xpBefore = state.xp;
  runSession({
    kind: 'lesson',
    label: `Unit ${unitIndex + 1} · ${lessonIndex === LESSONS_PER_UNIT - 1 ? 'Unit review' : `Lesson ${lessonIndex + 1}`}`,
    exercises,
    finish: (result) => {
      if (result.outOfHearts) {
        showOutOfHearts();
        return;
      }
      const unit = UNITS[unitIndex];
      if (unit !== undefined) state.progress[unit.id] = Math.max(state.progress[unit.id] ?? 0, lessonIndex + 1);
      const bonus = lessonXp(result.mistakes);
      state.xp += bonus;
      state.streak = practiceStreak(state.streak, today());
      commit();
      showSummary('Lesson complete!', result, bonus, xpBefore);
    },
  });
}

function startReview(entries: Entry[]): void {
  const xpBefore = state.xp;
  runSession({
    kind: 'review',
    label: 'Review deck',
    exercises: buildReview(shuffle(entries, Math.random), learnedEntries().length >= 4 ? learnedEntries() : ALL_ENTRIES, Math.random),
    finish: (result) => {
      state.xp += XP_REVIEW_SESSION;
      const hearts = gainHeart({ hearts: state.hearts, since: state.heartsSince }, Date.now());
      state.hearts = hearts.hearts;
      state.heartsSince = hearts.since;
      state.streak = practiceStreak(state.streak, today());
      commit();
      showSummary('Review done!', result, XP_REVIEW_SESSION, xpBefore, 'Your hard work earned a heart. ❤️');
    },
  });
}

function runSession(options: {
  kind: 'lesson' | 'review';
  label: string;
  exercises: Exercise[];
  finish: (result: SessionResult) => void;
}): void {
  leaveSession();
  document.body.classList.add('in-session');
  const { exercises } = options;
  const result: SessionResult = { correct: 0, answered: 0, mistakes: 0, xp: 0, outOfHearts: false };
  let index = 0;
  let combo = 0;
  let phase: 'intro' | 'answer' | 'feedback' = 'answer';
  let rendered: Rendered | null = null;

  const quit = el('button', { type: 'button', class: 'quit', 'aria-label': 'Quit and go back', text: '✕' });
  quit.addEventListener('click', () => route());
  const progress = el('div', { class: 'bar session-bar', role: 'progressbar', 'aria-label': 'Lesson progress' });
  const progressFill = el('span');
  progress.append(progressFill);
  const hearts = el('span', { class: 'session-hearts' });
  const drawHearts = (): void => {
    hearts.textContent = options.kind === 'lesson' ? `❤️ ${state.hearts}` : '🔁';
    hearts.setAttribute('aria-label', options.kind === 'lesson' ? `${state.hearts} hearts left` : 'Review: no hearts lost');
  };
  drawHearts();

  const mascot = createMascot({ size: 'small', greeting: ['Zug zug. Show me what you know.', undefined] });
  const stage = el('div', { class: 'stage' });
  const feedback = el('div', { class: 'feedback', role: 'status', 'aria-live': 'polite' });
  const main = el('button', { type: 'button', class: 'cta wide', text: 'Check' });
  const foot = el('div', { class: 'session-foot' }, feedback, main);

  show(
    el(
      'div',
      { class: 'session' },
      el('div', { class: 'session-top' }, quit, progress, hearts),
      el('p', { class: 'session-label', text: options.label }),
      mascot.element,
      stage,
      foot,
    ),
  );

  const updateReady = (): void => {
    if (phase === 'answer') main.disabled = rendered === null || !rendered.ready();
  };

  const step = (): void => {
    progressFill.style.width = `${Math.round((index / exercises.length) * 100)}%`;
    progress.setAttribute('aria-valuenow', String(Math.round((index / exercises.length) * 100)));
    feedback.className = 'feedback';
    feedback.replaceChildren();
    const exercise = exercises[index];
    if (exercise === undefined) {
      options.finish(result);
      return;
    }
    if (exercise.kind === 'intro') {
      phase = 'intro';
      rendered = null;
      const { entry } = exercise;
      stage.replaceChildren(
        el(
          'div',
          { class: 'exercise intro' },
          el('p', { class: 'eyebrow', text: 'New word' }),
          el('p', { class: 'big-orcish', text: entry.orcish }),
          pronLine(entry),
          el('p', { class: 'big-meaning', text: entry.meaning }),
          entry.status === 'official' ? null : statusBadge(entry.status),
          entryDetails(entry),
        ),
      );
      if (entry.id === 'zug-zug') mascot.say('Zug zug! Every peon’s first word.', 'Say it when told to do anything.', 'happy');
      else mascot.say(`${entry.orcish} Remember that.`, undefined, 'idle');
      speak(entry.say);
      main.textContent = 'Zug zug!';
      main.disabled = false;
      main.focus();
      return;
    }
    phase = 'answer';
    rendered = renderExercise(exercise, updateReady, fallbackMeaning);
    stage.replaceChildren(rendered.element);
    main.textContent = 'Check';
    main.disabled = true;
    rendered.focus();
  };

  const check = (): void => {
    const exercise = exercises[index];
    if (rendered === null || exercise === undefined || exercise.kind === 'intro' || !rendered.ready()) return;
    phase = 'feedback';
    const ok = rendered.check();
    rendered.lock();
    const now = Date.now();
    for (const entry of entriesOf(exercise)) state.deck[entry.id] = reviewCard(state.deck[entry.id], ok, now);
    result.answered++;
    state.answered++;
    const details: (Node | string | null)[] = [];
    if (exercise.kind !== 'match') {
      details.push(
        el('p', { class: 'feedback-word' }, el('b', { text: exercise.entry.orcish }), ` = ${exercise.entry.meaning}`),
        pronLine(exercise.entry),
        entryDetails(exercise.entry),
      );
    }
    if (ok) {
      combo++;
      result.correct++;
      state.correct++;
      const gained = answerXp(combo);
      result.xp += gained;
      state.xp += gained;
      cheer(mascot, combo);
      feedback.className = 'feedback right';
      feedback.replaceChildren(el('h3', { text: `Correct! +${gained} XP` }), ...details.filter((d) => d !== null));
      main.textContent = 'Zug zug!';
    } else {
      combo = 0;
      result.mistakes++;
      if (options.kind === 'lesson') {
        const lost = loseHeart({ hearts: state.hearts, since: state.heartsSince }, now);
        state.hearts = lost.hearts;
        state.heartsSince = lost.since;
        if (state.hearts === 0) result.outOfHearts = true;
      }
      mascot.say(pick(GRUMBLES), undefined, 'grumpy');
      feedback.className = 'feedback wrong';
      feedback.replaceChildren(
        el('h3', { text: exercise.kind === 'match' ? 'Too many wrong pairs' : 'Not quite' }),
        el('p', { class: 'solution' }, 'Answer: ', el('b', { text: rendered.solution })),
        ...details.filter((d) => d !== null),
      );
      main.textContent = result.outOfHearts ? 'Out of hearts…' : 'Continue';
    }
    drawHearts();
    commit();
    main.disabled = false;
    main.focus();
  };

  main.addEventListener('click', () => {
    if (phase === 'answer') check();
    else if (result.outOfHearts) options.finish(result);
    else {
      index++;
      step();
    }
  });

  onKey = (event) => {
    if (event.key === 'Escape') {
      route();
      return;
    }
    const target = event.target;
    if (event.key === 'Enter') {
      // Buttons handle their own Enter; elsewhere (the text box) Enter checks or continues.
      if (target instanceof HTMLButtonElement) return;
      event.preventDefault();
      if (!main.disabled) main.click();
      return;
    }
    if (target instanceof HTMLInputElement) return;
    if (phase === 'answer' && rendered?.key(event)) event.preventDefault();
  };

  step();
}

function showSummary(title: string, result: SessionResult, bonus: number, xpBefore: number, extra?: string): void {
  leaveSession();
  const accuracy = result.answered === 0 ? 100 : Math.round((result.correct / result.answered) * 100);
  const before = rankFor(xpBefore).rank;
  const after = rankFor(state.xp).rank;
  const promoted = before.name !== after.name;
  const mascot = createMascot({
    greeting: promoted
      ? [`Lok'tar! You are a ${after.name} now!`, 'Victory! Me salute you. Slowly.']
      : result.mistakes === 0
        ? ['Zug zug! Perfect. Me almost impressed.', 'Okay, will do… more of that.']
        : ['Job done. Me go eat now.', 'Zug zug.'],
  });
  mascot.mood('happy');
  const back = el('button', { type: 'button', class: 'cta' }, 'Zug zug!');
  back.addEventListener('click', () => {
    if (location.hash === '' || location.hash === '#/') route();
    else location.hash = '#/';
  });
  show(
    el(
      'section',
      { class: 'summary' },
      mascot.element,
      el('h1', { text: title }),
      el(
        'div',
        { class: 'tiles-row' },
        el('div', { class: 'tile-stat' }, el('b', { text: `+${result.xp + bonus}` }), el('span', { text: 'XP' })),
        el('div', { class: 'tile-stat' }, el('b', { text: `${accuracy}%` }), el('span', { text: 'accuracy' })),
        el('div', { class: 'tile-stat' }, el('b', { text: `🔥 ${visibleStreak(state.streak, today())}` }), el('span', { text: 'day streak' })),
      ),
      promoted ? el('p', { class: 'promo', text: `Promoted: ${before.name} → ${after.name}` }) : null,
      extra === undefined ? null : el('p', { class: 'muted', text: extra }),
      back,
    ),
  );
  back.focus();
}

function showOutOfHearts(): void {
  leaveSession();
  syncHearts();
  const wait = HEART_REFILL_MS - (Date.now() - state.heartsSince);
  const mascot = createMascot({ greeting: ['Kagh! Out of hearts.', '“Run!” Go rest. Or go review.'] });
  mascot.mood('grumpy');
  const review = el('a', { class: 'cta', href: '#/review', text: 'Review to earn a heart' });
  show(
    el(
      'section',
      { class: 'summary' },
      mascot.element,
      el('h1', { text: 'No hearts left' }),
      el('p', { class: 'muted', text: `A heart comes back every ${HEART_REFILL_MS / 60_000} minutes; the next in about ${duration(wait)}. Finishing a review earns one right away.` }),
      review,
      el('a', { class: 'button secondary', href: '#/', text: 'Back to the path' }),
    ),
  );
}

// ---------------------------------------------------------------- review deck

function showReview(): void {
  const learned = learnedEntries();
  const due = dueEntries();
  const mascot = createMascot({
    size: 'small',
    greeting:
      learned.length === 0
        ? ['No words in your deck yet.', 'Learn some first. Zug zug.']
        : due.length > 0
          ? [`${due.length} word${due.length === 1 ? '' : 's'} getting rusty.`, 'Sharpen them before they fall out of your head.']
          : ['Deck is sharp. Nothing due.', 'Practice anyway? A peon never rests.'],
  });
  const actions = el('div', { class: 'actions' });
  if (due.length > 0) {
    const start = el('button', { type: 'button', class: 'cta' }, `Zug zug! Review ${Math.min(10, due.length)}`);
    start.addEventListener('click', () => startReview(due.slice(0, 10)));
    actions.append(start);
  } else if (learned.length > 0) {
    const practice = el('button', { type: 'button', class: 'cta' }, 'Zug zug! Practice weakest');
    practice.addEventListener('click', () =>
      startReview(
        weakestIds(state.deck)
          .slice(0, 6)
          .map((id) => ENTRY_BY_ID.get(id))
          .filter((e): e is Entry => e !== undefined),
      ),
    );
    actions.append(practice);
  } else {
    actions.append(el('a', { class: 'cta', href: '#/', text: 'Zug zug! Start learning' }));
  }
  const nextAt = nextDue(state.deck);
  const info =
    learned.length === 0
      ? 'Every word you learn joins this deck. Right answers push a word further into the future (10 min, 1 day, 3 days, a week…); a miss brings it straight back.'
      : due.length === 0 && nextAt !== null
        ? `Next word due in ${duration(nextAt - Date.now())}. A finished review also earns a heart.`
        : 'Review costs no hearts, and finishing one earns a heart back.';

  const list = el('ul', { class: 'deck-list' });
  for (const id of weakestIds(state.deck)) {
    const entry = ENTRY_BY_ID.get(id);
    const card = state.deck[id];
    if (entry === undefined || card === undefined) continue;
    const meter = el('span', { class: 'meter', title: `Box ${card.box}`, 'aria-label': `Strength ${Math.round(strength(card) * 100)}%` });
    meter.append(el('span', { style: `width:${Math.max(6, Math.round(strength(card) * 100))}%` }));
    list.append(
      el(
        'li',
        {},
        el('span', { class: 'deck-word orcish', text: entry.orcish }),
        el('span', { class: 'deck-meaning muted', text: entry.short }),
        meter,
        el('span', { class: 'deck-due small', text: card.due <= Date.now() ? 'due' : `in ${duration(card.due - Date.now())}` }),
      ),
    );
  }
  show(
    el('h1', { class: 'page-title', text: 'Review deck' }),
    el('section', { class: 'card review-head' }, mascot.element, el('p', { class: 'muted', text: info }), actions),
    learned.length > 0 ? el('h2', { class: 'section-title', text: `Your deck · ${learned.length} words` }) : '',
    learned.length > 0 ? list : '',
  );
}

// ---------------------------------------------------------------- phrasebook

function showWords(): void {
  const legend = el(
    'p',
    { class: 'legend' },
    statusBadge('official'),
    ' translated in Blizzard material · ',
    statusBadge('uncertain'),
    ' documented word, meaning unconfirmed or partial · ',
    statusBadge('fan'),
    ' community reading, not official',
  );
  const pronLegend = el(
    'p',
    { class: 'legend' },
    'Pronunciation: stressed syllable in ',
    el('b', { text: 'CAPITALS' }),
    ', then IPA. ',
    el('span', { class: 'pron-tag pron-in-game', text: 'heard in-game' }),
    ' voiced in a Warcraft game · ',
    el('span', { class: 'pron-tag pron-wiki', text: 'Warcraft Wiki' }),
    ' from a wiki pronunciation key · ',
    el('span', { class: 'pron-tag pron-guessed', text: 'guessed' }),
    ' no voice line to check, read from the spelling',
  );
  const sections = UNITS.map((unit, u) =>
    el(
      'section',
      { class: 'word-unit' },
      el('h2', { class: 'section-title' }, `${unit.icon} Unit ${u + 1}: ${unit.title}`),
      el(
        'div',
        { class: 'word-grid' },
        ...unit.entries.map((entry) => {
          const card = state.deck[entry.id];
          return el(
            'article',
            { class: 'card word-card' },
            el('h3', { class: 'orcish', text: entry.orcish }),
            pronLine(entry),
            el('p', { class: 'word-meaning', text: entry.meaning }),
            el('p', {}, statusBadge(entry.status), card ? el('span', { class: 'small learned', text: ` · learned, box ${card.box}` }) : ''),
            entryDetails(entry),
          );
        }),
      ),
    ),
  );
  show(
    el('h1', { class: 'page-title', text: 'Phrasebook' }),
    el('p', { class: 'muted', text: `All ${ALL_ENTRIES.length} words and phrases, with who says them and where each meaning comes from.` }),
    legend,
    pronLegend,
    ...sections,
  );
  view.classList.add('wide');
}

// ---------------------------------------------------------------- Trial of the Horde

const TRIAL_MS = 60_000;
const TRIAL_PENALTY_MS = 3_000;

function showTrialIntro(): void {
  const mascot = createMascot({ size: 'small', greeting: ['Sixty seconds. Every word. No mercy.', 'Lok’tar ogar: victory or death.'] });
  const name = el('input', {
    type: 'text',
    class: 'type-input',
    maxlength: '24',
    autocomplete: 'off',
    placeholder: 'Your orc name (optional)',
    'aria-label': 'Your orc name, shown on the shared result',
  });
  name.value = state.orcName;
  const start = el('button', { type: 'button', class: 'cta' }, 'Zug zug!');
  start.addEventListener('click', () => {
    state.orcName = cleanName(name.value);
    commit();
    runTrial();
  });
  name.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') start.click();
  });
  show(
    el('h1', { class: 'page-title', text: 'Trial of the Horde' }),
    el(
      'section',
      { class: 'card trial-card' },
      mascot.element,
      el(
        'ul',
        { class: 'rules' },
        el('li', { text: '60 seconds on the clock, questions from all six units.' }),
        el('li', { text: 'Right answer: +1. Wrong answer: −3 seconds.' }),
        el('li', { text: 'Keys 1–4 answer. Your score becomes a link to brag with.' }),
        el('li', { text: `Titles: Peon < 9 ≤ Grunt < 17 ≤ Blademaster < 25 ≤ Warchief.` }),
      ),
      state.bestTrial > 0 ? el('p', { class: 'small', text: `Your best: ${state.bestTrial} (${trialTitle(state.bestTrial)})` }) : null,
      name,
      start,
    ),
  );
  start.focus();
}

function runTrial(): void {
  leaveSession();
  document.body.classList.add('in-session');
  let score = 0;
  let answered = 0;
  let end = Date.now() + TRIAL_MS;
  let last = '';
  let busy = false;
  let rendered: Rendered | null = null;
  const timeBar = el('div', { class: 'bar trial-bar', role: 'timer', 'aria-label': 'Time left' });
  const timeFill = el('span');
  timeBar.append(timeFill);
  const clock = el('span', { class: 'trial-clock' });
  const scoreEl = el('span', { class: 'trial-score', 'aria-live': 'polite' });
  const stage = el('div', { class: 'stage' });
  const quit = el('button', { type: 'button', class: 'quit', 'aria-label': 'Quit the trial', text: '✕' });
  quit.addEventListener('click', () => route());
  show(
    el(
      'div',
      { class: 'session trial' },
      el('div', { class: 'session-top' }, quit, timeBar, clock),
      el('p', { class: 'session-label' }, 'Trial of the Horde · ', scoreEl),
      stage,
    ),
  );

  const ask = (): void => {
    const entry = pick(ALL_ENTRIES.filter((e) => e.id !== last));
    last = entry.id;
    const exercise = exerciseFor(entry, Math.random() < 0.5 ? 'pickMeaning' : 'pickOrcish', ALL_ENTRIES, Math.random);
    const current = renderExercise(exercise, () => answer(current), fallbackMeaning);
    rendered = current;
    stage.replaceChildren(current.element);
    current.focus();
  };

  const answer = (current: Rendered): void => {
    if (busy || current !== rendered) return;
    busy = true;
    const ok = current.check();
    current.lock();
    answered++;
    if (ok) score++;
    else end -= TRIAL_PENALTY_MS;
    scoreEl.textContent = `${score} point${score === 1 ? '' : 's'}`;
    stage.classList.toggle('flash-right', ok);
    stage.classList.toggle('flash-wrong', !ok);
    window.setTimeout(() => {
      busy = false;
      stage.classList.remove('flash-right', 'flash-wrong');
      if (Date.now() < end) ask();
    }, ok ? 300 : 700);
  };

  const tick = window.setInterval(() => {
    const left = Math.max(0, end - Date.now());
    timeFill.style.width = `${(left / TRIAL_MS) * 100}%`;
    clock.textContent = `${Math.ceil(left / 1000)}s`;
    timeBar.classList.toggle('low', left < 10_000);
    if (left <= 0) finish();
  }, 100);

  const finish = (): void => {
    leaveSession();
    state.bestTrial = Math.max(state.bestTrial, score);
    state.xp += score;
    state.answered += answered;
    state.correct += score;
    state.streak = practiceStreak(state.streak, today());
    commit();
    showTrialResult({ score, answered, name: state.orcName, date: today() }, true);
  };

  cleanup = () => window.clearInterval(tick);
  onKey = (event) => {
    if (event.key === 'Escape') route();
    else if (rendered?.key(event)) event.preventDefault();
  };
  scoreEl.textContent = '0 points';
  ask();
}

function resultCard(result: { score: number; answered: number; name: string; date: string }): HTMLElement {
  const title = trialTitle(result.score);
  const accuracy = result.answered === 0 ? 0 : Math.round((result.score / result.answered) * 100);
  return el(
    'div',
    { class: 'result-card' },
    el('p', { class: 'eyebrow', text: `Trial of the Horde · ${result.date}` }),
    el('p', { class: 'result-name', text: result.name || 'A nameless peon' }),
    el('p', { class: 'result-score' }, el('b', { text: String(result.score) }), ' points'),
    el('p', { class: 'result-title', text: title }),
    el('p', { class: 'small', text: `${result.answered} answered · ${accuracy}% right` }),
  );
}

function showTrialResult(result: { score: number; answered: number; name: string; date: string }, own: boolean): void {
  const link = `${location.origin}${location.pathname}#/r/${encodeResult(result)}`;
  const title = trialTitle(result.score);
  const mascot = createMascot({
    size: 'small',
    greeting:
      title === 'Warchief'
        ? ["Lok'tar ogar!", 'Victory! The Horde bows. Me too, a little.']
        : title === 'Peon'
          ? ['Zug zug… you and me, same rank.', 'Back to the gold mine. Then try again.']
          : ['Gol’kosh! Not bad.', `By my axe! A true ${title}.`],
  });
  const share = el('button', { type: 'button', class: 'cta' }, 'Share result');
  const field = el('input', { type: 'text', class: 'type-input share-field', readonly: '', 'aria-label': 'Result link' });
  field.value = link;
  share.addEventListener('click', async () => {
    const text = `I scored ${result.score} (${title}) in the Trial of the Horde at Grunt Academy. Zug zug!`;
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: 'Trial of the Horde', text, url: link });
        return;
      }
      await navigator.clipboard.writeText(`${text} ${link}`);
      share.textContent = 'Link copied!';
    } catch {
      field.select();
      share.textContent = 'Copy the link below';
    }
  });
  const again = el('button', { type: 'button', class: 'button secondary', text: 'Try again' });
  again.addEventListener('click', () => {
    if (location.hash === '#/trial') showTrialIntro();
    else location.hash = '#/trial';
  });
  show(
    el('h1', { class: 'page-title', text: own ? 'Trial complete' : 'Trial of the Horde' }),
    el('section', { class: 'card trial-card' }, mascot.element, resultCard(result), share, field, again),
  );
  if (own) history.replaceState(null, '', '#/trial');
}

function showShared(code: string): void {
  const result = decodeResult(code);
  if (result === null) {
    const mascot = createMascot({ size: 'small', greeting: ['This scroll is smudged.', 'The result link is broken or was edited.'] });
    mascot.mood('grumpy');
    show(
      el('h1', { class: 'page-title', text: 'Trial of the Horde' }),
      el('section', { class: 'card trial-card' }, mascot.element, el('a', { class: 'cta', href: '#/trial', text: 'Zug zug! Take the Trial' })),
    );
    return;
  }
  const mascot = createMascot({
    size: 'small',
    greeting: [`${result.name || 'Some peon'} challenges you!`, 'Mak’gora: a duel of honor. Accept?'],
  });
  show(
    el('h1', { class: 'page-title', text: 'A challenge from the Horde' }),
    el(
      'section',
      { class: 'card trial-card' },
      mascot.element,
      resultCard(result),
      el('a', { class: 'cta', href: '#/trial', text: 'Zug zug! Beat that score' }),
      el('a', { class: 'button secondary', href: '#/', text: 'Learn Orcish first' }),
    ),
  );
}

route();
