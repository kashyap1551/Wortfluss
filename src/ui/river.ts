import { h, svg } from './dom.ts';

/** A gentle wave, 600 wide and 24 high, stretched to the width it is given. */
const WAVE = `M0 12 Q15 5 30 12 ${Array.from({ length: 19 }, (_, i) => `T${(i + 2) * 30} 12`).join(' ')}`;

export interface River {
  element: HTMLElement;
  set(passed: number, total: number): void;
  /** The small celebration of a right answer. */
  ripple(): void;
}

/** The session's progress as a river that fills. The value is carried by a progress element; the wave only shows it. */
export function river(label: string): River {
  const progress = h('progress', { class: 'visually-hidden', 'aria-label': label });
  const layer = (name: string) =>
    svg('svg', { class: name, viewBox: '0 0 600 24', preserveAspectRatio: 'none', 'aria-hidden': 'true', focusable: 'false' }, svg('path', { d: WAVE }));
  const element = h('div', { class: 'river' }, progress, layer('bed'), layer('water'), layer('ripple'));
  return {
    element,
    set(passed, total) {
      progress.max = total;
      progress.value = passed;
      element.style.setProperty('--done', `${total ? (passed / total) * 100 : 0}%`);
      element.classList.remove('is-rippling');
    },
    ripple() {
      element.classList.add('is-rippling');
    },
  };
}
