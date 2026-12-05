import type { Sentence, Token } from '../content/types.ts';
import { h } from './dom.ts';
import { TEXT } from './text.ts';

let count = 0;
export const nextId = (prefix: string) => `${prefix}-${++count}`;

interface Options {
  /** Mark the word being learned. */
  mark?: boolean;
  /** Elements that stand in place of tokens (the gaps of a Fill card). */
  replace?: ReadonlyMap<number, Node>;
}

/** A German sentence in which every word can be tapped or focused for its lemma and English. */
export function sentenceView(sentence: Sentence, options: Options = {}): HTMLElement {
  const gloss = h('p', { class: 'gloss', role: 'status' }, TEXT.tapHint);
  const show = (token: Token) => {
    gloss.replaceChildren(h('strong', { lang: 'de' }, token.lemma), ` — ${token.gloss}`);
  };
  const line = h('p', { class: 'sentence', lang: 'de' });
  sentence.tokens.forEach((token, i) => {
    if (i > 0) line.append(' ');
    const replacement = options.replace?.get(i);
    if (replacement) {
      line.append(replacement);
      return;
    }
    const marked = options.mark && (i === sentence.target || i === sentence.targetPrefix);
    line.append(
      h('button', { type: 'button', class: marked ? 'token target' : 'token', onclick: () => show(token), onfocus: () => show(token) }, token.text),
    );
  });
  return h('div', { class: 'sentence-block' }, line, gloss);
}
