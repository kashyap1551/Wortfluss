import { describe, expect, it } from 'vitest';
import { matchTyping } from '../../src/typing/match';

const marks = (target: string, typed: string) =>
  matchTyping(target, typed).states.map((s) => ({ right: '+', wrong: 'x', partial: '~', pending: '.', skipped: '-' })[s]).join('');

describe('typing match', () => {
  it('marks each letter right or wrong in place', () => {
    expect(marks('Haus', '')).toBe('....');
    expect(marks('Haus', 'Hx')).toBe('+x..');
    expect(matchTyping('Haus', 'Hx').caret).toBe(2);
    expect(matchTyping('Haus', 'Haus').done).toBe(true);
    expect(matchTyping('Haus', 'Hxxx').done).toBe(true);
  });

  it('ignores case', () => {
    expect(marks('Ich', 'ich')).toBe('+++');
  });

  it('counts ae, oe, ue and ss as ä, ö, ü and ß', () => {
    expect(marks('für', 'fuer')).toBe('+++');
    expect(marks('Öl', 'oel')).toBe('++');
    expect(marks('Fuß', 'Fuss')).toBe('+++');
    expect(marks('Käse', 'Kaese')).toBe('++++');
  });

  it('counts e as é, at once, and not é as e', () => {
    expect(marks('Café', 'Cafe')).toBe('++++');
    expect(marks('Café', 'Café')).toBe('++++');
    expect(matchTyping('Café.', 'cafe.')).toMatchObject({ done: true, used: 5 });
    expect(marks('Café', 'Cafa')).toBe('+++x');
    expect(marks('Tee', 'Teé')).toBe('++x');
  });

  it('waits for the second letter of a pair before judging', () => {
    expect(marks('für', 'fu')).toBe('+~.');
    expect(matchTyping('für', 'fu').caret).toBe(1);
    expect(marks('für', 'fur')).toBe('+x+');
    expect(marks('Fuß', 'Fus')).toBe('++~');
    expect(matchTyping('Fuß', 'Fus').done).toBe(false);
  });

  it('says how much of the input belongs to the sentence, so that the rest can go to the next', () => {
    expect(matchTyping('Ja.', 'Ja. ')).toMatchObject({ done: true, used: 3 });
    expect(matchTyping('für', 'fuer ')).toMatchObject({ done: true, used: 4 });
  });
});

describe('punctuation is not typed', () => {
  it('skips each mark: the sentence is finished without it, and nothing is wrong', () => {
    for (const mark of '.,!?:;…„“”"‚‘’\'') {
      expect(matchTyping(`ab${mark}c`, 'abc'), mark).toMatchObject({ done: true, used: 3 });
      expect(marks(`ab${mark}c`, 'abc'), mark).toBe('++-+');
    }
  });

  it('shows the marks as not to be typed from the start, and the caret jumps over them', () => {
    expect(marks('Ja, gern.', '')).toBe('..-.....-');
    expect(matchTyping('Ja, gern.', 'Ja').caret).toBe(3);
    expect(matchTyping('„Ja“', '').caret).toBe(1);
  });

  it('counts a mark typed at its place as right', () => {
    expect(marks('Ja, gern.', 'Ja, gern.')).toBe('+++++++++');
    expect(matchTyping('Ja, gern.', 'Ja, gern.')).toMatchObject({ done: true, used: 9 });
    // The straight quotes of a keyboard stand for the printed ones.
    expect(marks('„Ja“', '"Ja"')).toBe('++++');
    expect(marks('geht’s', "geht's")).toBe('++++++');
    expect(marks('Na…', 'Na...')).toBe('+++');
    expect(matchTyping('Na…', 'Na...').used).toBe(5);
  });

  it('does not take another mark for the one that stands there', () => {
    expect(marks('Ja, gern', 'Ja. gern')).toContain('x');
  });

  it('skips an apostrophe', () => {
    expect(matchTyping("Wie geht's?", 'wie gehts')).toMatchObject({ done: true, used: 9 });
  });

  it('skips a dash standing between words, with one of its two spaces', () => {
    expect(marks('Ja – nein', 'Ja nein')).toBe('+++--++++');
    expect(marks('Ja – nein', 'Ja - nein')).toBe('+++++++++');
    expect(marks('Ja - nein', 'Ja – nein')).toBe('+++++++++');
    expect(matchTyping('Ja – nein', 'Ja').caret).toBe(2);
    expect(matchTyping('Ja – nein', 'Ja ').caret).toBe(5);
  });

  it('asks for a hyphen inside a word', () => {
    expect(marks('E-Mail', 'EMail')).toBe('+xxxx.');
    expect(marks('E-Mail', 'E-Mail')).toBe('++++++');
  });

  it('skips the points of an abbreviation', () => {
    expect(matchTyping('Ich bin k.o.', 'ich bin ko')).toMatchObject({ done: true, used: 10 });
    expect(matchTyping('Ich bin k.o.', 'ich bin k.o.')).toMatchObject({ done: true, used: 12 });
    expect(marks('k.o.', 'ko')).toBe('+-+-');
  });

  it('is finished when every letter, digit, space and in-word hyphen is typed, right or wrong', () => {
    expect(matchTyping('Um 8, ja?', 'um 8 j').done).toBe(false);
    expect(matchTyping('Um 8, ja?', 'um 8 jx').done).toBe(true);
    expect(matchTyping('Um 8, ja?', 'um8').done).toBe(false);
  });
});
