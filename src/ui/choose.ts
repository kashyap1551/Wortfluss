import { loadIndex } from '../content/load.ts';
import { chaptersOf, defaultChapter } from '../content/path.ts';
import { progress, speaker } from '../device.ts';
import { h } from './dom.ts';
import { header } from './header.ts';
import { TEXT } from './text.ts';

export const COUNTS = [5, 10, 20] as const;

/** New words from one chapter, in its order, or random ones from all. */
export type From = number | 'mixed';
export interface Choice {
  count: number;
  from: From;
}

export function choose(start: (choice: Choice) => Promise<void>): HTMLElement[] {
  const options = COUNTS.map((count) =>
    h(
      'label',
      { class: 'choice' },
      h('input', { type: 'radio', name: 'count', value: String(count), checked: count === 10 }),
      h('span', {}, String(count)),
    ),
  );

  // Where the new words come from. Until the list of chapters has come, only "Mixed" is there, and Start waits.
  const from = h('select', { id: 'from', name: 'from' }, h('option', { value: 'mixed' }, TEXT.mixed));
  const submit = h('button', { type: 'submit', class: 'primary big', disabled: true }, TEXT.start);
  loadIndex().then(
    (index) => {
      const chosen = progress.saved ? defaultChapter(index, progress.met) : 'mixed';
      from.replaceChildren(
        ...chaptersOf(index).map((n) => h('option', { value: String(n), selected: n === chosen }, `${TEXT.kapitel} ${n}`)),
        h('option', { value: 'mixed', selected: chosen === 'mixed' }, TEXT.mixed),
      );
      submit.disabled = false;
    },
    () => (submit.disabled = false),
  );

  const aloud = h('input', { type: 'checkbox', role: 'switch', name: 'aloud', checked: progress.aloud, onchange: () => (progress.aloud = aloud.checked) });
  const reading = h('label', { class: 'switch' }, aloud, h('span', {}, TEXT.readAloud));
  reading.hidden = !speaker.available;
  speaker.onChange(() => (reading.hidden = !speaker.available));

  const failed = h('p', { class: 'note', role: 'alert' });
  const form = h(
    'form',
    {
      onsubmit: (event) => {
        event.preventDefault();
        // One press, one session: the words may take a moment to arrive.
        submit.disabled = true;
        failed.textContent = '';
        const data = new FormData(form);
        const where = String(data.get('from'));
        start({ count: Number(data.get('count')), from: where === 'mixed' ? 'mixed' : Number(where) }).catch(() => {
          submit.disabled = false;
          failed.textContent = TEXT.loadFailed;
        });
      },
    },
    h('fieldset', {}, h('legend', {}, h('h1', { tabindex: '-1' }, TEXT.chooseTitle)), h('div', { class: 'choices' }, ...options)),
    h('div', { class: 'field' }, h('label', { for: 'from' }, TEXT.from), from),
    reading,
    submit,
    failed,
  );
  return [header(), h('main', { class: 'choose' }, form)];
}
