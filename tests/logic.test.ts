// Unit tests for scoring, spaced repetition, lessons and share links. Run with `pnpm test` (node --test).

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ALL_ENTRIES, UNITS } from '../src/data/vocab.ts';
import { buildLesson, isTypedCorrect, lessonPlan, normalize, sameGroup, tilesCorrect } from '../src/logic/lesson.ts';
import {
  answerXp,
  gainHeart,
  HEART_REFILL_MS,
  lessonXp,
  loseHeart,
  MAX_HEARTS,
  practiceStreak,
  rankFor,
  refillHearts,
  visibleStreak,
} from '../src/logic/scoring.ts';
import { decodeResult, encodeResult } from '../src/logic/share.ts';
import { dueIds, INTERVALS, MAX_BOX, nextDue, reviewCard, weakestIds } from '../src/logic/srs.ts';
import { mergeState } from '../src/logic/storage.ts';

// Deterministic random numbers for repeatable lessons.
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const NOW = Date.UTC(2026, 11, 8, 12);

describe('scoring', () => {
  it('gives a combo bonus on every fifth right answer in a row', () => {
    assert.equal(answerXp(1), 2);
    assert.equal(answerXp(4), 2);
    assert.equal(answerXp(5), 5);
    assert.equal(answerXp(10), 5);
  });

  it('rewards a perfect lesson', () => {
    assert.equal(lessonXp(0), 15);
    assert.equal(lessonXp(2), 10);
  });

  it('climbs from Peon to Warchief', () => {
    assert.equal(rankFor(0).rank.name, 'Peon');
    assert.equal(rankFor(119).rank.name, 'Peon');
    assert.equal(rankFor(120).rank.name, 'Grunt');
    assert.equal(rankFor(350).rank.name, 'Blademaster');
    const top = rankFor(5000);
    assert.equal(top.rank.name, 'Warchief');
    assert.equal(top.next, null);
    assert.equal(top.progress, 1);
    assert.equal(rankFor(60).progress, 0.5);
  });

  it('loses and refills hearts over time', () => {
    let hearts = { hearts: MAX_HEARTS, since: NOW };
    hearts = loseHeart(hearts, NOW);
    hearts = loseHeart(hearts, NOW);
    assert.equal(hearts.hearts, MAX_HEARTS - 2);
    assert.equal(refillHearts(hearts, NOW + HEART_REFILL_MS - 1).hearts, MAX_HEARTS - 2);
    assert.equal(refillHearts(hearts, NOW + HEART_REFILL_MS).hearts, MAX_HEARTS - 1);
    assert.equal(refillHearts(hearts, NOW + 10 * HEART_REFILL_MS).hearts, MAX_HEARTS);
    assert.equal(loseHeart({ hearts: 0, since: NOW }, NOW).hearts, 0);
    assert.equal(gainHeart({ hearts: MAX_HEARTS, since: NOW }, NOW).hearts, MAX_HEARTS);
  });

  it('keeps, extends and breaks the daily streak', () => {
    let streak = practiceStreak({ count: 0, lastDay: null }, '2026-12-08');
    assert.deepEqual(streak, { count: 1, lastDay: '2026-12-08' });
    assert.equal(practiceStreak(streak, '2026-12-08').count, 1);
    streak = practiceStreak(streak, '2026-12-09');
    assert.equal(streak.count, 2);
    // Across a month boundary.
    assert.equal(practiceStreak({ count: 4, lastDay: '2026-11-30' }, '2026-12-01').count, 5);
    assert.equal(practiceStreak(streak, '2026-12-11').count, 1);
    assert.equal(visibleStreak(streak, '2026-12-10'), 2);
    assert.equal(visibleStreak(streak, '2026-12-11'), 0);
  });
});

describe('spaced repetition', () => {
  it('moves a word up a box on a right answer and resets it on a wrong one', () => {
    const first = reviewCard(undefined, true, NOW);
    assert.equal(first.box, 1);
    assert.equal(first.due, NOW + (INTERVALS[1] ?? 0));
    const second = reviewCard(first, true, NOW);
    assert.equal(second.box, 2);
    const missed = reviewCard(second, false, NOW);
    assert.equal(missed.box, 0);
    assert.equal(missed.wrong, 1);
    assert.equal(missed.right, 2);
    assert.ok(missed.due > NOW && missed.due < second.due);
  });

  it('never goes past the last box', () => {
    let card = reviewCard(undefined, true, NOW);
    for (let i = 0; i < 20; i++) card = reviewCard(card, true, NOW);
    assert.equal(card.box, MAX_BOX);
  });

  it('lists due words, most overdue first, and finds the next due time', () => {
    const deck = {
      a: { box: 2, due: NOW - 1000, right: 2, wrong: 0 },
      b: { box: 0, due: NOW - 5000, right: 0, wrong: 3 },
      c: { box: 4, due: NOW + 60_000, right: 4, wrong: 0 },
    };
    assert.deepEqual(dueIds(deck, NOW), ['b', 'a']);
    assert.deepEqual(weakestIds(deck), ['b', 'a', 'c']);
    assert.equal(nextDue(deck), NOW - 5000);
    assert.equal(nextDue({}), null);
  });
});

