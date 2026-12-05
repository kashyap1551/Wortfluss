import type { Verb, Word } from '../content/types.ts';
import { perfect } from '../grammar/verbs.ts';
import { h } from './dom.ts';
import { TEXT } from './text.ts';

/** The word with its article or its sich, as a dictionary would head it. */
export function headword(word: Word): string {
  if (word.type === 'noun' && word.article) return `${word.article} ${word.lemma}`;
  return word.type === 'verb' && word.reflexive ? `sich ${word.lemma}` : word.lemma;
}

/** Article and plural for nouns, the infinitive for verbs, and the English. */
export function wordFacts(word: Word): HTMLElement[] {
  const line = (...parts: (Node | string)[]) => h('p', {}, ...parts);
  const german = (text: string) => h('span', { lang: 'de' }, text);
  const head = h('p', { class: 'headword' }, ...(word.type === 'verb' ? [`${TEXT.infinitive} `] : []), german(headword(word)));
  const out: HTMLElement[] = [head, h('p', { class: 'meaning' }, word.en)];
  if (word.type === 'noun') {
    if (word.pluralOnly) out.push(line(TEXT.pluralOnly));
    else {
      if (!word.article) out.push(line(TEXT.noArticle));
      out.push(word.plural ? line(`${TEXT.plural} `, german(`die ${word.plural}`)) : line(TEXT.noPlural));
    }
  }
  if (word.type === 'verb' && word.prefix) {
    out.push(line(`${TEXT.separable} `, german(`${word.prefix} | ${word.infinitive.slice(word.prefix.length)}`)));
  }
  return out;
}

/** The summary's line on a verb's perfect, in pieces; the German ones are marked. */
export function perfectLine(verb: Verb): (string | { de: string })[] {
  const past = verb.pastInstead;
  if (past) return [`${TEXT.noPerfect} `, { de: past.form }, ` (${TEXT.pastFrom} `, { de: past.verb }, ').'];
  return [`${TEXT.perfect} `, { de: perfect(verb)! }];
}
