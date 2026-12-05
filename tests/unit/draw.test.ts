import { describe, expect, it } from 'vitest';
import { drawWords } from '../../src/engine/draw';
import { rng } from '../../src/engine/random';

const bank = [
  { id: 'a', partner: 'b' },
  { id: 'b', partner: 'a' },
  { id: 'c', partner: 'd' },
  { id: 'd', partner: 'c' },
  { id: 'e' },
  { id: 'f' },
  { id: 'g' },
];

describe('drawing words', () => {
  it('never puts a word and its partner in one session', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const drawn = drawWords(bank, 5, rng(seed));
      expect(drawn).toHaveLength(5);
      expect(new Set(drawn).size).toBe(5);
      expect(drawn.includes('a') && drawn.includes('b')).toBe(false);
      expect(drawn.includes('c') && drawn.includes('d')).toBe(false);
    }
  });

  it('draws from the whole bank, and the same seed draws the same words', () => {
    const seen = new Set(Array.from({ length: 200 }, (_, i) => drawWords(bank, 3, rng(i + 1))).flat());
    expect(seen.size).toBe(bank.length);
    expect(drawWords(bank, 4, rng(9))).toEqual(drawWords(bank, 4, rng(9)));
  });

  it('returns what there is when the bank is too small', () => {
    expect(drawWords(bank, 20, rng(1))).toHaveLength(5);
  });
});