describe('lessons', () => {
  it('teaches "Zug zug" first', () => {
    const plan = lessonPlan(UNITS, 0, 0, seeded(1));
    const lesson = buildLesson(plan, ALL_ENTRIES, seeded(1));
    assert.equal(lesson[0]?.kind, 'intro');
    assert.equal(lesson[0]?.kind === 'intro' ? lesson[0].entry.orcish : '', 'Zug zug');
  });

  it('builds lessons with 8 graded exercises whose answers are among the options', () => {
    for (let u = 0; u < UNITS.length; u++) {
      for (let l = 0; l < 3; l++) {
        const rng = seeded(u * 10 + l);
        const lesson = buildLesson(lessonPlan(UNITS, u, l, rng), ALL_ENTRIES, rng);
        assert.equal(lesson.filter((e) => e.kind !== 'intro').length, 8, `unit ${u} lesson ${l}`);
        for (const ex of lesson) {
          if (ex.kind === 'pickMeaning') assert.equal(ex.options[ex.answer], ex.entry.short);
          if (ex.kind === 'pickOrcish' || ex.kind === 'listen') assert.equal(ex.options[ex.answer], ex.entry.orcish);
          if (ex.kind === 'tiles') for (const t of ex.answer) assert.ok(ex.tiles.includes(t));
          if (ex.kind === 'match') {
            assert.ok(ex.entries.length >= 3);
            for (const a of ex.entries) for (const b of ex.entries) assert.ok(!sameGroup(a, b), 'ambiguous pair');
          }
          if (ex.kind === 'pickOrcish' || ex.kind === 'pickMeaning') {
            const others = ALL_ENTRIES.filter((e) => ex.options.includes(e.orcish) || ex.options.includes(e.short));
            for (const other of others) assert.ok(!sameGroup(ex.entry, other), `${ex.entry.id} vs ${other.id}`);
          }
        }
      }
    }
  });

  it('accepts typed answers without fussing over apostrophes, hyphens or case', () => {
    const zug = ALL_ENTRIES.find((e) => e.id === 'zug-zug');
    const lok = ALL_ENTRIES.find((e) => e.id === 'lok-tar-ogar');
    assert.ok(zug && lok);
    assert.ok(isTypedCorrect('zug-zug', zug));
    assert.ok(isTypedCorrect('ZUGZUG', zug));
    assert.ok(isTypedCorrect('loktar ogar', lok));
    assert.ok(isTypedCorrect('Lok-tar ogar!', lok));
    assert.ok(!isTypedCorrect('zug', zug));
    assert.ok(!isTypedCorrect('', zug));
    assert.equal(normalize("Dra'gora!"), 'dragora');
    assert.ok(tilesCorrect(["Lok'tar", 'ogar!'], ["Lok'tar", 'ogar!']));
    assert.ok(!tilesCorrect(['ogar!', "Lok'tar"], ["Lok'tar", 'ogar!']));
  });
});

describe('share links and saved state', () => {
  it('round-trips a Trial of the Horde result', () => {
    const result = { score: 17, answered: 20, name: 'Thrall jr. ⚔', date: '2026-12-08' };
    const code = encodeResult(result);
    assert.match(code, /^[A-Za-z0-9_-]+$/);
    assert.deepEqual(decodeResult(code), result);
  });

  it('rejects edited or broken links', () => {
    const code = encodeResult({ score: 3, answered: 9, name: 'Peon', date: '2026-12-08' });
    const forged = Buffer.from(Buffer.from(code, 'base64url').toString().replace('[1,3,', '[1,4,')).toString(
      'base64url',
    );
    assert.equal(decodeResult(forged), null);
    assert.equal(decodeResult('not-a-result'), null);
    assert.equal(decodeResult(''), null);
  });

  it('repairs stored state instead of crashing', () => {
    assert.equal(mergeState(null, NOW).hearts, MAX_HEARTS);
    const merged = mergeState({ v: 1, xp: 'lots', hearts: 99, deck: { x: { box: 2 } }, progress: { greetings: 2 } }, NOW);
    assert.equal(merged.xp, 0);
    assert.equal(merged.hearts, MAX_HEARTS);
    assert.equal(merged.deck.x?.box, 2);
    assert.equal(merged.deck.x?.due, NOW);
    assert.equal(merged.progress.greetings, 2);
  });
});

describe('vocabulary', () => {
  it('has unique ids, a source for every word, and a note on every uncertain or fan word', () => {
    const ids = new Set(ALL_ENTRIES.map((e) => e.id));
    assert.equal(ids.size, ALL_ENTRIES.length);
    assert.equal(ALL_ENTRIES[0]?.id, 'zug-zug');
    for (const entry of ALL_ENTRIES) {
      assert.ok(entry.source.length > 0, entry.id);
      if (entry.status !== 'official') assert.ok(entry.note, `${entry.id} needs a note`);
    }
  });
});
