/** The colours of the look (round W-11): every pair the page uses, in both themes, against WCAG AA. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PAIRS, ratio, themes } from '../colours.ts';

const source = (name: string) => readFileSync(new URL(`../../src/${name}`, import.meta.url), 'utf8');
const both = themes(source('tokens.css'));

describe('colours', () => {
  it('has the colours of the design, light and dark', () => {
    const named = ['paper', 'surface', 'ink', 'ink-soft', 'line', 'river', 'yolk', 'moss', 'ember'];
    expect(named.map((n) => both.light[n])).toEqual(['#F6F8FD', '#FFFFFF', '#14213D', '#4A5675', '#DCE2F0', '#2F5BEA', '#FFD23F', '#1F9D6B', '#E8772E']);
    expect([...named, 'der', 'die', 'das'].map((n) => both.dark[n])).toEqual(['#0E1530', '#16204A', '#EEF2FF', '#AAB4D4', '#26335F', '#7C9CFF', '#FFD23F', '#4CCB94', '#FF9F5A', '#7C9CFF', '#FF7AA5', '#4CCB94']);
    expect([both.light.der, both.light.die]).toEqual(['#2F5BEA', '#D6336C']);
  });

  it('names every colour in both themes', () => {
    expect(Object.keys(both.dark).sort()).toEqual(Object.keys(both.light).sort());
  });

  describe.each(['light', 'dark'] as const)('%s', (theme) => {
    it.each(PAIRS)('%s on %s, at least %s:1 (%s)', (front, back, least) => {
      expect(ratio(both[theme][front]!, both[theme][back]!)).toBeGreaterThanOrEqual(least);
    });
  });

  it('is written down in one file only', () => {
    const styles = source('styles.css');
    expect(styles.match(/#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/g) ?? []).toEqual([]);
    expect(styles).not.toMatch(/(?:color|background)\s*:\s*(?:white|black|red|green|blue|yellow|orange|grey|gray)\b/);
  });

  it('writes no label in capitals', () => {
    expect(source('styles.css')).not.toMatch(/text-transform\s*:\s*uppercase/);
  });
});
