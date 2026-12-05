export const SPELLED_OUT: Readonly<Record<string, string>> = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' };

export interface Verdict {
  correct: boolean;
  /** false when accepted only through ae, oe, ue or ss; the screen then shows the exact spelling. */
  exact: boolean;
}

function normalise(text: string, ignoreCommas: boolean): string {
  let out = text.normalize('NFC').toLocaleLowerCase('de-DE');
  if (ignoreCommas) out = out.replace(/,/g, ' ');
  return out.replace(/\s+/g, ' ').trim().replace(/[\s.,;:!?…]+$/, '');
}

/** ae for ä (and so on) is accepted where the answer has the umlaut, never the other way round. */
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

export function checkAnswer(expected: string, typed: string, options: { ignoreCommas?: boolean } = {}): Verdict {
  const want = normalise(expected, options.ignoreCommas ?? false);
  const got = normalise(typed, options.ignoreCommas ?? false);
  if (want === got) return { correct: true, exact: true };
  return { correct: matchesSpelledOut(want, got), exact: false };
}
