// Writes the two small files the site reads before it needs a whole chapter (npm run content:index):
//   content/a1-index.json  which words each chapter holds, the most used first (to find the next chapter to learn, and
//                          the order of a chapter's new words: see `uses`)
//   content/a1-forms.json  every word of the bank in lower case (to tell a slip from another word)
// Both are made from content/a1/*.json; a unit test fails when they are out of date.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { ChapterFile, Word } from '../src/content/types.ts';

const folder = new URL('../content/a1/', import.meta.url);

const lettersOf = (text: string) => text.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '').toLocaleLowerCase('de-DE');

export function wordForms(word: Word): string[] {
  const own = [word.lemma, ...(word.type === 'noun' ? [word.plural ?? ''] : []), ...(word.type === 'verb' ? [word.infinitive, word.participle ?? '', word.erForm] : [])];
  const tokens = word.sentences.flatMap((s) => s.tokens.flatMap((t) => [t.text, t.lemma]));
  return [...own, ...tokens].flatMap((text) => text.split(/\s+/)).map(lettersOf).filter(Boolean);
}

/** What a token must read as to be a use of the word: its lemma, or one of the word's own forms. */
function ownForms(word: Word): Set<string> {
  const own = [word.lemma, ...(word.type === 'noun' ? [word.plural ?? ''] : []), ...(word.type === 'verb' ? [word.infinitive, word.participle ?? '', word.erForm] : [])];
  return new Set(own.map(lettersOf).filter(Boolean));
}

/**
 * How often each word is used in the whole bank: the tokens of every sentence (all chapters, both sentences of every
 * word) whose lemma or text is the word's lemma or one of its own forms (plural, infinitive, participle, er-form).
 * It is a count of our own content, no outside list. A token counts once for a word.
 */
export function uses(chapters: ChapterFile[]): Map<string, number> {
  const words = chapters.flatMap((c) => c.words);
  const counts = new Map(words.map((w) => [w.id, 0]));
  const mine = words.map((w) => [w.id, ownForms(w)] as const);
  for (const word of words) {
    for (const sentence of word.sentences) {
      for (const token of sentence.tokens) {
        const seen = new Set([lettersOf(token.lemma), lettersOf(token.text)]);
        for (const [id, forms] of mine) if ([...seen].some((form) => forms.has(form))) counts.set(id, counts.get(id)! + 1);
      }
    }
  }
  return counts;
}

/** A chapter's word ids, the most used first; words used as often keep the chapter's order. */
export function byUse(words: readonly Word[], counts: ReadonlyMap<string, number>): string[] {
  return words
    .map((word, place) => ({ id: word.id, place }))
    .sort((a, b) => counts.get(b.id)! - counts.get(a.id)! || a.place - b.place)
    .map((word) => word.id);
}

export function build(chapters: ChapterFile[]): { index: Record<string, string[]>; forms: string[] } {
  const sorted = [...chapters].sort((a, b) => a.chapter - b.chapter);
  const counts = uses(sorted);
  return {
    index: Object.fromEntries(sorted.map((c) => [String(c.chapter), byUse(c.words, counts)])),
    forms: [...new Set(sorted.flatMap((c) => c.words.flatMap(wordForms)))].sort(),
  };
}

export function readChapters(): ChapterFile[] {
  return readdirSync(folder)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name) => JSON.parse(readFileSync(new URL(name, folder), 'utf8')) as ChapterFile);
}

/** The files as written: one chapter or word to a line, so that a change shows in a diff. */
export function render(built: ReturnType<typeof build>): { index: string; forms: string } {
  const index = `{\n${Object.entries(built.index).map(([chapter, ids]) => `  "${chapter}": ${JSON.stringify(ids)}`).join(',\n')}\n}\n`;
  const forms = `[\n${built.forms.map((form) => `  ${JSON.stringify(form)}`).join(',\n')}\n]\n`;
  return { index, forms };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { index, forms } = render(build(readChapters()));
  writeFileSync(new URL('../content/a1-index.json', import.meta.url), index);
  writeFileSync(new URL('../content/a1-forms.json', import.meta.url), forms);
  console.log('content/a1-index.json and content/a1-forms.json written');
}
