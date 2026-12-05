import { describe, expect, it } from 'vitest';
import { checkAnswer } from '../../src/engine/answer';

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

  it('treats composed and decomposed umlauts alike', () => {
    expect(checkAnswer('Tür', 'Tür')).toEqual({ correct: true, exact: true });
  });
});
