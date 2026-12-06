// Writes the two small files the site reads before it needs a whole chapter (npm run content:index):
//   content/a1-index.json  which words each chapter holds, in the chapter's order (to find the next chapter to learn)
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

export function build(chapters: ChapterFile[]): { index: Record<string, string[]>; forms: string[] } {
  const sorted = [...chapters].sort((a, b) => a.chapter - b.chapter);
  return {
    index: Object.fromEntries(sorted.map((c) => [String(c.chapter), c.words.map((w) => w.id)])),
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
