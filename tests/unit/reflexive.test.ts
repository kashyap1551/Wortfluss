/** Verbs the course lists with "sich" (round W-8): the data marks them, and their forms carry the pronoun. */
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { ChapterFile, Verb, Word } from '../../src/content/types.ts';
import { conjugate, perfect, PERSONS } from '../../src/grammar/verbs.ts';
import { headword } from '../../src/content/text.ts';
import { perfectLine } from '../../src/ui/facts.ts';

const folder = new URL('../../content/a1/', import.meta.url);
const bank: Word[] = readdirSync(folder)
  .filter((name) => name.endsWith('.json'))
  .sort()
  .flatMap((name) => (JSON.parse(readFileSync(new URL(name, folder), 'utf8')) as ChapterFile).words);
const verb = (lemma: string) => bank.find((w) => w.lemma === lemma) as Verb;
const forms = (lemma: string) => {
  const table = conjugate(verb(lemma));
  return PERSONS.map((p) => table[p.key]);
};
const read = (lemma: string) => perfectLine(verb(lemma)).map((part) => (typeof part === 'string' ? part : part.de)).join('');

describe('a verb with sich', () => {
  it('carries the pronoun in every present form', () => {
    expect(forms('freuen')).toEqual(['freue mich', 'freust dich', 'freut sich', 'freuen uns', 'freut euch', 'freuen sich']);
  });

  it('puts the pronoun before a separable prefix', () => {
    expect(forms('hinlegen')).toEqual(['lege mich hin', 'legst dich hin', 'legt sich hin', 'legen uns hin', 'legt euch hin', 'legen sich hin']);
  });

  it('is named with sich, and has it in the perfect', () => {
    expect(headword(verb('freuen'))).toBe('sich freuen');
    expect(perfect(verb('freuen'))).toBe('hat sich gefreut');
    expect(read('hinlegen')).toBe('Perfect: hat sich hingelegt');
  });

  it('is exactly the verbs whose course row has sich', () => {
    expect(bank.filter((w) => w.type === 'verb' && w.reflexive).map((w) => w.lemma)).toEqual(['verabreden', 'hinlegen', 'freuen', 'melden', 'orientieren']);
  });

  it('is not made of a verb the course lists without sich, though a sentence uses it so', () => {
    for (const lemma of ['treffen', 'entschuldigen', 'anziehen']) {
      expect(headword(verb(lemma)), lemma).toBe(lemma);
      expect(conjugate(verb(lemma)).er, lemma).not.toMatch(/sich/);
    }
  });
});
