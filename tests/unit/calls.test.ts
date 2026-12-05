/** The reviewer's calls of round W-7 on the bank itself: möchten's past, and the nouns said with either article. */
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { checkSentence } from '../../src/engine/answer.ts';
import type { ChapterFile, Verb, Word } from '../../src/content/types.ts';
import { perfectLine } from '../../src/ui/facts.ts';

const folder = new URL('../../content/a1/', import.meta.url);
const bank: Word[] = readdirSync(folder)
  .filter((name) => name.endsWith('.json'))
  .flatMap((name) => (JSON.parse(readFileSync(new URL(name, folder), 'utf8')) as ChapterFile).words);
const word = (lemma: string) => bank.find((w) => w.lemma === lemma)!;
const read = (verb: Word) => perfectLine(verb as Verb).map((part) => (typeof part === 'string' ? part : part.de)).join('');

describe('the summary’s line on the perfect', () => {
  it('says that möchten has none, and which past to use', () => {
    expect(read(word('möchten'))).toBe('No perfect of its own. For the past, use wollte (from wollen).');
    expect(word('möchten')).toMatchObject({ auxiliary: null, participle: null });
    expect(perfectLine(word('möchten') as Verb).filter((part) => typeof part !== 'string')).toEqual([{ de: 'wollte' }, { de: 'wollen' }]);
  });

  it('stays as it was for every other verb', () => {
    expect(read(word('mögen'))).toBe('Perfect: hat gemocht');
    expect(read(word('bleiben'))).toBe('Perfect: ist geblieben');
    expect(bank.filter((w) => w.type === 'verb' && w.pastInstead).map((w) => w.lemma)).toEqual(['möchten']);
  });
});

describe('a noun said with either article', () => {
  it.each([
    ['Cola', 'Eine Cola, bitte.', 'Ein Cola, bitte.'],
    ['Joghurt', 'Der Joghurt schmeckt nach Banane.', 'Das Joghurt schmeckt nach Banane.'],
    ['Keks', 'Möchtest du einen Keks?', 'Möchtest du ein Keks?'],
    ['Sandwich', 'Ich esse ein Sandwich mit Käse.', 'Ich esse einen Sandwich mit Käse.'],
  ])('%s: the Write card counts both', (lemma, ours, other) => {
    const sentence = word(lemma).sentences[0]!;
    expect(sentence.de).toBe(ours);
    for (const typed of [ours, other]) expect(checkSentence(sentence, typed, { ignoreCommas: true }).correct, typed).toBe(true);
    expect(checkSentence(sentence, other.replace(lemma, 'Saft'), { ignoreCommas: true }).correct).toBe(false);
  });

  it('Verwandte: the Write card asks for the plural, where both are "die"', () => {
    const sentence = word('Verwandte').sentences[0]!;
    expect(sentence.tokens[sentence.target]!.text).toBe('Verwandten');
  });
});
