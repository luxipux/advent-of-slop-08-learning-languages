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
  shout?" played from a recorded orc voice (see [Sources](#sources); if a recording cannot load, the browser's Web
  Speech API reads the respelling, and "Can't listen now" shows the shout in writing).
- **Pronunciation:** every word has an English-style respelling with the stressed syllable in capitals
  (`loke-TAR OH-gar`), IPA, and a label saying how sure it is: _heard in-game_ (the word is voiced in Warcraft II,
  III or by World of Warcraft NPCs), _Warcraft Wiki_ (from a wiki pronunciation key) or _guessed_ (no voice line or
  key to check). The 🔊 buttons, the intro cards, the listening exercise and the ⚙ settings test all play the
  word's recording (`public/audio/<id>.mp3`); the listening exercise also has a "Slower" button (0.7× speed, pitch
  kept). Only if a recording cannot load does the browser's Web Speech API read the respelling, slowly (0.85) and
  low (pitch 0.6), and only ever with an English voice (en-GB first, then en-US), so a Polish or German phone never
  reads Orcish in its own language. Zug zug is taught as "ZOG zog", as the Warcraft III grunt says it.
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
or audio are used: the mascot is hand-written SVG, the orc voice was synthesized for this course (no Blizzard audio
is included), and the peon's annoyed lines are original.

## Sources

- [Orcish (language), Warcraft Wiki](https://warcraft.wiki.gg/wiki/Orcish_(language)): vocabulary, meanings, the
  references behind them, and which readings are unconfirmed, RPG-only or fan-made.
- [Orcish (language), Wowpedia](https://wowpedia.fandom.com/wiki/Orcish_(language)): cross-check of meanings and of
  the non-canon RPG glosses ("Well met", "I obey", "As you command").
- [NPC quotes, Warcraft Wiki](https://warcraft.wiki.gg/wiki/NPC_quotes): orc NPCs in World of Warcraft say
  "Zug-zug", "Lok-tar" and "Mok-rah" as greetings and "Dabu" as goodbye, which is why those are marked heard in-game.
- [Nagrand](https://warcraft.wiki.gg/wiki/Nagrand), [Oshu'gun](https://warcraft.wiki.gg/wiki/Oshu%27gun) and
  [Mag'har orc](https://warcraft.wiki.gg/wiki/Mag%27har_orc) on Warcraft Wiki: the pronunciation keys (and the
  "like Magyar" note) behind the words marked Warcraft Wiki. The other respellings are our own readings and say so.
- [Quotes of Warcraft III/Orc Horde, Warcraft Wiki](https://warcraft.wiki.gg/wiki/Quotes_of_Warcraft_III/Orc_Horde)
  and [Quotes of Warcraft II, Warcraft Wiki](https://warcraft.wiki.gg/wiki/Quotes_of_Warcraft_II): which units say
  "Zug zug", "Dabu", "Swobu" and "Lok'tar", and the theme of the peon's annoyed lines (paraphrased, not copied).

- **Orc voice recordings** (`public/audio/`): synthesized with [Piper](https://github.com/OHF-Voice/piper1-gpl)
  TTS, voice [en_US-joe-medium](https://huggingface.co/rhasspy/piper-voices/tree/main/en/en_US/joe/medium) (voice
  dataset: CC0), then processed with ffmpeg, rubberband and Praat (via the
  [parselmouth](https://github.com/YannickJadoul/Parselmouth) Python library). The timing, pitch movement and timbre
  of eight words (Zug zug, Throm-ka, Mok-rah, Lok'tar, Lok'tar ogar, Mok'thorin ka, Dabu, Swobu) were modelled on
  Warcraft III grunt lines and World of Warcraft orc NPC lines, which were used only as a local reference for
  analysis; the other words follow the style learned from them. No Blizzard audio is included in this repository.

The wikis in turn cite Blizzard material such as the Horde Player's Guide, the Warcraft II manual, the novels
(Lord of the Clans, Rise of the Horde, Cycle of Hatred…), quests and developer tweets; each entry's source is shown
in the app.

## Code

- `src/data/vocab.ts`: the vocabulary.
- `src/logic/`: scoring, hearts and streak, spaced repetition, lesson building and answer checks, share links,
  saved state. Pure functions.
- `src/logic/voice.ts`: English-only voice choice and respelling-to-speech text (fallback).
- `src/logic/audio.ts`: recording list and relative `./audio/<id>.mp3` paths. `src/ui/player.ts`: plays the
  recordings, falls back to Web Speech.
- `src/ui/`: exercises, the mascot, speech. `src/main.ts`: views and routing. `src/style.css`.
- `tests/logic.test.ts`: unit tests for scoring, spaced repetition, lessons, share links, stored state, voice choice,
  that every word has a respelling with a stressed syllable and IPA with a stress mark, and that every word has its
  recording in `public/audio/`.
- `public/audio/`: the 31 recorded words (MP3, about 660 KB in total).

```sh
pnpm install
pnpm dev
pnpm test     # node --test
pnpm build
```

## How it was made

The recorded orc voice was made afterwards with Grok Bot: it found and analysed original Warcraft III / WoW orc
lines locally, generated the 31 words with Piper (voice en_US-joe-medium), matched timing, pitch contour and timbre
to the references with Praat PSOLA, and removed the distortion from an earlier render. That work is not part of the
token counts below.

Built in one session by **Claude Opus 5.5** (`claude-opus-5-5`) working as an agent in the Claude app (a cloud
workspace with Claude Code tools: shell, file editing, web search and fetch, GitHub). It researched the vocabulary on
the wikis above, wrote the code, played every lesson in headless Chrome with a script that answers from the
vocabulary file to check the flow, took the preview screenshot, and pushed.

Tokens used, as measured for the session (the totals were read just before the last push, so they are a hair
short):

| | First build (52 requests) | Pronunciation update (41 requests) | Total (93 requests) |
| --- | ---: | ---: | ---: |
| Input (uncached) | 106 | 86 | 192 |
| Cache writes | 184,685 | 231,291 | 415,976 |
| Cache reads | 11,959,615 | 12,745,757 | 24,705,372 |
| Output | 103,283 | 47,599 | 150,882 |

Roughly half of the weighted usage was re-reading the instructions and context each turn, about a fifth writing
files, and the rest shell commands, screenshots and web research.
