import type { ChapterFile, Sentence, Word } from './types.ts';

const files = import.meta.glob<ChapterFile>('../../content/a1/*.json', { eager: true, import: 'default' });

export const WORDS: readonly Word[] = Object.keys(files)
  .sort()
  .flatMap((path) => files[path]!.words);

export const SENTENCES: readonly Sentence[] = WORDS.flatMap((word) => word.sentences);

const byId = new Map(WORDS.map((word) => [word.id, word]));

export function wordById(id: string): Word {
  const word = byId.get(id);
  if (!word) throw new Error(`no word "${id}"`);
  return word;
}
