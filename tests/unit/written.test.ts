/** The "Written:" line after an answer that counted but was spelled out (round W-10): the sentence's own ending, nothing added. */
import { describe, expect, it } from 'vitest';
import { checkSentence, written } from '../../src/engine/answer.ts';

/** What the line shows on a Write card for this sentence and this answer, which must count and not be exact. */
const line = (de: string, typed: string) => {
  const verdict = checkSentence({ de }, typed, { ignoreCommas: true });
  expect(verdict).toMatchObject({ correct: true, exact: false });
  return written(verdict, [de]);
};

describe('the Written line', () => {
  it('keeps a question mark', () => {
    expect(line('Wo ist das Café?', 'wo ist das cafe')).toBe('Wo ist das Café?');
  });

  it('keeps an exclamation mark', () => {
    expect(line('Was für ein wunderschöner Tag!', 'Was fuer ein wunderschoener Tag.')).toBe('Was für ein wunderschöner Tag!');
  });

  it('shows the full stop of a statement once', () => {
    expect(line('Das Café ist schön.', 'Das Cafe ist schoen.')).toBe('Das Café ist schön.');
  });

  it('shows the last point of k.o. once', () => {
    expect(line('Nach der Tour bin ich total k.o.', 'Nach der Tour bin ich total k. o.')).toBe('Nach der Tour bin ich total k.o.');
  });

  it('shows the word of a gap as it is written, and no full stop after it', () => {
    expect(written({}, ['Café'])).toBe('Café');
    expect(written({}, ['k.o.'])).toBe('k.o.');
    expect(written({}, ['steht', 'auf'])).toBe('steht … auf');
  });

  it('shows the spelling meant where a sentence has two', () => {
    const sentence = { de: 'Der Joghurt ist süß?', also: ['Das Joghurt ist süß?'] };
    expect(written(checkSentence(sentence, 'das joghurt ist suess'), [sentence.de])).toBe('Das Joghurt ist süß?');
  });
});
