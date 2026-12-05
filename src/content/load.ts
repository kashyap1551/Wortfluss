import type { ChapterFile, Noun, Sentence, Word } from './types.ts';

/** One file for each chapter, fetched only when a session or the typing page needs the words: the first page holds none. */
const files = import.meta.glob<ChapterFile>('../../content/a1/*.json', { import: 'default' });

export interface Bank {
  words: readonly Word[];
  sentences: readonly Sentence[];
}

let loading: Promise<Bank> | null = null;
const byId = new Map<string, Word>();
const nouns = new Map<string, Noun>();

function keep(words: readonly Word[]): void {
  for (const word of words) {
    byId.set(word.id, word);
    if (word.type === 'noun') nouns.set(word.lemma, word);
  }
}

async function fetchBank(): Promise<Bank> {
  const chapters = await Promise.all(Object.keys(files).sort().map((path) => files[path]!()));
  const words = chapters.flatMap((chapter) => chapter.words);
  keep(words);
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

/** Kapitel 1 alone, for the sentence on the home page, so that the first page stays light. */
export async function loadFirstChapter(): Promise<readonly Word[]> {
  const { words } = await files['../../content/a1/k01.json']!();
  keep(words);
  return words;
}

/** The noun of this lemma, if a chapter that has arrived teaches it. */
export const nounByLemma = (lemma: string): Noun | undefined => nouns.get(lemma);

/** A word of the loaded bank: a session or its summary exists only after `loadBank`. */
export function wordById(id: string): Word {
  const word = byId.get(id);
  if (!word) throw new Error(`no word "${id}"`);
  return word;
}
