import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { build, byUse, readChapters, render, uses } from '../../scripts/index-content';
import type { ChapterFile, Word } from '../../src/content/types';
import { defaultChapter } from '../../src/content/path';

const file = (name: string) => readFileSync(new URL(`../../content/${name}`, import.meta.url), 'utf8');

describe('the index of the bank', () => {
  it('is up to date: run npm run content:index after a change in a chapter', () => {
    const { index, forms } = render(build(readChapters()));
    expect(file('a1-index.json')).toBe(index);
    expect(file('a1-forms.json')).toBe(forms);
  });

  it('holds every word once, in its own chapter', () => {
    const index = JSON.parse(file('a1-index.json')) as Record<string, string[]>;
    const chapters = readChapters();
    expect(Object.keys(index)).toEqual(chapters.map((c) => String(c.chapter)));
    for (const c of chapters) expect([...index[String(c.chapter)]!].sort()).toEqual(c.words.map((w) => w.id).sort());
    const all = Object.values(index).flat();
    expect(new Set(all).size).toBe(all.length);
  });

  it('lists the words of the bank in lower case, those of a sentence too', () => {
    const forms = new Set(JSON.parse(file('a1-forms.json')) as string[]);
    for (const word of ['butter', 'tisch', 'wiedersehen', 'ist']) expect(forms.has(word), word).toBe(true);
    expect([...forms].every((form) => form === form.toLocaleLowerCase('de-DE') && !/\s/.test(form))).toBe(true);
  });
});

/** A word with only what the count looks at. */
const word = (id: string, lemma: string, tokens: [string, string][], extra: Partial<Word> = {}): Word =>
  ({
    id, chapter: 1, type: 'adjective-adverb', lemma, en: id, ...extra,
    sentences: [0, 1].map(() => ({ de: '', en: '', target: 0, tokens: tokens.map(([text, lemma]) => ({ text, lemma, gloss: 'x' })) })),
  }) as Word;

describe('how often a word is used', () => {
  it('counts the tokens of every sentence of the bank that are the word or one of its own forms', () => {
    const chapter: ChapterFile = {
      book: 'A1',
      chapter: 1,
      words: [
        word('wie', 'wie', [['Wie,', 'wie'], ['geht', 'gehen'], ['es?', 'es']]),
        word('gehen', 'gehen', [['geht', 'gehen']], { type: 'verb', infinitive: 'gehen', participle: 'gegangen', erForm: 'geht' } as Partial<Word>),
        word('tisch', 'Tisch', [['Tische', 'Tisch']], { type: 'noun', plural: 'Tische' } as Partial<Word>),
      ],
    };
    const counts = uses([chapter]);
    expect(counts.get('wie')).toBe(2); // "Wie," in each of the first word's two sentences
    expect(counts.get('gehen')).toBe(4); // "geht" in the first word's two sentences and in its own two
    expect(counts.get('tisch')).toBe(2); // the plural "Tische" in its own two
  });

  it('counts a known word of the bank as the tokens that name it, found by hand here with a plain search', () => {
    const chapters = readChapters();
    const counts = uses(chapters);
    let wie = 0;
    for (const c of chapters) for (const w of c.words) for (const s of w.sentences) for (const t of s.tokens) if (t.lemma.toLowerCase() === 'wie') wie++;
    expect(wie).toBeGreaterThan(10);
    expect(counts.get('wie')).toBe(wie);
  });

  it('puts the most used first, and keeps the chapter’s order among words used as often', () => {
    const words = ['a', 'b', 'c', 'd', 'e'].map((id) => word(id, id, []));
    const counts = new Map([['a', 1], ['b', 5], ['c', 1], ['d', 5], ['e', 3]]);
    expect(byUse(words, counts)).toEqual(['b', 'd', 'e', 'a', 'c']);
    expect(byUse(words, new Map(words.map((w) => [w.id, 2])))).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  it('orders each chapter of the index by use, equals in the order of the chapter’s file', () => {
    const index = JSON.parse(file('a1-index.json')) as Record<string, string[]>;
    const chapters = readChapters();
    const counts = uses(chapters);
    for (const c of chapters) {
      const ids = index[String(c.chapter)]!;
      const place = new Map(c.words.map((w, n) => [w.id, n]));
      for (let n = 1; n < ids.length; n++) {
        const [before, after] = [ids[n - 1]!, ids[n]!];
        const [x, y] = [counts.get(before)!, counts.get(after)!];
        expect(x >= y, `${before} (${x}) before ${after} (${y})`).toBe(true);
        if (x === y) expect(place.get(before)! < place.get(after)!, `${before} and ${after} are used as often`).toBe(true);
      }
    }
  });

  it('gives Kapitel 1 a first five among its fifteen most used, with Bulgarisch not among them', () => {
    const index = JSON.parse(file('a1-index.json')) as Record<string, string[]>;
    const first = index['1']!;
    const counts = uses(readChapters());
    const top15 = new Set([...first].sort((x, y) => counts.get(y)! - counts.get(x)!).slice(0, 15));
    for (const id of first.slice(0, 5)) expect(top15.has(id), id).toBe(true);
    expect(first.slice(0, 15)).not.toContain('bulgarisch');
    expect(first.indexOf('bulgarisch')).toBeGreaterThan(15);
  });
});

describe('the chapter to learn next', () => {
  const index = { '1': ['a', 'b'], '2': ['c', 'd'], '3': ['e'] };

  it('is the first chapter with a word not yet met', () => {
    expect(defaultChapter(index, new Set())).toBe(1);
    expect(defaultChapter(index, new Set(['a']))).toBe(1);
    expect(defaultChapter(index, new Set(['a', 'b']))).toBe(2);
    expect(defaultChapter(index, new Set(['a', 'b', 'c']))).toBe(2);
  });

  it('moves on when a chapter is done, and does not go back for a word met out of order', () => {
    expect(defaultChapter(index, new Set(['a', 'b', 'c', 'd']))).toBe(3);
    expect(defaultChapter(index, new Set(['b', 'c', 'd']))).toBe(1);
    expect(defaultChapter(index, new Set(['e']))).toBe(1);
  });

  it('is mixed once every chapter is done', () => {
    expect(defaultChapter(index, new Set(['a', 'b', 'c', 'd', 'e']))).toBe('mixed');
    expect(defaultChapter({}, new Set())).toBe('mixed');
  });
});
