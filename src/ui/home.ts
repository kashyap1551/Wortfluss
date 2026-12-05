import { loadFirstChapter } from '../content/load.ts';
import type { Random } from '../engine/random.ts';
import { h } from './dom.ts';
import { sentenceView } from './sentence.ts';
import { TEXT } from './text.ts';

/** One sentence of Kapitel 1, another on each visit. It is an ornament that works: without it the page is whole. */
function hero(pick: number): HTMLElement {
  const card = h('div', { class: 'sheet hero' });
  loadFirstChapter().then(
    (words) => {
      const sentences = words.flatMap((word) => word.sentences);
      const sentence = sentences[Math.floor(pick * sentences.length)]!;
      card.replaceChildren(sentenceView(sentence, { mark: true }), h('p', { class: 'english' }, sentence.en));
    },
    () => card.remove(),
  );
  return card;
}

export function home(random: Random): HTMLElement[] {
  return [
    h(
      'main',
      { class: 'home' },
      h('h1', { tabindex: '-1', lang: 'de' }, TEXT.appName),
      h('p', { class: 'lead' }, TEXT.tagline),
      hero(random()),
      h('a', { class: 'button primary big', href: '#/learn' }, TEXT.startLearning),
      h(
        'section',
        { class: 'quiet', 'aria-labelledby': 'typing-heading' },
        h('h2', { id: 'typing-heading' }, TEXT.typingTitle),
        h('p', {}, TEXT.typingLine),
        h('a', { class: 'button', href: '#/typing' }, TEXT.startTyping),
      ),
    ),
    h('footer', {}, h('p', {}, TEXT.footer), h('p', {}, h('a', { href: '#/privacy' }, TEXT.privacyTitle))),
  ];
}
