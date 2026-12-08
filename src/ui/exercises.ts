// Draws one exercise and knows whether it was answered right.

import { ALL_ENTRIES, type Entry, type Pron } from '../data/vocab.ts';
import { type GradedExercise, isTypedCorrect, shuffle, tilesCorrect } from '../logic/lesson.ts';
import { syllables } from '../logic/voice.ts';
import { canSpeak, speak, speechState } from './speech.ts';

const BY_ORCISH = new Map(ALL_ENTRIES.map((entry) => [entry.orcish, entry]));

export interface Rendered {
  element: HTMLElement;
  /** Whether there is an answer to check. */
  ready(): boolean;
  check(): boolean;
  /** The right answer, as shown after a mistake. */
  solution: string;
  /** Handles a key; returns true when used. */
  key(event: KeyboardEvent): boolean;
  focus(): void;
  /** Freeze input after checking. */
  lock(): void;
}

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<Record<string, string>> = {},
  ...children: (Node | string | null | undefined)[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (value === undefined) continue;
    if (name === 'class') node.className = value;
    else if (name === 'text') node.textContent = value;
    else node.setAttribute(name, value);
  }
  for (const child of children) if (child !== null && child !== undefined) node.append(child);
  return node;
}

function speechProblem(): string | null {
  const state = speechState();
  if (state === 'none') return 'Speech is not available in this browser';
  if (state === 'no-english') return 'No English voice on this device: add one in your system text-to-speech settings';
  return null;
}

/** A speaker button that says the word's respelling. */
export function speakButton(entry: Entry, label = 'Hear it'): HTMLButtonElement {
  const button = el(
    'button',
    { type: 'button', class: 'speak', 'aria-label': `${label}: ${entry.orcish}`, title: label },
    '🔊',
  );
  const problem = speechProblem();
  if (problem !== null) {
    button.disabled = true;
    button.title = problem;
  }
  button.addEventListener('click', () => {
    if (!speak(entry.say)) {
      button.disabled = true;
      button.title = speechProblem() ?? 'Speech failed';
    }
  });
  return button;
}

/** The respelling with stressed syllables in bold: loke-<b>TAR</b> <b>OH</b>-gar. */
export function sayText(entry: Entry): HTMLElement {
  const out = el('span', { class: 'say', 'aria-label': `Say it: ${entry.say}` });
  for (const syllable of syllables(entry.say)) {
    out.append(syllable.stressed ? el('b', { text: syllable.text }) : syllable.text, syllable.join);
  }
  return out;
}

const PRON_TAG: Record<Pron, { text: string; title: string }> = {
  'in-game': { text: 'heard in-game', title: 'This word is voiced in a Warcraft game' },
  wiki: { text: 'Warcraft Wiki', title: 'From a Warcraft Wiki pronunciation key' },
  guessed: { text: 'guessed', title: 'No voice line or pronunciation key to check: this is a reading of the spelling' },
};

/** Speaker button, respelling, IPA and how sure the pronunciation is. */
export function pronLine(entry: Entry, withButton = true): HTMLElement {
  const tag = PRON_TAG[entry.pron];
  const title = entry.pronNote === undefined ? tag.title : `${tag.title}. ${entry.pronNote}`;
  return el(
    'p',
    { class: 'pron' },
    withButton ? speakButton(entry) : null,
    sayText(entry),
    el('span', { class: 'ipa', text: entry.ipa }),
    el('span', { class: `pron-tag pron-${entry.pron}`, title, text: tag.text }),
  );
}

function prompt(title: string, ...body: (Node | string)[]): HTMLElement {
  return el('div', { class: 'prompt' }, el('h2', { class: 'prompt-title', text: title }), ...body);
}

/** Options as numbered buttons; keys 1-4 pick one. */
function choiceExercise(
  title: string,
  body: (Node | string)[],
  options: string[],
  answer: number,
  onChange: () => void,
  orcishOptions: boolean,
): Rendered {
  let picked = -1;
  let locked = false;
  const buttons = options.map((text, i) => {
    const entry = orcishOptions ? BY_ORCISH.get(text) : undefined;
    const button = el(
      'button',
      { type: 'button', class: `choice${orcishOptions ? ' orcish' : ''}`, 'aria-pressed': 'false' },
      el('kbd', { text: String(i + 1) }),
      el(
        'span',
        { class: 'opt' },
        el('span', { class: 'opt-text', text }),
        entry === undefined ? null : el('span', { class: 'opt-say' }, sayText(entry)),
      ),
    );
    button.addEventListener('click', () => pick(i));
    return button;
  });
  const pick = (i: number): void => {
    if (locked || i < 0 || i >= options.length) return;
    picked = i;
    buttons.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
    onChange();
  };
  const element = el('div', { class: 'exercise' }, prompt(title, ...body), el('div', { class: 'choices' }, ...buttons));
  return {
    element,
    ready: () => picked >= 0,
    check: () => picked === answer,
    solution: options[answer] ?? '',
    key: (event) => {
      const n = Number(event.key);
      if (Number.isInteger(n) && n >= 1 && n <= options.length) {
        pick(n - 1);
        buttons[n - 1]?.focus();
        return true;
      }
      return false;
    },
    focus: () => buttons[0]?.focus(),
    lock: () => {
      locked = true;
      buttons.forEach((b, j) => {
        b.disabled = true;
        if (j === answer) b.classList.add('right');
        else if (j === picked) b.classList.add('wrong');
      });
    },
  };
}

