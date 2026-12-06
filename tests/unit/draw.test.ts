import { describe, expect, it } from 'vitest';
import { drawFromChapter, drawWords } from '../../src/engine/draw';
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

describe('drawing the words of a chapter', () => {
  const chapter = [{ id: 'a', partner: 'b' }, { id: 'b', partner: 'a' }, { id: 'c' }, { id: 'd' }, { id: 'e' }, { id: 'f' }];

  it('takes the words in the order of the chapter, leaving out those already met', () => {
    expect(drawFromChapter(chapter, new Set(), 3, rng(1))).toEqual(['a', 'c', 'd']);
    expect(drawFromChapter(chapter, new Set(['a', 'c']), 3, rng(1))).toEqual(['b', 'd', 'e']);
    expect(drawFromChapter(chapter, new Set(['a', 'b', 'c', 'd']), 5, rng(1))).toEqual(['e', 'f']);
  });

  it('takes the most used first when given the chapter in that order, leaving out those met, partners as before', () => {
    const order = ['f', 'e', 'b', 'a', 'd', 'c'];
    expect(drawFromChapter(chapter, new Set(), 3, rng(1), order)).toEqual(['f', 'e', 'b']);
    expect(drawFromChapter(chapter, new Set(['f']), 4, rng(1), order)).toEqual(['e', 'b', 'd', 'c']);
    // Words the order does not name come last, in the chapter's order.
    expect(drawFromChapter(chapter, new Set(), 4, rng(1), ['e'])).toEqual(['e', 'a', 'c', 'd']);
  });

  it('is the same whatever the seed, as it is in order', () => {
    expect(drawFromChapter(chapter, new Set(), 4, rng(1))).toEqual(drawFromChapter(chapter, new Set(), 4, rng(99)));
  });

  it('does not take a word and its partner in one session, and the partner comes next time', () => {
    const first = drawFromChapter(chapter, new Set(), 6, rng(1));
    expect(first).toEqual(['a', 'c', 'd', 'e', 'f']);
    expect(drawFromChapter(chapter, new Set(first), 6, rng(1))).toEqual(['b']);
  });

  it('draws from the whole chapter, in a random order, once every word has been met', () => {
    const met = new Set(chapter.map((w) => w.id));
    const drawn = drawFromChapter(chapter, met, 4, rng(5));
    expect(drawn).toHaveLength(4);
    expect(new Set(drawn).size).toBe(4);
    expect(drawFromChapter(chapter, met, 4, rng(5))).toEqual(drawn);
    expect(new Set(Array.from({ length: 30 }, (_, i) => drawFromChapter(chapter, met, 1, rng(i + 1))[0])).size).toBeGreaterThan(2);
  });
});
