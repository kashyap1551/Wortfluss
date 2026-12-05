import { describe, expect, it } from 'vitest';
import { matchTyping } from '../../src/typing/match';

const marks = (target: string, typed: string) =>
  matchTyping(target, typed).states.map((s) => ({ right: '+', wrong: 'x', partial: '~', pending: '.' })[s]).join('');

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

  it('says how much of the input belongs to the sentence, so a following space can move on', () => {
    expect(matchTyping('Ja.', 'Ja. ')).toMatchObject({ done: true, used: 3 });
    expect(matchTyping('für', 'fuer ')).toMatchObject({ done: true, used: 4 });
  });
});