function typeExercise(entry: Entry, onChange: () => void): Rendered {
  const input = el('input', {
    type: 'text',
    class: 'type-input',
    autocomplete: 'off',
    autocapitalize: 'off',
    spellcheck: 'false',
    'aria-label': 'Type it in Orcish',
    placeholder: 'Type it in Orcish…',
  });
  input.addEventListener('input', onChange);
  const hint = el('p', { class: 'hint', text: 'Apostrophes, hyphens and capitals don\'t matter.' });
  const element = el(
    'div',
    { class: 'exercise' },
    prompt('Say it in Orcish', el('p', { class: 'big-meaning', text: `“${entry.meaning}”` })),
    input,
    hint,
  );
  return {
    element,
    ready: () => input.value.trim() !== '',
    check: () => isTypedCorrect(input.value, entry),
    solution: entry.orcish,
    key: () => false,
    focus: () => input.focus(),
    lock: () => {
      input.readOnly = true;
    },
  };
}

function tileExercise(ex: Extract<GradedExercise, { kind: 'tiles' }>, onChange: () => void): Rendered {
  const chosen: number[] = [];
  let locked = false;
  const line = el('div', { class: 'tile-line', 'aria-label': 'Your answer' });
  const bank = el('div', { class: 'tile-bank', 'aria-label': 'Word tiles' });
  const bankButtons = ex.tiles.map((text, i) => {
    const button = el('button', { type: 'button', class: `tile${ex.toOrcish ? ' orcish' : ''}`, text });
    button.addEventListener('click', () => add(i));
    return button;
  });
  bank.append(...bankButtons);
  const draw = (): void => {
    line.replaceChildren(
      ...chosen.map((i, position) => {
        const button = el('button', { type: 'button', class: `tile placed${ex.toOrcish ? ' orcish' : ''}`, text: ex.tiles[i] });
        button.setAttribute('aria-label', `Remove ${ex.tiles[i]}`);
        button.addEventListener('click', () => remove(position));
        return button;
      }),
    );
    bankButtons.forEach((b, i) => {
      b.disabled = locked || chosen.includes(i);
    });
    onChange();
  };
  const add = (i: number): void => {
    if (locked || chosen.includes(i)) return;
    chosen.push(i);
    draw();
  };
  const remove = (position: number): void => {
    if (locked) return;
    chosen.splice(position, 1);
    draw();
  };
  const title = ex.toOrcish ? 'Build it in Orcish' : 'Build the meaning';
  const shown = ex.toOrcish
    ? el('p', { class: 'big-meaning', text: `“${ex.entry.short}”` })
    : el('div', {}, el('p', { class: 'big-orcish', text: ex.entry.orcish }), pronLine(ex.entry));
  const element = el('div', { class: 'exercise' }, prompt(title, shown), line, bank);
  draw();
  return {
    element,
    ready: () => chosen.length > 0,
    check: () => tilesCorrect(chosen.map((i) => ex.tiles[i] ?? ''), ex.answer),
    solution: ex.answer.join(' '),
    key: (event) => {
      if (event.key === 'Backspace' && chosen.length > 0 && !(event.target instanceof HTMLInputElement)) {
        remove(chosen.length - 1);
        return true;
      }
      const n = Number(event.key);
      if (Number.isInteger(n) && n >= 1 && n <= ex.tiles.length) {
        add(n - 1);
        return true;
      }
      return false;
    },
    focus: () => bankButtons.find((b) => !b.disabled)?.focus(),
    lock: () => {
      locked = true;
      draw();
      line.querySelectorAll('button').forEach((b) => (b.disabled = true));
    },
  };
}

