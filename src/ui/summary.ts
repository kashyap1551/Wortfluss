import { wordById } from '../content/load.ts';
import { headword } from '../content/text.ts';
import type { Verb, Word } from '../content/types.ts';
import { progress } from '../device.ts';
import type { Session } from '../engine/session.ts';
import { conjugate, pastTable, PERSONS, type Table } from '../grammar/verbs.ts';
import { addDays } from '../progress/days.ts';
import { h } from './dom.ts';
import { perfectLine, wordFacts } from './facts.ts';
import { header } from './header.ts';
import { listenButton } from './listen.ts';
import { count, TEXT } from './text.ts';

const formsTable = (caption: string, forms: Table) =>
  h(
    'table',
    {},
    h('caption', {}, caption),
    h('tbody', {}, ...PERSONS.map((p) => h('tr', { lang: 'de' }, h('th', { scope: 'row' }, p.label), h('td', {}, forms[p.key])))),
  );

function verbTable(verb: Verb): HTMLElement[] {
  return [
    formsTable(TEXT.presentTense, conjugate(verb)),
    ...(verb.simplePast ? [formsTable(TEXT.simplePast, pastTable(verb.simplePast))] : []),
    h('p', {}, ...perfectLine(verb).map((part) => (typeof part === 'string' ? part : h('span', { lang: 'de' }, part.de)))),
  ];
}

function entry(word: Word, secondTry: boolean): HTMLElement {
  const [head, ...facts] = wordFacts(word);
  head!.append(' ', listenButton(`${TEXT.listenWord}: ${headword(word)}`, () => headword(word)));
  return h(
    'li',
    { class: 'tile', 'data-word': word.id },
    ...(secondTry ? [h('p', { class: 'badge' }, TEXT.secondTry)] : []),
    head!,
    ...facts,
    ...(word.type === 'verb' ? verbTable(word) : []),
  );
}

export function summary(session: Session): HTMLElement[] {
  // What is due by tomorrow: the words just met, and those reviewed that come round again.
  const tomorrow = progress.dueBy(addDays(progress.today, 1)).length;
  return [
    header(),
    h(
      'main',
      { class: 'summary' },
      h('h1', { tabindex: '-1' }, TEXT.summaryTitle),
      ...(tomorrow ? [h('p', { class: 'tomorrow' }, count(TEXT.tomorrowMany, TEXT.tomorrowOne, tomorrow))] : []),
      ...(progress.takeNotice() ? [h('p', { class: 'note', role: 'status' }, TEXT.notSaved)] : []),
      h('ul', { class: 'words' }, ...session.wordIds.map((id) => entry(wordById(id), session.needsRetry(id)))),
      h('div', { class: 'actions' }, h('a', { class: 'button primary', href: '#/learn' }, TEXT.learnMore), h('a', { class: 'button', href: '#/' }, TEXT.home)),
    ),
  ];
}
