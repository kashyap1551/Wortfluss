import type { ChapterFile, Sentence, Word } from './types.ts';

/** One file for each chapter, fetched only when a session or the typing page needs the words: the first page holds none. */
const files = import.meta.glob<ChapterFile>('../../content/a1/*.json', { import: 'default' });

export interface Bank {
  words: readonly Word[];
  sentences: readonly Sentence[];
}

let loading: Promise<Bank> | null = null;
const byId = new Map<string, Word>();

async function fetchBank(): Promise<Bank> {
  const chapters = await Promise.all(Object.keys(files).sort().map((path) => files[path]!()));
  const words = chapters.flatMap((chapter) => chapter.words);
  for (const word of words) byId.set(word.id, word);
  return { words, sentences: words.flatMap((word) => word.sentences) };
}

/** Every chapter, fetched once. A failure is forgotten, so a later call asks again. */
export function loadBank(): Promise<Bank> {
  loading ??= fetchBank().catch((error: unknown) => {
    loading = null;
    throw error;
  });
  return loading;
}

/** A word of the loaded bank: a session or its summary exists only after `loadBank`. */
export function wordById(id: string): Word {
  const word = byId.get(id);
  if (!word) throw new Error(`no word "${id}"`);
  return word;
}
