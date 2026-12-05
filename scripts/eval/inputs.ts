// What the Day-0 test is run on: the reviewer's judge cases and the bank.
import { readdirSync, readFileSync } from 'node:fs';
import type { ChapterFile, Word } from '../../src/content/types.ts';

export interface JudgeCase {
  id: string;
  en: string;
  ref: string;
  answer: string;
  expect: 'correct' | 'wrong';
  why: string;
}

const root = new URL('../../', import.meta.url);
const read = (path: string) => JSON.parse(readFileSync(new URL(path, root), 'utf8'));

export const loadCases = (): JudgeCase[] => read('docs/ai-eval/judge-cases.json').cases;

export const loadBank = (): Word[] =>
  readdirSync(new URL('content/a1/', root))
    .filter((name) => name.endsWith('.json'))
    .sort()
    .flatMap((name) => (read(`content/a1/${name}`) as ChapterFile).words);
