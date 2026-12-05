import { type Chip } from '../content/article.ts';
import { h } from './dom.ts';

/** The article in its colour; split in two for a noun said with either. It reads "die" or "der/das", as written. */
export function articleChip(chips: readonly Chip[]): HTMLElement {
  const halves = chips.flatMap((chip, i) => [
    ...(i > 0 ? [h('span', { class: 'visually-hidden' }, '/')] : []),
    h('span', { class: 'half', 'data-colour': chip.colour }, chip.article),
  ]);
  return h('span', { class: 'chip', lang: 'de' }, ...halves);
}
