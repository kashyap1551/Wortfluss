import { chipsOf } from '../content/article.ts';
import { nounByLemma } from '../content/load.ts';
import { around } from '../content/text.ts';
import type { Sentence, Token } from '../content/types.ts';
import { articleChip } from './chip.ts';
import { h } from './dom.ts';
import { listenButton } from './listen.ts';
import { TEXT } from './text.ts';

let count = 0;
export const nextId = (prefix: string) => `${prefix}-${++count}`;

interface Options {
  /** Mark the word being learned. */
  mark?: boolean;
  /** Elements that stand in place of tokens (the gaps of a Fill card). */
  replace?: ReadonlyMap<number, Node>;
}

/** The word being learned under the highlighter, the punctuation around it left outside. */
function highlighted(token: Token): (Node | string)[] {
  const [before, word, after] = around(token);
  return [before, h('span', { class: 'hl' }, word), after];
}

/** Puts the small card under the word it explains, as far as the width allows. */
function point(card: HTMLElement, at: HTMLElement): void {
  card.style.marginLeft = '0';
  const middle = at.offsetLeft + at.offsetWidth / 2;
  const room = (card.parentElement?.clientWidth ?? 0) - card.offsetWidth;
  const left = Math.max(0, Math.min(room, middle - card.offsetWidth / 2));
  card.style.marginLeft = `${left}px`;
  card.style.setProperty('--at', `${Math.max(16, Math.min(card.offsetWidth - 16, middle - left))}px`);
}

/** A German sentence in which every word can be tapped or focused for its lemma and English. */
export function sentenceView(sentence: Sentence, options: Options = {}): HTMLElement {
  const meaning = h('span', { class: 'meaning-line', role: 'status' }, TEXT.tapHint);
  let said = '';
  const gloss = h('div', { class: 'gloss' }, meaning, listenButton(TEXT.listenWord, () => said));
  const show = (token: Token, at: HTMLElement) => {
    const noun = nounByLemma(token.lemma);
    const chips = noun ? chipsOf(noun) : [];
    said = chips.length ? `${chips[0]!.article} ${token.lemma}` : token.lemma;
    meaning.replaceChildren(...(chips.length ? [articleChip(chips), ' '] : []), h('strong', { lang: 'de' }, token.lemma), ` — ${token.gloss}`);
    gloss.classList.add('is-open');
    point(gloss, at);
    // The first tap may be what fetches the card's bold face: measure again once it has arrived.
    void document.fonts.ready.then(() => at.isConnected && point(gloss, at));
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
    const word: HTMLButtonElement = h(
      'button',
      { type: 'button', class: marked ? 'token target' : 'token', onclick: () => show(token, word), onfocus: () => show(token, word) },
      ...(marked ? highlighted(token) : [token.text]),
    );
    line.append(word);
  });
  return h('div', { class: 'sentence-block' }, line, gloss);
}
