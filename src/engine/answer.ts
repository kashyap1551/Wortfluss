/** What may be typed for a letter an English keyboard lacks. A matter of the keyboard, not of knowing German. */
export const SPELLED_OUT: Readonly<Record<string, string>> = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss', é: 'e' };

export interface Verdict {
  correct: boolean;
  /** false when accepted only through ae, oe, ue, ss or e for é, or k. o. for k.o.; the screen then shows the exact spelling. */
  exact: boolean;
}

function normalise(text: string, ignoreCommas: boolean): string {
  let out = text.normalize('NFC').toLocaleLowerCase('de-DE');
  if (ignoreCommas) out = out.replace(/,/g, ' ');
  return out.replace(/\s+/g, ' ').trim().replace(/[\s.,;:!?…]+$/, '');
}

/** ae for ä (and so on) is accepted where the answer has the umlaut or é, never the other way round. */
function matchesSpelledOut(expected: string, typed: string): boolean {
  let at = 0;
  for (const letter of expected) {
    const pair = SPELLED_OUT[letter];
    if (typed[at] === letter) at += 1;
    else if (pair && typed.startsWith(pair, at)) at += pair.length;
    else return false;
  }
  return at === typed.length;
}

/**
 * The dictionary writes k. o. with a space, the course k.o. without: after the point of a single letter,
 * a space before another single letter may be typed. The card then shows the course's spelling.
 */
const closeUp = (text: string) => text.replace(/(?<=(?<!\p{L})\p{L}\.)\s+(?=\p{L}(?!\p{L}))/gu, '');

export function checkAnswer(expected: string, typed: string, options: { ignoreCommas?: boolean } = {}): Verdict {
  const want = normalise(expected, options.ignoreCommas ?? false);
  const got = normalise(typed, options.ignoreCommas ?? false);
  if (want === got) return { correct: true, exact: true };
  return { correct: [got, closeUp(got)].some((as) => matchesSpelledOut(want, as)), exact: false };
}

/** A sentence and the others that are just as right (`also`). `as` is the one the answer counts as; the bank's own if none. */
export function checkSentence(sentence: { de: string; also?: readonly string[] }, typed: string, options: { ignoreCommas?: boolean } = {}): Verdict & { as: string } {
  const tried = [sentence.de, ...(sentence.also ?? [])].map((as) => ({ ...checkAnswer(as, typed, options), as }));
  return tried.find((v) => v.exact) ?? tried.find((v) => v.correct) ?? tried[0]!;
}

/**
 * What the "Written:" line shows after an answer that counted but was spelled out: the sentence meant (Write), or the
 * word or words of the gap (Fill), exactly as written, with its own last mark (?, !, the point of k.o.) and nothing added.
 */
export const written = (verdict: { as?: string }, expected: readonly string[]): string => verdict.as ?? expected.join(' … ');

