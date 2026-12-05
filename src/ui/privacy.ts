import { h } from './dom.ts';
import { header } from './header.ts';
import { TEXT } from './text.ts';

export function privacy(): HTMLElement[] {
  const part = (title: string, ...children: Node[]) => h('section', {}, h('h2', {}, title), ...children);
  const say = (text: string) => h('p', {}, text);
  const quote = (...children: Node[]) => h('blockquote', {}, ...children);
  return [
    header(),
    h(
      'main',
      { class: 'privacy' },
      h('h1', { tabindex: '-1' }, TEXT.privacyTitle),
      say(TEXT.privacyWhen),
      part(TEXT.privacyWhatTitle, say(TEXT.privacyWhat)),
      part(TEXT.privacyToTitle, say(TEXT.privacyTo)),
      part(TEXT.privacyKeptTitle, say(TEXT.privacyKept), say(TEXT.privacyBrowser), say(TEXT.privacyHost)),
      part(
        TEXT.privacyGroqTitle,
        say(TEXT.privacyGroqSource),
        quote(say(TEXT.groqDefault)),
        quote(say(TEXT.groqLogs), h('ul', {}, h('li', {}, TEXT.groqLogsErrors), h('li', {}, TEXT.groqLogsAbuse))),
        quote(say(TEXT.groqDays)),
        quote(say(TEXT.groqMetadata), say(TEXT.groqMetadataNot)),
        quote(say(TEXT.groqWhere)),
      ),
    ),
  ];
}
