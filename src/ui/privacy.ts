import { progress } from '../device.ts';
import { button, h } from './dom.ts';
import { header } from './header.ts';
import { TEXT } from './text.ts';

/** "Forget my progress", with its question in the page itself: a browser's own dialog is neither styled nor always shown. */
function forgetting(): HTMLElement {
  const said = h('p', { role: 'status' });
  const forget = button(TEXT.forgetButton, { onclick: () => {
    forget.hidden = true;
    ask.hidden = false;
    no.focus();
  } });
  const leave = (message: string) => {
    ask.hidden = true;
    forget.hidden = false;
    said.textContent = message;
    forget.focus();
  };
  const yes = button(TEXT.forgetYes, { class: 'primary', onclick: () => {
    progress.forget();
    leave(TEXT.forgotten);
  } });
  const no = button(TEXT.forgetNo, { onclick: () => leave('') });
  const ask = h('div', { class: 'ask', role: 'group', 'aria-labelledby': 'forget-ask', hidden: true }, h('p', { id: 'forget-ask' }, TEXT.forgetAsk), h('div', { class: 'actions' }, no, yes));
  return h('div', { class: 'forget' }, forget, ask, said);
}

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
      part(TEXT.privacyWhatTitle, say(TEXT.privacyWhat), say(TEXT.privacyVoice)),
      part(TEXT.privacyToTitle, say(TEXT.privacyTo)),
      part(TEXT.privacyKeptTitle, say(TEXT.privacyKept), say(TEXT.privacyBrowser), say(TEXT.privacyProgress), forgetting(), say(TEXT.privacyHost)),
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
