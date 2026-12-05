/** The simple past of sein and haben (round W-9): the data names the form, the table comes from code. */
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { ChapterFile, Verb, Word } from '../../src/content/types.ts';
import { PERSONS, pastTable } from '../../src/grammar/verbs.ts';

const folder = new URL('../../content/a1/', import.meta.url);
const bank: Word[] = readdirSync(folder)
  .filter((name) => name.endsWith('.json'))
  .sort()
  .flatMap((name) => (JSON.parse(readFileSync(new URL(name, folder), 'utf8')) as ChapterFile).words);
const forms = (past: string) => PERSONS.map((p) => pastTable(past)[p.key]);

describe('the simple past', () => {
  it('of sein', () => {
    expect(forms('war')).toEqual(['war', 'warst', 'war', 'waren', 'wart', 'waren']);
  });

  it('of haben', () => {
    expect(forms('hatte')).toEqual(['hatte', 'hattest', 'hatte', 'hatten', 'hattet', 'hatten']);
  });

  it('is not guessed for a form that would need an e more (du standest)', () => {
    expect(() => pastTable('stand')).toThrow(/stand/);
    expect(() => pastTable('las')).toThrow(/las/);
  });

  it('is given for sein and haben and no other verb', () => {
    const marked = bank.filter((w): w is Verb => w.type === 'verb' && w.simplePast !== undefined);
    expect(marked.map((w) => `${w.lemma} ${w.simplePast}`)).toEqual(['sein war', 'haben hatte']);
  });
});
