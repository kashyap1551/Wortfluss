import { loadFirstChapter } from '../content/load.ts';
import { progress } from '../device.ts';
import type { Random } from '../engine/random.ts';
import { REVIEW_AT_MOST } from '../progress/progress.ts';
import { h } from './dom.ts';
import { sentenceView } from './sentence.ts';
import { count, TEXT } from './text.ts';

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

/** Today's count and the days in a row, once there is any progress; no goal is shown before the first words. */
function today(): HTMLElement[] {
  if (!progress.any) return [];
  const streak = progress.streak;
  return [
    h(
      'p',
      { class: 'today' },
      h('span', {}, TEXT.today.replace('{n}', String(progress.count))),
      ...(streak ? [' · ', h('span', {}, count(TEXT.streakMany, TEXT.streakOne, streak))] : []),
    ),
  ];
}

export function home(random: Random): HTMLElement[] {
  const due = Math.min(progress.due().length, REVIEW_AT_MOST);
  return [
    h(
      'main',
      { class: 'home' },
      h('h1', { tabindex: '-1', lang: 'de' }, TEXT.appName),
      h('p', { class: 'lead' }, TEXT.tagline),
      ...today(),
      ...(progress.takeNotice() ? [h('p', { class: 'note', role: 'status' }, TEXT.notSaved)] : []),
      hero(random()),
      ...(due ? [h('a', { class: 'button big review', href: '#/review' }, count(TEXT.reviewMany, TEXT.reviewOne, due))] : []),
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
