/** A typing run with a clock the test turns: lines come by themselves, and single words in the last 15% of the time. */
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { headword } from '../../src/content/text';
import type { ChapterFile, Sentence, Word } from '../../src/content/types';
import { rng } from '../../src/engine/random';
import { TypingRun } from '../../src/typing/run';

const chapters = new URL('../../content/a1/', import.meta.url);
const words: Word[] = readdirSync(chapters)
  .sort()
  .flatMap((name) => (JSON.parse(readFileSync(new URL(name, chapters), 'utf8')) as ChapterFile).words);
const sentences: Sentence[] = words.flatMap((word) => word.sentences);

function start(minutes: number, seed = 5) {
  const clock = { at: 1_000_000 };
  const run = new TypingRun({ sentences, words }, rng(seed), minutes, () => clock.at);
  return { run, clock, pass: (ms: number) => (clock.at += ms) };
}

/** What a learner types for the line on screen: no punctuation. */
const plain = (de: string) => de.replace(/[.,!?:;…]/g, '');
const finish = (run: TypingRun) => run.type(plain(run.current.de));

describe('a typing run', () => {
  it('starts the clock with the first key', () => {
    const { run, pass } = start(1);
    pass(5000);
    expect(run.type('')).toBe('');
    expect(run).toMatchObject({ started: false, left: 60_000, over: false });
    run.type('x');
    pass(2000);
    expect(run).toMatchObject({ started: true, left: 58_000 });
    pass(58_000);
    expect(run).toMatchObject({ left: 0, over: true });
  });

  it('keeps what is typed until the line is finished, then brings the next one by itself', () => {
    const { run } = start(1);
    const first = run.current;
    const part = plain(first.de).slice(0, -1);
    expect(run.type(part)).toBe(part);
    expect(run.current).toBe(first);
    const coming = run.upcoming!;
    expect(finish(run)).toBe('');
    expect(run.current).toEqual(coming);
    expect(run.typedSentences.map((s) => s.de)).toEqual([first.de]);
  });

  it('ignores a space or a mark typed first on a line that came by itself', () => {
    const { run } = start(1);
    finish(run);
    for (const key of [' ', '.', '!', '?', ',', '-', '"', '. ']) expect(run.type(key), JSON.stringify(key)).toBe('');
    expect(run.type(' .x')).toBe('x');
  });

  it('does not ignore a first key of the very first line', () => {
    const { run } = start(1);
    expect(run.type(' ')).toBe(' ');
  });

  it('carries what was typed past the end into the next line, without its leading mark and space', () => {
    const { run } = start(1);
    const first = plain(run.current.de);
    const second = run.upcoming!.de;
    expect(run.type(`${first}. ${second.slice(0, 2)}`)).toBe(second.slice(0, 2));
    expect(run.current.de).toBe(second);
  });

  it.each([
    [1, 51_000],
    [2, 102_000],
  ])('of %i minute(s) turns to single words after %i ms, once the sentence on screen is finished', (minutes, at) => {
    const { run, pass } = start(minutes);
    finish(run);
    pass(at - 1);
    expect(run.upcoming).not.toBeNull();
    finish(run);
    expect(run.inWords).toBe(false);
    const sentence = run.current;
    run.type(sentence.de.slice(0, 1));
    pass(1);
    // The time is up for sentences, but this one is finished first, and no further one is announced.
    expect(run.current).toBe(sentence);
    expect(run.upcoming).toBeNull();
    expect(run.inWords).toBe(false);
    finish(run);
    expect(run.inWords).toBe(true);
    expect(run.upcoming).toBeNull();
    expect(run.typedSentences.at(-1)!.de).toBe(sentence.de);
    expect(run.typedWords).toEqual([]);
  });

  it('shows each word as the summary heads it, with its English, no word twice, and lists only finished ones', () => {
    const { run, pass } = start(1);
    run.type('x');
    pass(55_000);
    run.type(plain(run.current.de));
    const seen: string[] = [];
    for (let i = 0; i < 400; i++) {
      const line = run.current;
      const word = words.find((w) => headword(w) === line.de)!;
      expect(word.en).toBe(line.en);
      seen.push(word.id);
      expect(finish(run)).toBe('');
    }
    expect(new Set(seen).size).toBe(seen.length);
    expect(run.typedWords.map((w) => w.id)).toEqual(seen);
    run.type(run.current.de.slice(0, 1));
    expect(run.typedWords).toHaveLength(seen.length);
    expect(run.typedSentences).toHaveLength(1);
  });

  it('heads a noun with its article, a plural-only noun with die, a verb by its infinitive', () => {
    const named = (lemma: string) => headword(words.find((w) => w.lemma === lemma)!);
    expect(named('Termin')).toBe('der Termin');
    expect(named('USA')).toBe('die USA');
    expect(named('freuen')).toBe('sich freuen');
    expect(named('Café')).toBe('das Café');
    expect(named('k.o.')).toBe('k.o.');
  });

  it('takes the same spellings for a word as for a sentence', () => {
    const only = words.find((w) => w.lemma === 'Café')!;
    const clock = { at: 0 };
    const run = new TypingRun({ sentences: [{ de: 'Ja.', en: 'Yes.', tokens: [], target: 0 }], words: [only] }, rng(1), 1, () => clock.at);
    run.type('j');
    clock.at = 52_000;
    run.type('ja');
    expect(run.current.de).toBe('das Café');
    run.type('DAS CAFE');
    expect(run.typedWords).toEqual([only]);
  });
});
