import { h } from './dom.ts';
import { TEXT } from './text.ts';

/** Keys for ä ö ü ß. Each puts its letter at the cursor of the field used last. */
export function umlautKeys(fields: readonly HTMLInputElement[]): HTMLElement {
  let active = fields[0]!;
  for (const field of fields) field.addEventListener('focus', () => (active = field));
  const keys = ['ä', 'ö', 'ü', 'ß'].map((letter) =>
    h(
      'button',
      {
        type: 'button',
        class: 'key',
        lang: 'de',
        // Keeps the field focused, so a phone keyboard stays open.
        onpointerdown: (event) => event.preventDefault(),
        onclick: () => {
          if (active.readOnly) return;
          active.focus();
          active.setRangeText(letter, active.selectionStart ?? active.value.length, active.selectionEnd ?? active.value.length, 'end');
          active.dispatchEvent(new Event('input', { bubbles: true }));
        },
      },
      letter,
    ),
  );
  return h('div', { class: 'keys', role: 'group', 'aria-label': TEXT.umlautsLabel }, ...keys);
}

/** Attributes that stop a phone from rewriting German as it is typed. */
export const PLAIN_TYPING = { type: 'text', lang: 'de', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false' } as const;