function matchExercise(entries: Entry[], onChange: () => void): Rendered {
  let mistakes = 0;
  let selected: { side: 'o' | 'e'; id: string; button: HTMLButtonElement } | null = null;
  const matched = new Set<string>();
  const make = (side: 'o' | 'e', entry: Entry): HTMLButtonElement => {
    const button = el('button', {
      type: 'button',
      class: `pair${side === 'o' ? ' orcish' : ''}`,
      text: side === 'o' ? entry.orcish : entry.short,
      'aria-pressed': 'false',
    });
    button.addEventListener('click', () => {
      if (matched.has(entry.id)) return;
      if (selected === null || selected.side === side) {
        selected?.button.setAttribute('aria-pressed', 'false');
        selected = { side, id: entry.id, button };
        button.setAttribute('aria-pressed', 'true');
        if (side === 'o') speak(entry.say);
        return;
      }
      const other = selected;
      selected = null;
      other.button.setAttribute('aria-pressed', 'false');
      if (other.id === entry.id) {
        matched.add(entry.id);
        for (const b of [button, other.button]) {
          b.classList.add('right');
          b.disabled = true;
        }
        onChange();
      } else {
        mistakes++;
        for (const b of [button, other.button]) {
          b.classList.add('wrong');
          window.setTimeout(() => b.classList.remove('wrong'), 450);
        }
      }
    });
    return button;
  };
  const left = shuffle(entries, Math.random).map((e) => make('o', e));
  const right = shuffle(entries, Math.random).map((e) => make('e', e));
  const element = el(
    'div',
    { class: 'exercise' },
    prompt('Match the pairs'),
    el('div', { class: 'pairs' }, el('div', { class: 'pair-col' }, ...left), el('div', { class: 'pair-col' }, ...right)),
  );
  return {
    element,
    ready: () => matched.size === entries.length,
    // One slip is forgiven.
    check: () => mistakes <= 1,
    solution: entries.map((e) => `${e.orcish} = ${e.short}`).join(' · '),
    key: () => false,
    focus: () => left[0]?.focus(),
    lock: () => undefined,
  };
}

export function renderExercise(
  ex: GradedExercise,
  onChange: () => void,
  fallbackMeaning: (entry: Entry) => Extract<GradedExercise, { kind: 'pickMeaning' }>,
): Rendered {
  switch (ex.kind) {
    case 'pickMeaning':
      return choiceExercise(
        'What does this mean?',
        [el('p', { class: 'big-orcish', text: ex.entry.orcish }), pronLine(ex.entry)],
        ex.options,
        ex.answer,
        onChange,
        false,
      );
    case 'pickOrcish':
      return choiceExercise(
        'Which is the Orcish for…',
        [el('p', { class: 'big-meaning', text: `“${ex.entry.short}”` })],
        ex.options,
        ex.answer,
        onChange,
        true,
      );
    case 'listen': {
      if (!canSpeak()) return listenFallback(ex.entry, fallbackMeaning, onChange);
      const play = el('button', { type: 'button', class: 'listen-play' }, '🔊 ', el('span', { text: 'Play' }));
      const slow = el('button', { type: 'button', class: 'listen-slow', text: '🐢 Slower' });
      // If speech fails after all (no English voice), switch to the written version.
      play.addEventListener('click', () => speak(ex.entry.say) || cant.click());
      slow.addEventListener('click', () => speak(ex.entry.say, true) || cant.click());
      const cant = el('button', { type: 'button', class: 'link-button', text: 'Can\'t listen now' });
      const rendered = choiceExercise(
        'Which phrase did the grunt shout?',
        [el('div', { class: 'listen-row' }, play, slow), cant],
        ex.options,
        ex.answer,
        onChange,
        true,
      );
      window.setTimeout(() => speak(ex.entry.say), 250);
      // Swap this exercise for its text version in place.
      cant.addEventListener('click', () => {
        const swapped = listenFallback(ex.entry, fallbackMeaning, onChange);
        rendered.element.replaceWith(swapped.element);
        Object.assign(rendered, swapped);
        onChange();
        swapped.focus();
      });
      return rendered;
    }
    case 'type':
      return typeExercise(ex.entry, onChange);
    case 'tiles':
      return tileExercise(ex, onChange);
    case 'match':
      return matchExercise(ex.entries, onChange);
  }
}

/** Without speech: the grunt's shout is written down, and you pick what it means. */
function listenFallback(
  entry: Entry,
  fallbackMeaning: (entry: Entry) => Extract<GradedExercise, { kind: 'pickMeaning' }>,
  onChange: () => void,
): Rendered {
  const ex = fallbackMeaning(entry);
  return choiceExercise(
    'The grunt shouts… what does it mean?',
    [el('p', { class: 'big-orcish shout', text: `“${entry.orcish.toUpperCase()}”` }), pronLine(entry, false)],
    ex.options,
    ex.answer,
    onChange,
    false,
  );
}
