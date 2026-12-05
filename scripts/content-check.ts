// npm run content:check: every chapter file against the content rules, spelling against dictionary-de (dev only).
import { readdirSync, readFileSync } from 'node:fs';
import { checkBank } from '../src/content/check.ts';
import type { ChapterFile } from '../src/content/types.ts';
import { loadSpelling } from './spelling.ts';

const root = new URL('../content/', import.meta.url);
const read = (path: string) => JSON.parse(readFileSync(new URL(path, root), 'utf8'));

const files: ChapterFile[] = readdirSync(new URL('a1/', root))
  .filter((name) => name.endsWith('.json'))
  .sort()
  .map((name) => read(`a1/${name}`));

const errors = checkBank(files, loadSpelling());

if (errors.length) {
  console.error(errors.join('\n'));
  console.error(`${errors.length} content error(s)`);
  process.exit(1);
}
const words = files.flatMap((f) => f.words);
console.log(`content OK: ${files.length} chapter(s), ${words.length} words, ${words.flatMap((w) => w.sentences).length} sentences`);
