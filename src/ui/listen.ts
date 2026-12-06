import { speaker } from '../device.ts';
import { h, svg } from './dom.ts';

const icon = () =>
  svg(
    'svg',
    { class: 'speaker', viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' },
    svg('path', { class: 'cone', d: 'M4 9.5v5h3.5l4.5 4v-13l-4.5 4z' }),
    svg('path', { d: 'M15.5 9a4 4 0 0 1 0 6' }),
    svg('path', { d: 'M18.2 6.5a8 8 0 0 1 0 11' }),
  );

/**
 * A speaker button that says `text()` in the device's own German voice. It is there only while the device has such a
 * voice, which may arrive late, and goes if it goes.
 */
export function listenButton(label: string, text: () => string): HTMLButtonElement {
  const button = h('button', { type: 'button', class: 'listen', 'aria-label': label, onclick: () => speaker.speak(text()) }, icon());
  button.hidden = !speaker.available;
  let attached = false;
  const leave = speaker.onChange(() => {
    button.hidden = !speaker.available;
    // A card that has gone is no longer told.
    if (button.isConnected) attached = true;
    else if (attached) leave();
  });
  return button;
}
