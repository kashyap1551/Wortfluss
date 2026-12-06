/** One letter wrong, missing, added or two swapped, in a word of at least 4 letters: a slip, not a different word. */
const SMALLEST_WORD = 4;

export interface Near {
  kind: 'wrong' | 'missing' | 'extra' | 'swapped';
  /** The word of the answer that the slip is in, as the course writes it. */
  word: string;
  /** Which letters of `word` are the different ones: the right letter, the missing one, both swapped. None for a letter too many. */
  mark: number[];
  /** The same letters, counted in the whole expected text. */
  at: number[];
  /** The letters in what was written that are not as they should be (the extra one, the wrong one, both swapped). None where one is missing. */
  typedAt: number[];
}

interface Folded {
  chars: string[];
  /** Where in the text as given each of the chars comes from. */
  from: number[];
}

const isLetter = (char: string | undefined) => char !== undefined && /^\p{L}$/u.test(char);
const ENDS = new Set([' ', '.', ',', ';', ':', '!', '?', '…']);

/** Lower case, with runs of spaces as one, with no mark or space at the end, as the answer check reads it; commas may count as spaces. */
function fold(text: string, ignoreCommas: boolean): Folded & { text: string } {
  const source = text.normalize('NFC');
  const chars: string[] = [];
  const from: number[] = [];
  let at = 0;
  for (const original of source) {
    let char = original.toLocaleLowerCase('de-DE');
    if (/^\s$/u.test(char) || (ignoreCommas && char === ',')) char = ' ';
    if (!(char === ' ' && (chars.length === 0 || chars.at(-1) === ' '))) {
      chars.push(char);
      from.push(at);
    }
    at += original.length;
  }
  while (chars.length && ENDS.has(chars.at(-1)!)) {
    chars.pop();
    from.pop();
  }
  return { chars, from, text: source };
}

/** The first place where the two differ, and what kind of slip that is, if it is only one. */
function slip(want: string[], got: string[]): { kind: Near['kind']; want: number[]; got: number[] } | null {
  let i = 0;
  while (i < want.length && i < got.length && want[i] === got[i]) i++;
  const rest = (a: string[], b: string[]) => a.length === b.length && a.every((char, n) => char === b[n]);
  if (want.length === got.length) {
    if (i === want.length) return null;
    if (rest(want.slice(i + 1), got.slice(i + 1))) return { kind: 'wrong', want: [i], got: [i] };
    if (want[i] === got[i + 1] && want[i + 1] === got[i] && rest(want.slice(i + 2), got.slice(i + 2))) return { kind: 'swapped', want: [i, i + 1], got: [i, i + 1] };
    return null;
  }
  if (got.length === want.length - 1 && rest(want.slice(i + 1), got.slice(i))) return { kind: 'missing', want: [i], got: [] };
  if (got.length === want.length + 1 && rest(got.slice(i + 1), want.slice(i))) return { kind: 'extra', want: [], got: [i] };
  return null;
}

/** The run of letters and marks without a space that holds `index`. */
function wordAround(chars: string[], index: number): [start: number, end: number] {
  let start = index;
  let end = index;
  while (start > 0 && chars[start - 1] !== ' ') start--;
  while (end < chars.length - 1 && chars[end + 1] !== ' ') end++;
  return [start, end];
}

/**
 * Whether `typed` is one slip away from `expected`, the answer check having said no already. It is then not a different
 * word of the bank (`known`: lower case words), and the slip is inside a word of at least 4 letters, and in a letter.
 */
export function nearMiss(expected: string, typed: string, options: { known?: ReadonlySet<string>; ignoreCommas?: boolean } = {}): Near | null {
  const ignoreCommas = options.ignoreCommas ?? false;
  const want = fold(expected, ignoreCommas);
  const got = fold(typed, ignoreCommas);
  const found = slip(want.chars, got.chars);
  if (!found) return null;
  // The letters the slip is in must be letters, not a space or a mark.
  if (found.want.some((i) => !isLetter(want.chars[i])) || found.got.some((i) => !isLetter(got.chars[i]))) return null;

  // Where the slip sits in the answer: for a letter too many, beside it.
  const place = found.want[0] ?? [found.got[0]! - 1, found.got[0]!].find((i) => isLetter(want.chars[i]));
  if (place === undefined || place >= want.chars.length) return null;
  const [start, end] = wordAround(want.chars, place);
  if (want.chars.slice(start, end + 1).filter((char) => isLetter(char)).length < SMALLEST_WORD) return null;

  // And in what was written, the word must not be another word of the bank.
  const there = found.got[0] ?? Math.min(Math.max(found.want[0]! - 1, 0), got.chars.length - 1);
  const [from, to] = wordAround(got.chars, Math.min(there, got.chars.length - 1));
  const typedWord = got.chars.slice(from, to + 1).join('').replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '');
  if (options.known?.has(typedWord)) return null;

  const word = [...want.chars.slice(start, end + 1).keys()].map((n) => [...want.text][want.from[start + n]!]).join('');
  return {
    kind: found.kind,
    word,
    mark: found.want.map((i) => i - start),
    at: found.want.map((i) => want.from[i]!),
    typedAt: found.got.map((i) => got.from[i]!),
  };
}
