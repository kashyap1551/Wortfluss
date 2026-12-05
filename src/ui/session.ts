import { wordById } from '../content/load.ts';
import { answerOf, bare } from '../content/text.ts';
import type { Sentence, Word } from '../content/types.ts';
import { checkSentence, written, type Verdict } from '../engine/answer.ts';
import type { Card, Session } from '../engine/session.ts';
import { judgeClient, type Opinion } from '../judge/client.ts';
import { button, h, svg } from './dom.ts';
import { wordFacts } from './facts.ts';
import { header } from './header.ts';
import { river, type River } from './river.ts';
import { nextId, sentenceView } from './sentence.ts';
import { TEXT } from './text.ts';
import { PLAIN_TYPING, umlautKeys } from './umlauts.ts';

/** One for the whole visit, so its count of the day carries across sessions. */
const askJudge = judgeClient();

export function sessionScreen(session: Session, finished: () => void): HTMLElement[] {
  const stream = river(TEXT.progressLabel);
  const stage = h('main', { class: 'session' });

  const show = () => {
    const card = session.current;
    if (!card) {
      // The last card leaves at once; the summary arrives only with the next hashchange.
      stage.replaceChildren();
      return finished();
    }
    stream.set(session.progress.passed, session.progress.total);
    const word = wordById(card.wordId);
    const sentence = word.sentences[card.sentence]!;
    const advance = (passed: boolean) => {
      session.answer(passed);
      show();
    };
    const view = card.kind === 'meet' ? meetCard(word, sentence, () => advance(true)) : testCard(card, sentence, advance, stream);
    stage.replaceChildren(view.element);
    window.scrollTo(0, 0);
    view.focus.focus({ preventScroll: true });
  };

  queueMicrotask(show);
  return [header(stream.element), stage];
}

interface View {
  element: HTMLElement;
  focus: HTMLElement;
}

/** The card: a sheet with the task on it, and under it what follows (the button of a Meet card, the answer's panel). */
function cardShell(card: Pick<Card, 'kind' | 'wordId' | 'sentence'>, title: string, task: Node[], ...after: Node[]): HTMLElement {
  const id = nextId('card');
  return h(
    'article',
    { class: 'card', 'aria-labelledby': id, 'data-kind': card.kind, 'data-word': card.wordId, 'data-sentence': String(card.sentence) },
    h('div', { class: 'sheet' }, h('h1', { id, class: 'card-title' }, title), ...task),
    ...after,
  );
}

