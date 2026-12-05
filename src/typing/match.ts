import { SPELLED_OUT } from '../engine/answer.ts';

export type Mark = 'right' | 'wrong' | 'partial' | 'pending';

export interface Typed {
  /** One mark for each letter of the sentence. */
  states: Mark[];
  /** Index of the letter to be typed next (the sentence length when all are typed). */
  caret: number;
  done: boolean;
  /** How many characters of the input belong to this sentence. */
  used: number;
}

const lower = (text: string) => text.toLocaleLowerCase('de-DE');

/** Lays the input over the sentence letter by letter. Case is ignored; ae, oe, ue, ss count as ä, ö, ü, ß, and e as é. */
export function matchTyping(target: string, input: string): Typed {
  const typed = input.normalize('NFC');
  let at = 0;
  let used = 0;
  const states = [...target].map((letter): Mark => {
    if (at >= typed.length) return 'pending';
    const want = lower(letter);
    const got = lower(typed[at]!);
    const pair = SPELLED_OUT[want];
    let mark: Mark = got === want ? 'right' : 'wrong';
    let width = 1;
    if (mark === 'wrong' && pair && got === pair[0] && pair.length === 1) {
      mark = 'right';
    } else if (mark === 'wrong' && pair && got === pair[0]) {
      const second = typed[at + 1];
      if (second === undefined) {
        at = typed.length;
        return 'partial';
      }
      if (lower(second) === pair[1]) {
        mark = 'right';
        width = 2;
      }
    }
    at += width;
    used = at;
    return mark;
  });
  const open = states.findIndex((s) => s === 'pending' || s === 'partial');
  return { states, caret: open === -1 ? states.length : open, done: open === -1, used };
}
