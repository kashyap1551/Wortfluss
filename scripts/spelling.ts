// The spelling check of the content rules: dictionary-de (dev only) plus content/spelling-allow.json.
import { readFileSync } from 'node:fs';
import dictionary from 'dictionary-de';
import nspell from 'nspell';
import type { Spelling } from '../src/content/check.ts';

export function loadSpelling(): Spelling {
  const allowed: { names: string[]; words: string[] } = JSON.parse(readFileSync(new URL('../content/spelling-allow.json', import.meta.url), 'utf8'));
  // nspell lets a later entry of a word replace an earlier one, and dictionary-de lists "gut" or "lernen" a second time as a
  // compound-only stem (flag o, ONLYINCOMPOUND). Hunspell never accepts those on their own, so they are left out.
  const stems = Buffer.from(dictionary.dic)
    .toString('utf8')
    .split('\n')
    .filter((line) => !/^[^\s/]+\/\S*o/.test(line))
    .join('\n');
  const german = nspell({ aff: Buffer.from(dictionary.aff), dic: Buffer.from(stems) });
  return { correct: (word) => german.correct(word), allow: new Set([...allowed.names, ...allowed.words]) };
}
