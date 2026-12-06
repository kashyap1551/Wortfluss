import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { build, readChapters, render } from '../../scripts/index-content';
import { defaultChapter } from '../../src/content/path';

const file = (name: string) => readFileSync(new URL(`../../content/${name}`, import.meta.url), 'utf8');

describe('the index of the bank', () => {
  it('is up to date: run npm run content:index after a change in a chapter', () => {
    const { index, forms } = render(build(readChapters()));
    expect(file('a1-index.json')).toBe(index);
    expect(file('a1-forms.json')).toBe(forms);
  });

  it('holds every word once, in its own chapter and in the order of its file', () => {
    const index = JSON.parse(file('a1-index.json')) as Record<string, string[]>;
    const chapters = readChapters();
    expect(Object.keys(index)).toEqual(chapters.map((c) => String(c.chapter)));
    for (const c of chapters) expect(index[String(c.chapter)]).toEqual(c.words.map((w) => w.id));
    const all = Object.values(index).flat();
    expect(new Set(all).size).toBe(all.length);
  });

  it('lists the words of the bank in lower case, those of a sentence too', () => {
    const forms = new Set(JSON.parse(file('a1-forms.json')) as string[]);
    for (const word of ['butter', 'tisch', 'wiedersehen', 'ist']) expect(forms.has(word), word).toBe(true);
    expect([...forms].every((form) => form === form.toLocaleLowerCase('de-DE') && !/\s/.test(form))).toBe(true);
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