const tick = () => svg('svg', { class: 'tick', viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' }, svg('path', { d: 'M4.5 12.5l5 5 10-11' }));

function meetCard(word: Word, sentence: Sentence, done: () => void): View {
  const english = h('p', { class: 'english', id: nextId('english') }, sentence.en);
  const german = sentenceView(sentence, { mark: true });
  german.id = nextId('german');
  const facts = h('div', { class: 'facts' }, ...wordFacts(word));
  const go = button(TEXT.gotIt, { class: 'primary big', 'aria-describedby': `${german.id} ${english.id}`, onclick: done });
  return { element: cardShell({ kind: 'meet', wordId: word.id, sentence: 0 }, TEXT.meetTitle, [german, english, facts], go), focus: go };
}

function testCard(card: Card, sentence: Sentence, advance: (passed: boolean) => void, stream: River): View {
  const fill = card.kind === 'fill';
  const title = card.review ? TEXT.reviewTitle : fill ? TEXT.fillTitle : TEXT.writeTitle;
  const english = h('p', { class: fill ? 'english' : 'english large', id: nextId('english') }, sentence.en);

  const gapIndexes = fill ? [sentence.target, ...(sentence.targetPrefix === undefined ? [] : [sentence.targetPrefix])] : [];
  const expected = fill ? gapIndexes.map((i) => answerOf(sentence.tokens[i]!)) : [sentence.de];
  const spokenId = nextId('spoken');
  const describedBy = fill ? `${english.id} ${spokenId}` : english.id;

  const fields = expected.map((_, n) => {
    const label = !fill ? TEXT.writeLabel : expected.length === 1 ? TEXT.gapLabel : n === 0 ? TEXT.firstGapLabel : TEXT.secondGapLabel;
    return h('input', { ...PLAIN_TYPING, class: fill ? 'gap' : 'write', 'aria-label': label, 'aria-describedby': describedBy, enterkeyhint: 'done', maxlength: !fill && '200' });
  });
  // Only a Write answer may be sent to the judge, and the card says so.
  const notice = !fill && h('p', { class: 'ai-notice' }, `${TEXT.aiNotice} `, h('a', { href: '#/privacy', target: '_blank', rel: 'noopener' }, TEXT.privacyTitle));

  let german: HTMLElement[] = [];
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
  let waiting = false;
  const result = h('div', { class: 'result' });
  const check = h('button', { type: 'submit', class: 'primary' }, TEXT.check);
  const reveal = button(TEXT.showAnswer, { onclick: () => settle(null) });
  const actions = h('div', { class: 'actions' }, check, reveal);
  const keys = umlautKeys(fields);

  /**
   * `verdict` is the code check, null when the learner asked to see the answer.
   * `opinion` is the judge's: left out when it was not asked, null when it could not say.
   */
  function settle(verdict: (Verdict & { as?: string }) | null, opinion?: Opinion | null): void {
    if (answered) return;
    answered = true;
    const another = opinion?.verdict === 'correct';
    const rejected = opinion?.verdict === 'wrong' ? opinion : null;
    const passed = another || (verdict?.correct ?? false);
    const solution = expected.join(' … ');
    const typed = fields.map((f) => f.value.trim()).filter(Boolean).join(' … ');
    const answer = () => [`${TEXT.theAnswer} `, h('strong', { lang: 'de' }, solution)];
    const message = h('p', { class: `verdict ${passed ? 'is-right' : 'is-wrong'}`, id: nextId('verdict'), role: 'status' });
    if (another) message.append(TEXT.anotherWay);
    else if (passed) message.append(TEXT.correct, ...(verdict!.exact ? [] : [` ${TEXT.written} `, h('span', { lang: 'de' }, written(verdict!, expected))]));
    else if (rejected) message.append(TEXT.notQuite);
    else message.append(...(verdict ? [`${TEXT.notQuite} `] : []), ...answer());
    const judged = rejected
      ? [
          h('p', { class: 'explanation', id: nextId('explanation') }, rejected.explanation),
          h('p', { class: 'suggested', id: nextId('suggested') }, `${TEXT.suggestedByAi} `, h('span', { lang: 'de' }, rejected.better)),
          h('p', { class: 'answer', id: nextId('answer') }, ...answer()),
        ]
      : [];
    const describes = [message, ...judged].map((node) => node.id).join(' ');
    const next = button(TEXT.next, { class: 'primary big', 'aria-describedby': describes, onclick: () => advance(passed) });
    if (passed) {
      message.prepend(tick());
      stream.ripple();
    }
    result.className = `result ${passed ? 'is-right' : 'is-wrong'}`;
    result.replaceChildren(
      message,
      ...(!passed && typed ? [h('p', { class: 'typed' }, `${TEXT.youWrote} `, h('span', { lang: 'de' }, typed))] : []),
      ...(opinion === null ? [h('p', { class: 'note' }, TEXT.aiUnavailable)] : []),
      ...judged,
      ...(!passed && !card.review ? [h('p', { class: 'note' }, TEXT.comesBack)] : []),
      next,
    );
    solve(passed, another);
    next.focus();
  }

  /**
   * After the answer the card holds the whole sentence, its word under the highlighter, and the English under it;
   * what was only there for answering goes. A Write answer the judge accepted as another way stays to be seen.
   */
  function solve(passed: boolean, another: boolean): void {
    const solved = sentenceView(sentence, { mark: true });
    if (passed) solved.classList.add('is-right');
    english.className = 'english';
    english.before(solved);
    for (const node of [...german, actions, keys, ...(notice ? [notice] : [])]) node.remove();
    if (fill) return;
    const field = fields[0]!;
    if (!another) return field.remove();
    field.readOnly = true;
    field.classList.add('is-right');
  }

  /** The code check said no to a Write answer: the judge may still say yes. The card waits. */
  async function consult(verdict: Verdict): Promise<void> {
    waiting = true;
    for (const field of fields) field.readOnly = true;
    check.disabled = true;
    reveal.disabled = true;
    result.replaceChildren(h('p', { class: 'note', role: 'status' }, TEXT.checking));
    settle(verdict, await askJudge({ en: sentence.en, ref: sentence.de, answer: fields[0]!.value.trim() }));
  }

  const form = h(
    'form',
    {
      novalidate: true,
      onsubmit: (event) => {
        event.preventDefault();
        if (answered || waiting) return;
        const empty = fields.find((f) => !f.value.trim());
        if (empty) return empty.focus();
        // Write may be given with the other article of a noun said with either; a gap has one answer.
        const verdicts = expected.map((want, n) => checkSentence({ de: want, also: fill ? undefined : sentence.also }, fields[n]!.value, { ignoreCommas: !fill }));
        const verdict = { correct: verdicts.every((v) => v.correct), exact: verdicts.every((v) => v.exact), as: fill ? undefined : verdicts[0]!.as };
        if (fill || verdict.correct) settle(verdict);
        else void consult(verdict);
      },
    },
    ...(fill ? [...german, english] : [english, ...fields]),
    ...(notice ? [notice] : []),
    keys,
    actions,
  );
  return { element: cardShell(card, title, [form], result), focus: fields[0]! };
}
