import { h } from './dom.ts';
import { header } from './header.ts';
import { TEXT } from './text.ts';

export const COUNTS = [5, 10, 20] as const;

export function choose(start: (count: number) => Promise<void>): HTMLElement[] {
  const options = COUNTS.map((count) =>
    h(
      'label',
      { class: 'choice' },
      h('input', { type: 'radio', name: 'count', value: String(count), checked: count === 10 }),
      h('span', {}, String(count)),
    ),
  );
  const submit = h('button', { type: 'submit', class: 'primary big' }, TEXT.start);
  const failed = h('p', { class: 'note', role: 'alert' });
  const form = h(
    'form',
    {
      onsubmit: (event) => {
        event.preventDefault();
        // One press, one session: the words may take a moment to arrive.
        submit.disabled = true;
        failed.textContent = '';
        start(Number(new FormData(form).get('count'))).catch(() => {
          submit.disabled = false;
          failed.textContent = TEXT.loadFailed;
        });
      },
    },
    h('fieldset', {}, h('legend', {}, h('h1', { tabindex: '-1' }, TEXT.chooseTitle)), h('div', { class: 'choices' }, ...options)),
    submit,
    failed,
  );
  return [header(), h('main', { class: 'choose' }, form)];
}
