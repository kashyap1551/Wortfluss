import { describe, expect, it } from 'vitest';
import { checkAnswer, checkSentence } from '../../src/engine/answer';

describe('answer check', () => {
  it('ignores case, extra spaces and final punctuation', () => {
    expect(checkAnswer('Ich komme aus Berlin.', '  ich  KOMME aus berlin ')).toEqual({ correct: true, exact: true });
    expect(checkAnswer('Wo ist mein Koffer?', 'Wo ist mein Koffer')).toEqual({ correct: true, exact: true });
    expect(checkAnswer('Straße', 'Straße!')).toEqual({ correct: true, exact: true });
  });

  it('accepts ae, oe, ue and ss, and says the spelling was not exact', () => {
    expect(checkAnswer('Straße', 'Strasse')).toEqual({ correct: true, exact: false });
    expect(checkAnswer('Österreich', 'oesterreich')).toEqual({ correct: true, exact: false });
    expect(checkAnswer('Türkei', 'Tuerkei')).toEqual({ correct: true, exact: false });
    expect(checkAnswer('Länder', 'laender')).toEqual({ correct: true, exact: false });
    expect(checkAnswer('grüßt', 'gruesst')).toEqual({ correct: true, exact: false });
  });

  it('does not accept the substitution the other way round, or a dropped umlaut', () => {
    expect(checkAnswer('Wasser', 'Waßer').correct).toBe(false);
    expect(checkAnswer('Israel', 'Isräl').correct).toBe(false);
    expect(checkAnswer('Österreich', 'Osterreich').correct).toBe(false);
    expect(checkAnswer('schön', 'schon').correct).toBe(false);
  });

  it('accepts e for é, and says the spelling was not exact', () => {
    expect(checkAnswer('Café', 'Cafe')).toEqual({ correct: true, exact: false });
    expect(checkAnswer('Das Café ist schön.', 'das cafe ist schoen')).toEqual({ correct: true, exact: false });
    expect(checkAnswer('Café', 'café')).toEqual({ correct: true, exact: true });
    expect(checkAnswer('Café', 'Café')).toEqual({ correct: true, exact: true });
  });

  it('does not accept é for e, another accent, or a missing letter', () => {
    expect(checkAnswer('Tee', 'Teé').correct).toBe(false);
    expect(checkAnswer('Café', 'Cafè').correct).toBe(false);
    expect(checkAnswer('Café', 'Caf').correct).toBe(false);
    expect(checkAnswer('Café', 'Cafee').correct).toBe(false);
  });

  it('is strict about the word itself', () => {
    expect(checkAnswer('komme', 'kommst').correct).toBe(false);
    expect(checkAnswer('komme', '').correct).toBe(false);
    expect(checkAnswer('komme', 'komm').correct).toBe(false);
    expect(checkAnswer('guten Tag', 'gutenTag').correct).toBe(false);
    expect(checkAnswer('E-Mail-Adresse', 'Email Adresse').correct).toBe(false);
  });

  it('ignores commas only when asked to (Write)', () => {
    const de = 'Zuerst essen wir, dann gehen wir.';
    expect(checkAnswer(de, 'Zuerst essen wir dann gehen wir', { ignoreCommas: true }).correct).toBe(true);
    expect(checkAnswer(de, 'Zuerst essen wir , dann gehen wir', { ignoreCommas: true }).correct).toBe(true);
    expect(checkAnswer(de, 'Zuerst essen wir dann gehen wir').correct).toBe(false);
  });

  it('takes k. o., as the dictionary writes it, for the course’s k.o., and says it was not written the course’s way', () => {
    expect(checkAnswer('k.o.', 'k. o.')).toEqual({ correct: true, exact: false });
    expect(checkAnswer('k.o.', 'K. O')).toEqual({ correct: true, exact: false });
    expect(checkAnswer('k.o.', 'k.o')).toEqual({ correct: true, exact: true });
    expect(checkAnswer('Heute bin ich müde und k.o.', 'heute bin ich muede und k. o.')).toEqual({ correct: true, exact: false });
    expect(checkAnswer('Nach der Tour bin ich total k.o.', 'Nach der Tour, bin ich total k.  o.', { ignoreCommas: true })).toEqual({ correct: true, exact: false });
  });

  it('takes no other spelling of k.o.', () => {
    for (const typed of ['ko', 'k o', 'k .o.', 'k. oh', 'k. a.', 'o. k.']) expect(checkAnswer('k.o.', typed).correct, typed).toBe(false);
    expect(checkAnswer('Ich bin k.o. und müde', 'Ich bin k. o. und müde').correct).toBe(true);
    expect(checkAnswer('Ich bin k.o. und müde', 'Ich bin k. o und müde').correct).toBe(false);
    expect(checkAnswer('Ich bin k.o. und müde', 'Ich bin k. ound müde').correct).toBe(false);
  });

  it('treats composed and decomposed umlauts alike', () => {
    expect(checkAnswer('Tür', 'Tür')).toEqual({ correct: true, exact: true });
  });

  it('takes any of the sentences that are just as right, and names the one meant', () => {
    const sentence = { de: 'Der Joghurt ist süß.', also: ['Das Joghurt ist süß.'] };
    expect(checkSentence(sentence, 'Der Joghurt ist süß.')).toEqual({ correct: true, exact: true, as: 'Der Joghurt ist süß.' });
    expect(checkSentence(sentence, 'das joghurt ist süß')).toEqual({ correct: true, exact: true, as: 'Das Joghurt ist süß.' });
    expect(checkSentence(sentence, 'Das Joghurt ist suess.')).toEqual({ correct: true, exact: false, as: 'Das Joghurt ist süß.' });
    expect(checkSentence(sentence, 'Die Joghurt ist süß.')).toEqual({ correct: false, exact: false, as: 'Der Joghurt ist süß.' });
    expect(checkSentence({ de: 'Er ist hier.' }, 'Er ist hier')).toEqual({ correct: true, exact: true, as: 'Er ist hier.' });
  });
});
