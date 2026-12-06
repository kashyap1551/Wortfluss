import { loadBank } from '../content/load.ts';
import { progress } from '../device.ts';
import type { Random } from '../engine/random.ts';
import { matchTyping } from '../typing/match.ts';
import { TypingRun, type Line } from '../typing/run.ts';
import { button, h, svg } from './dom.ts';
import { wordFacts } from './facts.ts';
import { header } from './header.ts';
import { sentenceView } from './sentence.ts';
import { TEXT } from './text.ts';
import { PLAIN_TYPING, umlautKeys } from './umlauts.ts';

export interface Screen {
  nodes: HTMLElement[];
  leave(): void;
}

const clock = (ms: number) => {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};

export function typing(random: Random): Screen {
  const stage = h('main', { class: 'typing' });
  let timer: number | undefined;
  const stop = () => {
    window.clearInterval(timer);
    timer = undefined;
  };

  /** From this many words met on, the learner may type with those words only. */
  const ENOUGH = 20;

  const setup = () => {
    const mine = progress.met.size >= ENOUGH;
    const choice = (value: string, label: string) => h('label', { class: 'switch' }, h('input', { type: 'radio', name: 'from', value, checked: value === 'mine' }), h('span', {}, label));
    stage.replaceChildren(
      h('h1', { tabindex: '-1' }, TEXT.typingTitle),
      h('p', { class: 'lead' }, TEXT.typingLine),
      ...(mine ? [h('fieldset', { class: 'from' }, h('legend', {}, TEXT.typingFrom), choice('mine', TEXT.typingMine), choice('all', TEXT.typingAll))] : []),
      h('div', { class: 'actions' },
        button(TEXT.oneMinute, { class: 'primary', onclick: () => start(1, mine && stage.querySelector<HTMLInputElement>('input[name=from]:checked')?.value === 'mine') }),
        button(TEXT.twoMinutes, { class: 'primary', onclick: () => start(2, mine && stage.querySelector<HTMLInputElement>('input[name=from]:checked')?.value === 'mine') })),
    );
  };

  const start = (minutes: number, mineOnly: boolean) => {
    // Undefined until the words arrive; the field takes the focus at once, so a phone opens its keyboard on the tap.
    let run: TypingRun | undefined;
    let shown: Line | undefined;
    let announced: Line | null | undefined;

    const time = h('p', { class: 'timer', role: 'timer', 'aria-label': TEXT.timeLeft }, clock(minutes * 60_000));
    // The ring empties as the time runs; the time itself is written inside it.
    const circle = (name: string) => svg('circle', { class: name, cx: '40', cy: '40', r: '36', pathLength: '100' });
    const ring = h('div', { class: 'clock' }, svg('svg', { viewBox: '0 0 80 80', 'aria-hidden': 'true', focusable: 'false' }, circle('track'), circle('left')), time);
    const letters = h('p', { class: 'letters', lang: 'de', 'aria-hidden': 'true' });
    const spoken = h('p', { class: 'visually-hidden', lang: 'de', id: 'typing-target', 'aria-live': 'polite' });
    const english = h('p', { class: 'english', id: 'typing-english' });
    const next = h('p', { class: 'upcoming' });
    const note = h('p', { class: 'note', role: 'status' }, TEXT.clockHint);
    const field = h('input', { ...PLAIN_TYPING, class: 'typing-field', 'aria-label': TEXT.typeLabel, 'aria-describedby': 'typing-target typing-english', enterkeyhint: 'enter' });

    const paint = (line: Line) => {
      const state = matchTyping(line.de, field.value);
      const words: HTMLElement[] = [];
      let word = h('span', { class: 'word' });
      const flush = () => {
        if (word.childNodes.length) words.push(word);
        word = h('span', { class: 'word' });
      };
      [...line.de].forEach((letter, i) => {
        const span = h('span', { class: `letter ${state.states[i]}${i === state.caret ? ' caret' : ''}` }, letter);
        if (letter === ' ') {
          flush();
          words.push(span);
        } else word.append(span);
      });
      flush();
      letters.replaceChildren(...words);
    };

    /** The next sentence in small, until single words are due. */
    const preview = () => {
      const upcoming = run!.upcoming;
      if (upcoming === announced) return;
      announced = upcoming;
      next.replaceChildren(...(upcoming ? [h('span', { class: 'visually-hidden' }, `${TEXT.nextSentence} `), h('span', { lang: 'de' }, upcoming.de)] : []));
    };

    /** Brings the screen up to the run. A line or a note that has not changed is left alone, so that it is not announced twice. */
    const show = () => {
      if (!run) return;
      const line = run.current;
      if (line !== shown) {
        shown = line;
        spoken.textContent = line.de;
        english.textContent = line.en;
      }
      preview();
      const says = run.inWords ? TEXT.wordsStart : run.started ? '' : TEXT.clockHint;
      if (note.textContent !== says) note.textContent = says;
      paint(line);
    };

    const end = () => {
      stop();
      finish(run!);
    };

    const tick = () => {
      if (run!.over) return end();
      const left = run!.left;
      time.textContent = clock(left);
      ring.style.setProperty('--gone', String(100 * (1 - left / (minutes * 60_000))));
      preview();
    };

    field.addEventListener('input', () => {
      if (!run) return;
      if (run.over) return end();
      const kept = run.type(field.value);
      // Written only when a line was left behind, so a phone keyboard is not disturbed inside a line.
      if (kept !== field.value) field.value = kept;
      if (run.started) timer ??= window.setInterval(tick, 200);
      show();
    });
    field.addEventListener('keydown', (event) => {
      // The letters are coloured from the start of the line, so the cursor stays at the end.
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home'].includes(event.key)) event.preventDefault();
    });
    field.addEventListener('click', () => field.setSelectionRange(field.value.length, field.value.length));

    stage.replaceChildren(
      h('h1', { class: 'visually-hidden' }, TEXT.typingTitle),
      ring,
      h('div', { class: 'typing-box' }, letters, field),
      spoken,
      english,
      next,
      umlautKeys([field]),
      note,
    );
    field.focus();
    loadBank().then(
      (all) => {
        // The learner may have left meanwhile.
        if (!field.isConnected) return;
        // "My words": the sentences and the words of the words this browser has met.
        const words = mineOnly ? all.words.filter((word) => progress.has(word.id)) : all.words;
        run = new TypingRun({ words, sentences: words.flatMap((word) => word.sentences) }, random, minutes);
        show();
        if (field.value) field.dispatchEvent(new Event('input'));
      },
      () => (note.textContent = TEXT.loadFailed),
    );
  };

  const finish = ({ typedSentences, typedWords }: TypingRun) => {
    const title = h('h1', { tabindex: '-1' }, TEXT.timesUp);
    stage.replaceChildren(
      title,
      h('h2', {}, TEXT.typedTitle),
      typedSentences.length
        ? h('ol', { class: 'typed-list' }, ...typedSentences.map((s) => h('li', { class: 'tile' }, sentenceView(s), h('p', { class: 'english' }, s.en))))
        : h('p', {}, TEXT.typedNone),
      ...(typedWords.length
        ? [h('h2', {}, TEXT.typedWordsTitle), h('ul', { class: 'words' }, ...typedWords.map((word) => h('li', { class: 'tile', 'data-word': word.id }, ...wordFacts(word))))]
        : []),
      h('div', { class: 'actions' }, button(TEXT.typeAgain, { class: 'primary', onclick: () => { setup(); focusTitle(); } }), h('a', { class: 'button', href: '#/' }, TEXT.home)),
    );
    window.scrollTo(0, 0);
    // The heading takes the focus, so a key still being typed cannot press a button.
    title.focus();
  };

  const focusTitle = () => stage.querySelector('h1')?.focus();

  setup();
  return { nodes: [header(), stage], leave: stop };
}
