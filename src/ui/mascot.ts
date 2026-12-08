// Gruk, the academy's peon drill-sergeant: an original SVG orc (no Blizzard art) with moods and a speech bubble.
// Poke him five times and he gets annoyed; keep going and he goes on strike.

export type Mood = 'idle' | 'happy' | 'grumpy' | 'annoyed' | 'strike';

const SVG = `
<svg viewBox="0 0 160 170" aria-hidden="true" focusable="false">
  <g class="pick">
    <rect x="120" y="70" width="7" height="92" rx="3" transform="rotate(18 124 116)" fill="#7a4a24" />
    <path d="M112 74 q22 -22 50 -6 q-26 -6 -48 14z" fill="#a8b0b5" stroke="#3a3f42" stroke-width="2" />
  </g>
  <path d="M30 170 q6 -42 50 -46 q44 4 50 46z" fill="#8a5a2b" stroke="#3b2412" stroke-width="3" />
  <path d="M46 150 q34 10 68 0" fill="none" stroke="#d9b36a" stroke-width="4" stroke-linecap="round" />
  <path d="M60 124 q20 10 40 0 l-4 12 q-16 6 -32 0z" fill="#6e9a42" />
  <g class="ears" fill="#7aa64a" stroke="#2f4a1c" stroke-width="3" stroke-linejoin="round">
    <path d="M46 74 L8 58 L44 96z" />
    <path d="M114 74 L152 58 L116 96z" />
  </g>
  <ellipse cx="80" cy="82" rx="38" ry="42" fill="#7aa64a" stroke="#2f4a1c" stroke-width="3" />
  <path d="M70 42 q10 -22 20 0" fill="#1d1a16" />
  <rect x="74" y="38" width="12" height="5" rx="2" fill="#c0392b" />
  <g class="eyes">
    <ellipse cx="65" cy="78" rx="8" ry="6.5" fill="#fff6d6" />
    <ellipse cx="95" cy="78" rx="8" ry="6.5" fill="#fff6d6" />
    <circle class="pupil" cx="66" cy="79" r="3.4" fill="#1d1a16" />
    <circle class="pupil" cx="94" cy="79" r="3.4" fill="#1d1a16" />
  </g>
  <g class="brows" stroke="#2f4a1c" stroke-width="6" stroke-linecap="round">
    <line class="brow-l" x1="54" y1="66" x2="74" y2="70" />
    <line class="brow-r" x1="106" y1="66" x2="86" y2="70" />
  </g>
  <ellipse cx="80" cy="92" rx="9" ry="6" fill="#5f8a38" />
  <circle cx="76" cy="93" r="1.6" fill="#2f4a1c" /><circle cx="84" cy="93" r="1.6" fill="#2f4a1c" />
  <g class="mouth m-idle"><path d="M64 106 q16 5 32 0" fill="none" stroke="#2f4a1c" stroke-width="3.5" stroke-linecap="round" /></g>
  <g class="mouth m-happy"><path d="M62 102 q18 22 36 0z" fill="#6b1f1a" stroke="#2f4a1c" stroke-width="3" stroke-linejoin="round" /></g>
  <g class="mouth m-grumpy"><path d="M64 110 q16 -8 32 0" fill="none" stroke="#2f4a1c" stroke-width="3.5" stroke-linecap="round" /></g>
  <g class="tusks" fill="#fff6d6" stroke="#5c5440" stroke-width="1.5">
    <path d="M66 108 l3 -12 l4 11z" /><path d="M94 108 l-3 -12 l-4 11z" />
  </g>
  <g class="steam" fill="#e8e2d6" opacity="0.9">
    <circle cx="36" cy="40" r="7" /><circle cx="28" cy="28" r="5" /><circle cx="124" cy="40" r="7" /><circle cx="132" cy="28" r="5" />
  </g>
  <g class="sign">
    <rect x="22" y="120" width="116" height="34" rx="4" fill="#efe3c8" stroke="#3b2412" stroke-width="3" />
    <text x="80" y="143" text-anchor="middle" font-size="17" font-weight="900" fill="#8e1b14" font-family="system-ui, sans-serif">ON STRIKE</text>
  </g>
</svg>`;

// Original lines, in the spirit of a peon who has been poked once too often.
const ANNOYED = [
  'Hey! Me working here.',
  'Poke, poke, poke. You ever chop wood yourself?',
  'Me have quota. You are not on quota.',
  'Keep poking and me tell the Warchief.',
  'One more poke and the peons unionize.',
];

const STRIKE = 'That\'s it. Me on break. Forever. (Or five seconds.)';

export interface Mascot {
  element: HTMLElement;
  say(text: string, translation?: string, mood?: Mood): void;
  mood(mood: Mood): void;
}

export function createMascot(options: { size?: 'big' | 'small'; greeting?: [string, string?] } = {}): Mascot {
  const root = document.createElement('div');
  root.className = `mascot mascot-${options.size ?? 'big'}`;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'mascot-peon';
  button.setAttribute('aria-label', 'Gruk the peon. Poke him, if you dare.');
  button.innerHTML = SVG;
  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.setAttribute('role', 'status');
  bubble.setAttribute('aria-live', 'polite');
  const line = document.createElement('p');
  line.className = 'bubble-line';
  const gloss = document.createElement('p');
  gloss.className = 'bubble-gloss';
  bubble.append(line, gloss);
  root.append(button, bubble);

  let restore: number | undefined;
  const setMood = (mood: Mood): void => {
    root.dataset.mood = mood;
    // Restart the bounce/shake animation.
    button.classList.remove('animate');
    void button.offsetWidth;
    button.classList.add('animate');
  };
  const say = (text: string, translation?: string, mood?: Mood): void => {
    line.textContent = text;
    gloss.textContent = translation ?? '';
    gloss.hidden = translation === undefined;
    if (mood !== undefined) setMood(mood);
  };

  let pokes = 0;
  let lastPoke = 0;
  let striking = false;
  button.addEventListener('click', () => {
    if (striking) return;
    const now = Date.now();
    pokes = now - lastPoke < 2500 ? pokes + 1 : 1;
    lastPoke = now;
    window.clearTimeout(restore);
    if (pokes >= 10) {
      striking = true;
      say(STRIKE, undefined, 'strike');
      restore = window.setTimeout(() => {
        striking = false;
        pokes = 0;
        say('Zug zug... fine. Back to work.', 'Okay, will do.', 'idle');
      }, 5000);
    } else if (pokes >= 5) {
      say(ANNOYED[(pokes - 5) % ANNOYED.length] ?? '', undefined, 'annoyed');
    } else if (pokes >= 3) {
      say('Hm? What you want?', undefined, 'grumpy');
    } else {
      say('Zug zug.', 'Okay, will do.', 'happy');
    }
  });

  const [text, translation] = options.greeting ?? ['Zug zug!', 'Okay, will do!'];
  say(text, translation, 'idle');
  return { element: root, say, mood: setMood };
}
