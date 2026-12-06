import type { Index } from './path.ts';
import type { ChapterFile, Noun, Sentence, Word } from './types.ts';

/** One file for each chapter, fetched only when a session or the typing page needs the words: the first page holds none. */
const files = import.meta.glob<ChapterFile>('../../content/a1/*.json', { import: 'default' });

export interface Bank {
  words: readonly Word[];
  sentences: readonly Sentence[];
}

const byId = new Map<string, Word>();
const nouns = new Map<string, Noun>();

function keep(words: readonly Word[]): void {
  for (const word of words) {
    byId.set(word.id, word);
    if (word.type === 'noun') nouns.set(word.lemma, word);
  }
}

/** Each chapter file is fetched once and kept. A failure is forgotten, so a later call asks again. */
const chapters = new Map<string, Promise<ChapterFile>>();
function chapter(path: string): Promise<ChapterFile> {
  let loading = chapters.get(path);
  if (!loading) {
    loading = files[path]!().then((file) => (keep(file.words), file));
    chapters.set(path, loading);
    loading.catch(() => chapters.delete(path));
  }
  return loading;
}

const pathOf = (number: number) => `../../content/a1/k${String(number).padStart(2, '0')}.json`;
const bankOf = (loaded: readonly ChapterFile[]): Bank => {
  const words = loaded.flatMap((file) => file.words);
  return { words, sentences: words.flatMap((word) => word.sentences) };
};

/** Every chapter. */
export async function loadBank(): Promise<Bank> {
  return bankOf(await Promise.all(Object.keys(files).sort().map(chapter)));
}

/** Only these chapters, by number: a session in one chapter fetches that file and no other. */
export async function loadChapters(numbers: readonly number[]): Promise<Bank> {
  return bankOf(await Promise.all([...new Set(numbers)].sort((a, b) => a - b).map((n) => chapter(pathOf(n)))));
}

/** Kapitel 1 alone, for the sentence on the home page, so that the first page stays light. */
export async function loadFirstChapter(): Promise<readonly Word[]> {
  return (await chapter(pathOf(1))).words;
}

/** Which words each chapter holds, in order: a small file of its own. */
let index: Promise<Index> | null = null;
export function loadIndex(): Promise<Index> {
  index ??= import('../../content/a1-index.json').then((module) => module.default as Index);
  index.catch(() => (index = null));
  return index;
}

/** Every word of the bank in lower case, for telling a slip from another word. Fetched only when a slip is seen. */
let forms: Promise<ReadonlySet<string>> | null = null;
export function loadForms(): Promise<ReadonlySet<string>> {
  forms ??= import('../../content/a1-forms.json').then((module) => new Set(module.default as string[]));
  forms.catch(() => (forms = null));
  return forms;
}

/** The noun of this lemma, if a chapter that has arrived teaches it. */
export const nounByLemma = (lemma: string): Noun | undefined => nouns.get(lemma);

/** Whether a chapter that has arrived holds this word. */
export const hasWord = (id: string): boolean => byId.has(id);

/** A word of the loaded bank: a session or its summary exists only after `loadBank`. */
export function wordById(id: string): Word {
  const word = byId.get(id);
  if (!word) throw new Error(`no word "${id}"`);
  return word;
}
