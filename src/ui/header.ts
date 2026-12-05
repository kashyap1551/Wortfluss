import { h } from './dom.ts';
import { TEXT } from './text.ts';

export function header(...extra: Node[]): HTMLElement {
  return h('header', {}, h('a', { class: 'brand', href: '#/', lang: 'de' }, TEXT.appName), ...extra);
}
