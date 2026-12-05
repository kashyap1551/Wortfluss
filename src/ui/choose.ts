import { h } from './dom.ts';
import { header } from './header.ts';
import { TEXT } from './text.ts';

export const COUNTS = [5, 10, 20] as const;

export function choose(start: (count: number) => void): HTMLElement[] {
  const options = COUNTS.map((count) =>
    h(
      'label',
      { class: 'choice' },
      h('input', { type: 'radio', name: 'count', value: String(count), checked: count === 10 }),
      h('span', {}, String(count)),
    ),
  );
  const form = h(
    'form',
    {
      onsubmit: (event) => {
        event.preventDefault();
        start(Number(new FormData(form).get('count')));
      },
    },
    h('fieldset', {}, h('legend', {}, h('h1', { tabindex: '-1' }, TEXT.chooseTitle)), h('div', { class: 'choices' }, ...options)),
    h('button', { type: 'submit', class: 'primary big' }, TEXT.start),
  );
  return [header(), h('main', {}, form)];
}
