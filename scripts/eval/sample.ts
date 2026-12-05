// The 20 words of part 2: chosen by a fixed seed from Kapitel 1, spread over the types, one verb at least separable.
import type { Word } from '../../src/content/types.ts';
import { rng, shuffle } from '../../src/engine/random.ts';

export const SEED = 20261205;
const QUOTA = { noun: 8, verb: 5, 'adjective-adverb': 4, phrase: 3 } as const;

export function pickWords(bank: readonly Word[], seed = SEED): Word[] {
  const random = rng(seed);
  const chapter = bank.filter((w) => w.chapter === 1);
  return (Object.keys(QUOTA) as (keyof typeof QUOTA)[]).flatMap((type) => {
    let pool = shuffle(chapter.filter((w) => w.type === type), random);
    if (type === 'verb') {
      const separable = pool.find((w) => w.type === 'verb' && w.prefix)!;
      pool = [separable, ...pool.filter((w) => w !== separable)];
    }
    return pool.slice(0, QUOTA[type]);
  });
}
