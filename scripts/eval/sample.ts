// The 20 words of part 2: chosen by a fixed seed from Kapitel 1, spread over the types, one verb at least separable.
// The retry (W-3) takes a new seed and none of the words of the first test.
import type { Word } from '../../src/content/types.ts';
import { rng, shuffle } from '../../src/engine/random.ts';

const FIRST_SEED = 20261205;
export const SEED = 20261206;
const QUOTA = { noun: 8, verb: 5, 'adjective-adverb': 4, phrase: 3 } as const;

function draw(chapter: readonly Word[], seed: number): Word[] {
  const random = rng(seed);
  return (Object.keys(QUOTA) as (keyof typeof QUOTA)[]).flatMap((type) => {
    let pool = shuffle(chapter.filter((w) => w.type === type), random);
    if (type === 'verb') {
      const separable = pool.find((w) => w.type === 'verb' && w.prefix)!;
      pool = [separable, ...pool.filter((w) => w !== separable)];
    }
    return pool.slice(0, QUOTA[type]);
  });
}

const chapterOne = (bank: readonly Word[]) => bank.filter((w) => w.chapter === 1);

/** The words of the first Day-0 test, drawn as it drew them. */
export const firstSample = (bank: readonly Word[]): Word[] => draw(chapterOne(bank), FIRST_SEED);

export function pickWords(bank: readonly Word[]): Word[] {
  const used = new Set(firstSample(bank));
  return draw(chapterOne(bank).filter((w) => !used.has(w)), SEED);
}
