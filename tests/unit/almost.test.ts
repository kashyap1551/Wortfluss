import { describe, expect, it } from 'vitest';
import { nearMiss } from '../../src/engine/almost';

/** The word with its marked letters in capitals, to read a result at a glance. */
const shown = (expected: string, typed: string, options: { known?: string[]; commas?: boolean } = {}) => {
  const near = nearMiss(expected, typed, { known: new Set(options.known), ignoreCommas: options.commas });
  if (!near) return null;
  return [...near.word].map((letter, i) => (near.mark.includes(i) ? letter.toUpperCase() : letter.toLowerCase())).join('');
};

describe('almost: one letter away', () => {
  it('Buter becomes Butter: a letter missing, the missing one marked', () => {
    expect(nearMiss('Butter', 'Buter')).toMatchObject({ word: 'Butter', kind: 'missing', mark: [3], typedAt: [] });
  });

  it('Buttter has a letter too many, which is marked in what was written', () => {
    const near = nearMiss('Butter', 'Buttter')!;
    expect(near).toMatchObject({ word: 'Butter', kind: 'extra', mark: [] });
    expect(near.typedAt).toHaveLength(1);
    expect('Buttter'[near.typedAt[0]!]).toBe('t');
  });

  it('Btuter has two letters swapped, both marked', () => {
    expect(nearMiss('Butter', 'Btuter')).toMatchObject({ kind: 'swapped', mark: [1, 2], typedAt: [1, 2] });
    expect(nearMiss('Butter', 'Buttre')).toMatchObject({ kind: 'swapped', mark: [4, 5] });
  });

  it('a letter wrong is marked in both', () => {
    expect(nearMiss('Butter', 'Butler')).toMatchObject({ kind: 'wrong', mark: [3], typedAt: [3] });
    expect(shown('Haus', 'Hous')).toBe('hAus');
    expect(shown('Haus', 'Hau')).toBe('hauS');
  });

  it('ignores case', () => {
    expect(shown('Butter', 'BUTER')).toBe('butTer');
  });

  it('gives a word of 3 letters no almost, and one of 4 does get it', () => {
    expect(nearMiss('Tee', 'Te')).toBeNull();
    expect(nearMiss('Tag', 'Tak')).toBeNull();
    expect(nearMiss('Auto', 'Aut')).not.toBeNull();
    expect(nearMiss('Hund', 'Hnd')).not.toBeNull();
  });

  it('is not almost for two letters wrong, or for a word that is right', () => {
    expect(nearMiss('Butter', 'Butr')).toBeNull();
    expect(nearMiss('Butter', 'Bxtter x')).toBeNull();
    expect(nearMiss('Butter', 'Butter')).toBeNull();
    expect(nearMiss('Butter', '')).toBeNull();
  });

  it('is not almost where the one difference is a space or a mark', () => {
    expect(nearMiss('auf Wiedersehen', 'aufWiedersehen')).toBeNull();
    expect(nearMiss('Butter Brot', 'Butter  Brot')).toBeNull();
    expect(nearMiss('Hallo', 'Hall.o')).toBeNull();
  });

  it('is not almost where the typo makes another word of the bank, which stays Not quite', () => {
    expect(nearMiss('Butter', 'Butler', { known: new Set(['butler']) })).toBeNull();
    expect(nearMiss('Butter', 'Buter', { known: new Set(['butler']) })).not.toBeNull();
    expect(nearMiss('Hund', 'Mund', { known: new Set(['mund']) })).toBeNull();
  });

  it('leaves the lenient rules to run first: it is only asked about answers that are wrong', () => {
    expect(nearMiss('Käse', 'Kaese')).toBeNull(); // not one letter away: it is right, and never gets here
  });

  it('looks at one word of a sentence, which must be of 4 letters, with commas and the end mark left alone', () => {
    expect(shown('Ich trinke gern Butter.', 'ich trinke gern buter', {})).toBe('butTer');
    expect(shown('Ja, ich trinke Butter!', 'Ja ich trinke Butter', { commas: true })).toBeNull();
    expect(shown('Ja, ich trinke Butter!', 'Ja ich trinke Buter', { commas: true })).toBe('butTer');
    expect(shown('Ich esse Brot.', 'Ich ese Brot.')).toBe('esSe');
    // One letter off in a word of 3 letters: no almost.
    expect(nearMiss('Ich bin ein Kind.', 'Ich bin eine Kind.')).toBeNull();
    expect(shown('Das ist sehr gut.', 'Das ist ser gut.')).toBe('seHr');
    expect(nearMiss('Das ist gut.', 'Das ist gurt.')).toBeNull();
    expect(nearMiss('Das ist gut.', 'Dsa ist gut.')).toBeNull();
    // Two words with a mistake each: not almost.
    expect(nearMiss('Ich trinke Butter.', 'Ich trnke Buter.')).toBeNull();
  });

  it('keeps the shown word as it is written in the course, with its capital', () => {
    expect(nearMiss('Ich trinke Butter.', 'ich trinke buter')!.word).toBe('Butter');
    expect(nearMiss('Ich esse Brot.', 'ich esse brto')!.word).toBe('Brot');
  });

  it('marks the letter of a word with an umlaut, and says nothing of ae for ä', () => {
    expect(nearMiss('Käse', 'Kase')).toMatchObject({ kind: 'wrong', mark: [1] });
    expect(nearMiss('Fuß', 'Fus')).toBeNull(); // 3 letters
    expect(nearMiss('Straße', 'Strase')).not.toBeNull();
  });

  it('takes a gap with a phrase in it, and says where the letter is in the whole', () => {
    const near = nearMiss('auf Wiedersehen', 'auf Wiedersehn')!;
    expect(near.word).toBe('Wiedersehen');
    expect(near.mark).toEqual([9]);
    expect(near.at).toEqual([13]);
    expect(shown('auf Wiedersehen', 'auf Wiedersehn')).toBe('wiedersehEn');
  });

  it('says where a letter is in what was written, before spaces it did not collapse', () => {
    expect(nearMiss('Butter', 'butler')!.typedAt).toEqual([3]);
    expect(nearMiss('Ich esse Brot.', 'Ich ese Brot.')!.at).toEqual([6]);
  });
});
