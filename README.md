# Grunt Academy: learn Orcish, zug zug

**Live:** https://luxipux.github.io/advent-of-slop-08-learning-languages/

My [Advent of AI Slop](https://advent-of-slop.quesma.com) entry for day 8, "Learning languages": a Duolingo-style course
in real World of Warcraft Orcish, taught by Gruk, a grumpy peon drill-sergeant.

- **31 documented words and phrases** in six units: Greetings & Horde phrases, Battle cries, Trade & peons,
  Insults & taunts, Honor & clans, Heroes & homelands. Every entry has its meaning, who says it or where, its
  source, and a status: _official_, _uncertain meaning_ (documented word, unconfirmed or RPG-only translation) or
  _fan reading_. No words or translations are invented.
- **Lessons** with intro cards and mixed exercises: pick the meaning, pick the Orcish, match pairs, type the phrase
  (apostrophes, hyphens and case are forgiven), build the sentence from tiles, and "which phrase did the grunt
  shout?" with the Web Speech API (falls back to written text when speech is missing or you can't listen).
- **XP, combos, hearts, daily streak, unit progress** and a **spaced-repetition review deck** (Leitner boxes:
  10 min, 1 day, 3 days, a week…), all saved in `localStorage`.
- **Peon rank:** Peon → Grunt → Blademaster → Warchief.
- **Trial of the Horde:** 60 seconds over all units, wrong answers cost 3 seconds, and the result becomes a link
  (`#/r/…`, the score lives in the URL) that challenges a friend.
- **Zug zug** is the first word taught, the main button and Gruk's reply to a run of right answers. Poke Gruk five
  times and he gets annoyed; keep poking and he goes on strike.
- Mobile-first (checked at 375 px), keyboard friendly: 1–4 pick answers or tiles, Enter checks and continues,
  Backspace removes a tile, Escape quits a lesson.

Unofficial fan project. World of Warcraft, Warcraft and Orcish lore © Blizzard Entertainment. No official art, logos
or audio are used: the mascot is hand-written SVG, the voice is the browser's own speech synthesis, and the peon's
annoyed lines are original.

## Sources

- [Orcish (language), Warcraft Wiki](https://warcraft.wiki.gg/wiki/Orcish_(language)): vocabulary, meanings, the
  references behind them, and which readings are unconfirmed, RPG-only or fan-made.
- [Orcish (language), Wowpedia](https://wowpedia.fandom.com/wiki/Orcish_(language)): cross-check of meanings and of
  the non-canon RPG glosses ("Well met", "I obey", "As you command").
- [Quotes of Warcraft III/Orc Horde, Warcraft Wiki](https://warcraft.wiki.gg/wiki/Quotes_of_Warcraft_III/Orc_Horde)
  and [Quotes of Warcraft II, Warcraft Wiki](https://warcraft.wiki.gg/wiki/Quotes_of_Warcraft_II): which units say
  "Zug zug", "Dabu", "Swobu" and "Lok'tar", and the theme of the peon's annoyed lines (paraphrased, not copied).

The wikis in turn cite Blizzard material such as the Horde Player's Guide, the Warcraft II manual, the novels
(Lord of the Clans, Rise of the Horde, Cycle of Hatred…), quests and developer tweets; each entry's source is shown
in the app.

## Code

- `src/data/vocab.ts`: the vocabulary.
- `src/logic/`: scoring, hearts and streak, spaced repetition, lesson building and answer checks, share links,
  saved state. Pure functions.
- `src/ui/`: exercises, the mascot, speech. `src/main.ts`: views and routing. `src/style.css`.
- `tests/logic.test.ts`: unit tests for scoring, spaced repetition, lessons, share links and stored state.

```sh
pnpm install
pnpm dev
pnpm test     # node --test
pnpm build
```

## How it was made

Built in one session by **Claude Opus 5.5** (`claude-opus-5-5`) working as an agent in the Claude app (a cloud
workspace with Claude Code tools: shell, file editing, web search and fetch, GitHub). It researched the vocabulary on
the wikis above, wrote the code, played every lesson in headless Chrome with a script that answers from the
vocabulary file to check the flow, took the preview screenshot, and pushed.

Tokens used, as measured for the session when this README was written (52 requests):

| | tokens |
| --- | ---: |
| Input (uncached) | 106 |
| Cache writes | 184,685 |
| Cache reads | 11,959,615 |
| Output | 103,283 |

Roughly half of the weighted usage was re-reading the instructions and context each turn, a quarter writing files,
and the rest shell commands, screenshots and web research.
