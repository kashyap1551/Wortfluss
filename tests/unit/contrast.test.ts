import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('../../src/styles.css', import.meta.url), 'utf8');

function token(name: string): string {
  const hex = css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`))?.[1];
  if (!hex) throw new Error(`no colour --${name}`);
  return hex;
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function ratio(a: string, b: string): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high! + 0.05) / (low! + 0.05);
}

describe('colours', () => {
  it('keeps the chalkboard look', () => {
    expect([token('board'), token('chalk'), token('accent')].map((c) => c.toUpperCase())).toEqual(['#2B2E2E', '#F0EDE4', '#E8C468']);
  });

  it.each(['chalk', 'accent', 'dim', 'right', 'wrong'])('--%s text reads on the board (at least 4.5:1)', (name) => {
    expect(ratio(token(name), token('board'))).toBeGreaterThanOrEqual(4.5);
    expect(ratio(token(name), token('panel'))).toBeGreaterThanOrEqual(4.5);
  });

  it('control borders stand out from the board (at least 3:1)', () => {
    expect(ratio(token('edge'), token('board'))).toBeGreaterThanOrEqual(3);
  });

  it('dark text reads on the accent button', () => {
    expect(ratio(token('board'), token('accent'))).toBeGreaterThanOrEqual(4.5);
  });
});
