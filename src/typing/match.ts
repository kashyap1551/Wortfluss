import { SPELLED_OUT } from '../engine/answer.ts';

/** `skipped`: a mark that is not to be typed, and was not. */
export type Mark = 'right' | 'wrong' | 'partial' | 'pending' | 'skipped';

export interface Typed {
  /** One mark for each letter of the sentence. */
  states: Mark[];
  /** Index of the letter to be typed next (the sentence length when all are typed). */
  caret: number;
  done: boolean;
  /** How many characters of the input belong to this sentence. */
  used: number;
}

/** Marks that are not to be typed. Each group lists what counts when one of its marks is typed all the same. */
const SKIPPED = ['.', ',', '!', '?', ':', ';', '…', '„“”"', '‚‘’\''];
const DASHES = '-–—';

/** Spaces, marks and dashes before the first letter of a line: they ask for nothing. */
export const LEADING = new RegExp(`^[\\s${(SKIPPED.join('') + DASHES).replace('-', '\\-')}]+`);

const standingDash = (letters: readonly string[], i: number) =>
  letters[i] !== undefined && DASHES.includes(letters[i]!) && (letters[i - 1] ?? ' ') === ' ' && (letters[i + 1] ?? ' ') === ' ';

/**
 * What counts if typed where this letter stands, when it is not to be typed: a mark, a dash between words
 * and the space after such a dash. A hyphen inside a word is a letter like any other: null.
 */
function skippable(letters: readonly string[], i: number): string | null {
  if (standingDash(letters, i)) return DASHES;
  if (letters[i] === ' ' && standingDash(letters, i - 1)) return ' ';
  return SKIPPED.find((group) => group.includes(letters[i]!)) ?? null;
}

const lower = (text: string) => text.toLocaleLowerCase('de-DE');

/**
 * Lays the input over the sentence letter by letter. Case is ignored; ae, oe, ue, ss count as ä, ö, ü, ß, and e as é.
 * Punctuation is not asked for; typed at its place, it counts.
 */
export function matchTyping(target: string, input: string): Typed {
  const typed = input.normalize('NFC');
  let at = 0;
  let used = 0;
  const letters = [...target];
  const states = letters.map((letter, i): Mark => {
    const free = skippable(letters, i);
    if (free !== null) {
      if (at >= typed.length) return 'skipped';
      // A keyboard may write … as three points.
      const points = letter === '…' ? /^\.{1,3}/.exec(typed.slice(at))?.[0].length : undefined;
      if (points === undefined && !free.includes(typed[at]!)) return 'skipped';
      at += points ?? 1;
      used = at;
      return 'right';
    }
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
