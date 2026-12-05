/** Reads the colour tokens of both themes and holds the pairs the page puts together. Used by the contrast test. */
export type Theme = Record<string, string>;

/** The colours of :root, and the same with those of the dark theme laid over them. */
export function themes(css: string): { light: Theme; dark: Theme } {
  const [light, dark] = css.split('@media (prefers-color-scheme: dark)');
  const read = (block: string): Theme =>
    Object.fromEntries([...block.matchAll(/--([a-z-]+):\s*(#[0-9a-fA-F]{6})\b/g)].map((m) => [m[1]!, m[2]!.toUpperCase()]));
  const base = read(light!);
  const over = read(dark ?? '');
  const missing = Object.keys(base).filter((name) => !(name in over) && !SAME.includes(name));
  if (missing.length) throw new Error(`no dark colour for ${missing.join(', ')}`);
  return { light: base, dark: { ...base, ...over } };
}

/** The highlighter and what is written on it are the same in both themes. */
const SAME = ['yolk', 'on-yolk'];

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

export function ratio(a: string, b: string): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high! + 0.05) / (low! + 0.05);
}

/** [what is seen, what it lies on, the least WCAG AA asks, where]. 4.5 for text, 3 for large text and for what must be seen to use the page. */
export const PAIRS: readonly [string, string, number, string][] = [
  ['ink', 'paper', 4.5, 'text on the page'],
  ['ink', 'surface', 4.5, 'text on a card'],
  ['ink', 'moss-tint', 4.5, 'the correct panel'],
  ['ink', 'ember-tint', 4.5, 'the not-quite panel'],
  ['ink', 'slot', 4.5, 'what is typed in a gap'],
  ['ink-soft', 'paper', 4.5, 'secondary text on the page'],
  ['ink-soft', 'surface', 4.5, 'secondary text on a card'],
  ['ink-soft', 'moss-tint', 4.5, 'secondary text on the correct panel'],
  ['ink-soft', 'ember-tint', 4.5, 'secondary text on the not-quite panel'],
  ['river', 'paper', 4.5, 'links on the page'],
  ['river', 'surface', 4.5, 'links on a card'],
  ['on-river', 'river', 4.5, 'primary button and chosen tile'],
  ['on-yolk', 'yolk', 4.5, 'the highlighted word'],
  ['on-yolk', 'moss', 4.5, 'the highlighted word, turned moss'],
  ['moss-ink', 'moss-tint', 4.5, '“Correct.”'],
  ['ember-ink', 'ember-tint', 4.5, '“Not quite.”'],
  ['ember-ink', 'surface', 4.5, '“Needed a second try”'],
  ['on-article', 'der', 4.5, 'the der chip'],
  ['on-article', 'die', 4.5, 'the die chip'],
  ['on-article', 'das', 4.5, 'the das chip'],
  ['on-article', 'ink-soft', 4.5, 'the plural chip'],
  ['edge', 'paper', 3, 'the border of a control on the page'],
  ['edge', 'surface', 3, 'the border of a field, the line under a gap, and a mark that is not typed (large type)'],
  ['edge', 'slot', 3, 'the line under a gap, on the slot'],
  ['river', 'line', 3, 'the filled river on the empty one'],
  ['ember-ink', 'paper', 3, 'the line under a wrong letter'],
  ['moss-ink', 'surface', 3, 'the border of a right answer'],
  ['focus-halo', 'paper', 3, 'the focus ring on the page'],
  ['focus-halo', 'surface', 3, 'the focus ring on a card'],
];
