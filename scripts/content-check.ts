// npm run content:check: every chapter file against the content rules, spelling against dictionary-de (dev only).
import { readdirSync, readFileSync } from 'node:fs';
import dictionary from 'dictionary-de';
import nspell from 'nspell';
import { checkBank } from '../src/content/check.ts';
import type { ChapterFile } from '../src/content/types.ts';

const root = new URL('../content/', import.meta.url);
const read = (path: string) => JSON.parse(readFileSync(new URL(path, root), 'utf8'));

const files: ChapterFile[] = readdirSync(new URL('a1/', root))
  .filter((name) => name.endsWith('.json'))
  .sort()
  .map((name) => read(`a1/${name}`));

const allowed: { names: string[]; words: string[] } = read('spelling-allow.json');
// nspell lets a later entry of a word replace an earlier one, and dictionary-de lists "gut" or "lernen" a second time as a
// compound-only stem (flag o, ONLYINCOMPOUND). Hunspell never accepts those on their own, so they are left out.
const stems = Buffer.from(dictionary.dic)
  .toString('utf8')
  .split('\n')
  .filter((line) => !/^[^\s/]+\/\S*o/.test(line))
  .join('\n');
const german = nspell({ aff: Buffer.from(dictionary.aff), dic: Buffer.from(stems) });

const errors = checkBank(files, {
  correct: (word) => german.correct(word),
  allow: new Set([...allowed.names, ...allowed.words]),
});

if (errors.length) {
  console.error(errors.join('\n'));
  console.error(`${errors.length} content error(s)`);
  process.exit(1);
}
const words = files.flatMap((f) => f.words);
console.log(`content OK: ${files.length} chapter(s), ${words.length} words, ${words.flatMap((w) => w.sentences).length} sentences`);
