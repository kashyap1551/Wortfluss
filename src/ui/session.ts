import { wordById } from '../content/load.ts';
import { bare } from '../content/text.ts';
import type { Sentence, Word } from '../content/types.ts';
import { checkAnswer, type Verdict } from '../engine/answer.ts';
import type { Card, Session } from '../engine/session.ts';
import { button, h } from './dom.ts';
import { wordFacts } from './facts.ts';
import { header } from './header.ts';
import { nextId, sentenceView } from './sentence.ts';
import { TEXT } from './text.ts';
import { PLAIN_TYPING, umlautKeys } from './umlauts.ts';

export function sessionScreen(session: Session, finished: () => void): HTMLElement[] {
  const progress = h('progress', { 'aria-label': TEXT.progressLabel });
  const stage = h('main', {});

  const show = () => {
    const card = session.current;
    if (!card) {
      // The last card leaves at once; the summary arrives only with the next hashchange.
      stage.replaceChildren();
      return finished();
    }
    progress.max = session.progress.total;
    progress.value = session.progress.passed;
    const word = wordById(card.wordId);
    const sentence = word.sentences[card.sentence]!;
    const advance = (passed: boolean) => {
      session.answer(passed);
      show();
    };
    const view = card.kind === 'meet' ? meetCard(word, sentence, () => advance(true)) : testCard(card, sentence, advance);
    stage.replaceChildren(view.element);
    window.scrollTo(0, 0);
    view.focus.focus({ preventScroll: true });
  };

  queueMicrotask(show);
  return [header(progress), stage];
}

interface View {
  element: HTMLElement;
  focus: HTMLElement;
}

function cardShell(card: Pick<Card, 'kind' | 'wordId' | 'sentence'>, title: string, ...children: Node[]): HTMLElement {
  const id = nextId('card');
  return h(
    'article',
    { class: 'card', 'aria-labelledby': id, 'data-kind': card.kind, 'data-word': card.wordId, 'data-sentence': String(card.sentence) },
    h('h1', { id, class: 'card-title' }, title),
    ...children,
  );
}

function meetCard(word: Word, sentence: Sentence, done: () => void): View {
  const english = h('p', { class: 'english', id: nextId('english') }, sentence.en);
  const german = sentenceView(sentence, { mark: true });
  german.id = nextId('german');
  const facts = h('div', { class: 'facts' }, ...wordFacts(word));
  const go = button(TEXT.gotIt, { class: 'primary big', 'aria-describedby': `${german.id} ${english.id}`, onclick: done });
  return { element: cardShell({ kind: 'meet', wordId: word.id, sentence: 0 }, TEXT.meetTitle, german, english, facts, go), focus: go };
}

function testCard(card: Card, sentence: Sentence, advance: (passed: boolean) => void): View {
  const fill = card.kind === 'fill';
  const title = card.review ? TEXT.reviewTitle : fill ? TEXT.fillTitle : TEXT.writeTitle;
  const english = h('p', { class: fill ? 'english' : 'english large', id: nextId('english') }, sentence.en);

  const gapIndexes = fill ? [sentence.target, ...(sentence.targetPrefix === undefined ? [] : [sentence.targetPrefix])] : [];
  const expected = fill ? gapIndexes.map((i) => bare(sentence.tokens[i]!.text)) : [sentence.de];
  const spokenId = nextId('spoken');
  const describedBy = fill ? `${english.id} ${spokenId}` : english.id;

  const fields = expected.map((_, n) => {
    const label = !fill ? TEXT.writeLabel : expected.length === 1 ? TEXT.gapLabel : n === 0 ? TEXT.firstGapLabel : TEXT.secondGapLabel;
    return h('input', { ...PLAIN_TYPING, class: fill ? 'gap' : 'write', 'aria-label': label, 'aria-describedby': describedBy, enterkeyhint: 'done' });
  });

  let german: Node[] = [];
  if (fill) {
    const replace = new Map<number, Node>();
    gapIndexes.forEach((index, n) => {
      const text = sentence.tokens[index]!.text;
      const [before, after] = text.split(bare(text)) as [string, string];
      const field = fields[n]!;
      field.addEventListener('input', () => (field.style.width = `${Math.max(7, field.value.length + 2)}ch`));
      replace.set(index, h('span', { class: 'gap-wrap' }, before, field, after));
    });
    const spoken = sentence.tokens.map((t, i) => (gapIndexes.includes(i) ? t.text.replace(bare(t.text), TEXT.gapSpoken) : t.text)).join(' ');
    german = [sentenceView(sentence, { replace }), h('p', { class: 'visually-hidden', id: spokenId }, `${TEXT.sentenceWithGap} ${spoken}`)];
  }

  let answered = false;
  const result = h('div', { class: 'result' });
  const check = h('button', { type: 'submit', class: 'primary' }, TEXT.check);
  const reveal = button(TEXT.showAnswer, { onclick: () => settle(null) });
  const actions = h('div', { class: 'actions' }, check, reveal);
  const keys = umlautKeys(fields);

  /** `verdict` is null when the learner asked to see the answer. */
  function settle(verdict: Verdict | null): void {
    if (answered) return;
    answered = true;
    const passed = verdict?.correct ?? false;
    for (const field of fields) {
      field.readOnly = true;
      field.classList.add(passed ? 'is-right' : 'is-wrong');
    }
    const solution = expected.join(' … ');
    const typed = fields.map((f) => f.value.trim()).filter(Boolean).join(' … ');
    const message = h('p', { class: `verdict ${passed ? 'is-right' : 'is-wrong'}`, id: nextId('verdict'), role: 'status' });
    if (passed) message.append(TEXT.correct, ...(verdict!.exact ? [] : [` ${TEXT.written} `, h('span', { lang: 'de' }, `${solution.replace(/[.!?]$/, '')}.`)]));
    else message.append(...(verdict ? [`${TEXT.notQuite} `] : []), `${TEXT.theAnswer} `, h('strong', { lang: 'de' }, solution));
    const next = button(TEXT.next, { class: 'primary big', 'aria-describedby': message.id, onclick: () => advance(passed) });
    result.append(
      message,
      ...(!passed && typed ? [h('p', { class: 'typed' }, `${TEXT.youWrote} `, h('span', { lang: 'de' }, typed))] : []),
      sentenceView(sentence, { mark: true }),
      ...(!passed && !card.review ? [h('p', { class: 'note' }, TEXT.comesBack)] : []),
      next,
    );
    actions.remove();
    keys.remove();
    // The sentence with the gap gives way to the whole sentence.
    for (const node of german) (node as HTMLElement).hidden = fill;
    next.focus();
  }

  const form = h(
    'form',
    {
      novalidate: true,
      onsubmit: (event) => {
        event.preventDefault();
        const empty = fields.find((f) => !f.value.trim());
        if (empty) return empty.focus();
        const verdicts = expected.map((want, n) => checkAnswer(want, fields[n]!.value, { ignoreCommas: !fill }));
        settle({ correct: verdicts.every((v) => v.correct), exact: verdicts.every((v) => v.exact) });
      },
    },
    ...(fill ? [english, ...german] : [english, ...fields]),
    keys,
    actions,
  );
  return { element: cardShell(card, title, form, result), focus: fields[0]! };
}
