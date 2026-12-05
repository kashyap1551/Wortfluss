import { h } from './dom.ts';
import { TEXT } from './text.ts';

export function home(): HTMLElement[] {
  return [
    h(
      'main',
      { class: 'home' },
      h('h1', { tabindex: '-1', lang: 'de' }, TEXT.appName),
      h('p', { class: 'lead' }, TEXT.tagline),
      h('a', { class: 'button primary big', href: '#/learn' }, TEXT.startLearning),
      h(
        'section',
        { class: 'panel', 'aria-labelledby': 'typing-heading' },
        h('h2', { id: 'typing-heading' }, TEXT.typingTitle),
        h('p', {}, TEXT.typingLine),
        h('a', { class: 'button', href: '#/typing' }, TEXT.startTyping),
      ),
    ),
    h('footer', {}, h('p', {}, TEXT.footer), h('p', {}, h('a', { href: '#/privacy' }, TEXT.privacyTitle))),
  ];
}
