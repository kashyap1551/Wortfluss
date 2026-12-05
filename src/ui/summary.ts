import { wordById } from '../content/load.ts';
import type { Verb, Word } from '../content/types.ts';
import type { Session } from '../engine/session.ts';
import { conjugate, pastTable, PERSONS, type Table } from '../grammar/verbs.ts';
import { h } from './dom.ts';
import { perfectLine, wordFacts } from './facts.ts';
import { header } from './header.ts';
import { TEXT } from './text.ts';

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
  return h(
    'li',
    { class: 'tile', 'data-word': word.id },
    ...(secondTry ? [h('p', { class: 'badge' }, TEXT.secondTry)] : []),
    ...wordFacts(word),
    ...(word.type === 'verb' ? verbTable(word) : []),
  );
}

export function summary(session: Session): HTMLElement[] {
  return [
    header(),
    h(
      'main',
      { class: 'summary' },
      h('h1', { tabindex: '-1' }, TEXT.summaryTitle),
      h('ul', { class: 'words' }, ...session.wordIds.map((id) => entry(wordById(id), session.needsRetry(id)))),
      h('div', { class: 'actions' }, h('a', { class: 'button primary', href: '#/learn' }, TEXT.learnMore), h('a', { class: 'button', href: '#/' }, TEXT.home)),
    ),
  ];
}
