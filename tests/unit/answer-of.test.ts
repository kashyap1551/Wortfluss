/** The word a gap asks for, as the card shows it. */
import { describe, expect, it } from 'vitest';
import { answerOf } from '../../src/content/text.ts';

describe('the answer of a gap', () => {
  it('is the token without the punctuation around it', () => {
    expect(answerOf({ text: 'Hause.', lemma: 'Haus', gloss: 'home' })).toBe('Hause');
    expect(answerOf({ text: 'Hallo,', lemma: 'hallo', gloss: 'hello' })).toBe('Hallo');
  });

  it('keeps the last point of an abbreviation, which is part of how the course writes it', () => {
    expect(answerOf({ text: 'k.o.', lemma: 'k.o.', gloss: 'worn out' })).toBe('k.o.');
  });
});
