import { loadBank } from '../content/load.ts';
import type { Sentence } from '../content/types.ts';
import { shuffle, type Random } from '../engine/random.ts';
import { matchTyping } from '../typing/match.ts';
import { button, h, svg } from './dom.ts';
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

  const setup = () => {
    stage.replaceChildren(
      h('h1', { tabindex: '-1' }, TEXT.typingTitle),
      h('p', { class: 'lead' }, TEXT.typingLine),
      h('div', { class: 'actions' }, button(TEXT.oneMinute, { class: 'primary', onclick: () => run(1) }), button(TEXT.twoMinutes, { class: 'primary', onclick: () => run(2) })),
    );
  };

  const run = (minutes: number) => {
    // Empty until the sentences arrive; the field takes the focus at once, so a phone opens its keyboard on the tap.
    let queue: readonly Sentence[] = [];
    const typed: Sentence[] = [];
    let position = 0;
    let deadline: number | undefined;
    const current = () => queue[position % queue.length]!;
    const upcoming = () => queue[(position + 1) % queue.length]!;

    const time = h('p', { class: 'timer', role: 'timer', 'aria-label': TEXT.timeLeft }, clock(minutes * 60_000));
    // The ring empties as the time runs; the time itself is written inside it.
    const circle = (name: string) => svg('circle', { class: name, cx: '40', cy: '40', r: '36', pathLength: '100' });
    const ring = h('div', { class: 'clock' }, svg('svg', { viewBox: '0 0 80 80', 'aria-hidden': 'true', focusable: 'false' }, circle('track'), circle('left')), time);
    const letters = h('p', { class: 'letters', lang: 'de', 'aria-hidden': 'true' });
    const spoken = h('p', { class: 'visually-hidden', lang: 'de', id: 'typing-target', 'aria-live': 'polite' });
    const english = h('p', { class: 'english', id: 'typing-english' });
    const next = h('p', { class: 'upcoming' });
    const note = h('p', { class: 'note', role: 'status' }, TEXT.clockHint);
    const field = h('input', { ...PLAIN_TYPING, class: 'typing-field', 'aria-label': TEXT.typeLabel, 'aria-describedby': 'typing-target typing-english', enterkeyhint: 'next' });

    const paint = () => {
      const state = matchTyping(current().de, field.value);
      const words: HTMLElement[] = [];
      let word = h('span', { class: 'word' });
      const flush = () => {
        if (word.childNodes.length) words.push(word);
        word = h('span', { class: 'word' });
      };
      [...current().de].forEach((letter, i) => {
        const span = h('span', { class: `letter ${state.states[i]}${i === state.caret ? ' caret' : ''}` }, letter);
        if (letter === ' ') {
          flush();
          words.push(span);
        } else word.append(span);
      });
      flush();
      letters.replaceChildren(...words, ...(state.done ? [h('span', { class: 'letter caret' }, ' ')] : []));
      if (deadline !== undefined) note.textContent = state.done ? TEXT.sentenceDone : '';
    };

    const load = () => {
      spoken.textContent = current().de;
      english.textContent = current().en;
      next.replaceChildren(h('span', { class: 'visually-hidden' }, `${TEXT.nextSentence} `), h('span', { lang: 'de' }, upcoming().de));
      paint();
    };

    const advance = (carried = '') => {
      typed.push(current());
      position += 1;
      field.value = carried;
      load();
    };

    const end = () => {
      stop();
      if (matchTyping(current().de, field.value).done) typed.push(current());
      finish(typed);
    };
    const over = () => deadline !== undefined && Date.now() >= deadline;

    const tick = () => {
      if (over()) return end();
      const left = deadline! - Date.now();
      time.textContent = clock(left);
      ring.style.setProperty('--gone', String(100 * (1 - left / (minutes * 60_000))));
    };

    field.addEventListener('input', () => {
      if (!queue.length) return;
      if (over()) return end();
      if (deadline === undefined) {
        if (!field.value) return;
        deadline = Date.now() + minutes * 60_000;
        timer = window.setInterval(tick, 200);
      }
      const state = matchTyping(current().de, field.value);
      if (state.done && field.value.length > state.used) {
        const rest = field.value.slice(state.used);
        if (rest.startsWith(' ')) return advance(rest.slice(1));
        field.value = field.value.slice(0, state.used);
      }
      paint();
    });
    field.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        if (!event.repeat && queue.length && matchTyping(current().de, field.value).done) advance();
      }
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
      ({ sentences }) => {
        // The learner may have left meanwhile.
        if (!field.isConnected) return;
        queue = shuffle(sentences, random);
        load();
        if (field.value) field.dispatchEvent(new Event('input'));
      },
      () => (note.textContent = TEXT.loadFailed),
    );
  };

  const finish = (typed: Sentence[]) => {
    const title = h('h1', { tabindex: '-1' }, TEXT.timesUp);
    stage.replaceChildren(
      title,
      h('h2', {}, TEXT.typedTitle),
      typed.length
        ? h('ol', { class: 'typed-list' }, ...typed.map((s) => h('li', { class: 'tile' }, sentenceView(s), h('p', { class: 'english' }, s.en))))
        : h('p', {}, TEXT.typedNone),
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
