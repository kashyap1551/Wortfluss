/** The two small pieces of logic behind the look (round W-11): the article chip, and the word under the highlighter. */
import { describe, expect, it } from 'vitest';
import { chipsOf, pluralChip } from '../../src/content/article.ts';
import { around } from '../../src/content/text.ts';

describe('the article chip', () => {
  it('has the colour of its article', () => {
    expect(chipsOf({ article: 'der' })).toEqual([{ article: 'der', colour: 'der' }]);
    expect(chipsOf({ article: 'die' })).toEqual([{ article: 'die', colour: 'die' }]);
    expect(chipsOf({ article: 'das' })).toEqual([{ article: 'das', colour: 'das' }]);
  });

  it('is split for a noun with two articles', () => {
    expect(chipsOf({ article: 'der/das' })).toEqual([{ article: 'der', colour: 'der' }, { article: 'das', colour: 'das' }]);
    expect(chipsOf({ article: 'die/das' })).toEqual([{ article: 'die', colour: 'die' }, { article: 'das', colour: 'das' }]);
  });

  it('is grey for a plural, and not there without an article', () => {
    expect(chipsOf({ article: 'die', pluralOnly: true })).toEqual([pluralChip]);
    expect(pluralChip).toEqual({ article: 'die', colour: 'plural' });
    expect(chipsOf({ article: null })).toEqual([]);
  });
});

describe('the word under the highlighter', () => {
  const split = (text: string, lemma = text) => around({ text, lemma, gloss: 'x' });

  it('is the token without its punctuation', () => {
    expect(split('Wolke.', 'Wolke')).toEqual(['', 'Wolke', '.']);
    expect(split('Hallo,', 'hallo')).toEqual(['', 'Hallo', ',']);
    expect(split('müde', 'müde')).toEqual(['', 'müde', '']);
    expect(split('zu Hause?', 'zu Hause')).toEqual(['', 'zu Hause', '?']);
  });

  it('keeps the last point of an abbreviation', () => {
    expect(split('k.o.', 'k.o.')).toEqual(['', 'k.o.', '']);
  });
});
