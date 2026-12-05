import { describe, expect, it } from 'vitest';
import { CHECKER, FRESH, freshFor, freshHash, MEN, NAMES, WOMEN, parseCheck, parseWritten, usable, WRITER, writerRequest } from '../../server/ai/fresh.ts';
import type { ChatRequest } from '../../server/ai/groq.ts';
import { checkFreshSentence, sentenceKey } from '../../src/content/check.ts';
import type { Sentence, Verb, Word } from '../../src/content/types.ts';
import { loadSpelling } from '../../scripts/spelling.ts';

const spelling = loadSpelling();

const token = (text: string, lemma: string, gloss = 'gloss') => ({ text, lemma, gloss });

const bankSentence: Sentence = {
  de: 'Der Koffer ist schwer.', en: 'The suitcase is heavy.', target: 1,
  tokens: [token('Der', 'der/die/das'), token('Koffer', 'Koffer'), token('ist', 'sein'), token('schwer.', 'schwer')],
};
const koffer: Word = {
  id: 'koffer', chapter: 1, type: 'noun', lemma: 'Koffer', en: 'suitcase', article: 'der', plural: 'Koffer',
  sentences: [bankSentence, bankSentence],
};
const aufstehen: Verb = {
  id: 'aufstehen', chapter: 1, type: 'verb', lemma: 'aufstehen', en: 'to get up',
  infinitive: 'aufstehen', prefix: 'auf', auxiliary: 'ist', participle: 'aufgestanden', erForm: 'steht auf', sentences: [],
};

/** What the writer sends back: every field present, targetPrefix -1 when there is none. */
const written = (de: string, lemmas: string[], target: number, targetPrefix = -1) => ({
  de, en: 'English.', target, targetPrefix,
  tokens: de.split(' ').map((text, i) => token(text, lemmas[i]!)),
});
const fine = written('Mein Koffer ist neu.', ['mein', 'Koffer', 'sein', 'neu'], 1);
const second = written('Anna sucht den Koffer.', ['Anna', 'suchen', 'der/die/das', 'Koffer'], 3);
const reply = (...sentences: unknown[]) => JSON.stringify({ sentences });

describe('fresh sentences: reading the writer', () => {
  it('reads a good answer and drops the empty prefix index', () => {
    const result = parseWritten(reply(fine, second));
    expect(result).toMatchObject({ ok: true });
    if (!result.ok) return;
    expect(result.sentences).toHaveLength(2);
    expect(result.sentences[0]).not.toHaveProperty('targetPrefix');
    const separated = parseWritten(reply(written('Ich stehe früh auf.', ['ich', 'aufstehen', 'früh', 'aufstehen'], 1, 3), second));
    expect(separated.ok && separated.sentences[0]).toMatchObject({ targetPrefix: 3 });
  });

  it('refuses a broken answer', () => {
    for (const content of [null, '', 'Here are two sentences:', '{"sentences":', '[]', 'null']) {
      expect(parseWritten(content), String(content)).toMatchObject({ ok: false });
    }
  });

  it('refuses an answer without two sentences', () => {
    for (const content of ['{}', '{"sentences":"none"}', reply(fine), reply(fine, second, fine), reply(fine, 'second')]) {
      expect(parseWritten(content), content).toMatchObject({ ok: false });
    }
  });

  it('leaves missing fields of a sentence for the code checks to name', () => {
    const noEnglish = { ...fine, en: undefined };
    const result = parseWritten(reply(noEnglish, { de: 'Der Koffer.' }));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(checkFreshSentence(koffer, result.sentences[0], spelling, new Set()).join()).toMatch(/English/);
    expect(checkFreshSentence(koffer, result.sentences[1], spelling, new Set()).join()).toMatch(/tokens/);
  });
});

describe('fresh sentences: reading the checker', () => {
  it('reads a verdict and its reason', () => {
    expect(parseCheck('{"verdict":"pass","reason":"Correct and natural."}')).toEqual({ verdict: 'pass', reason: 'Correct and natural.' });
    expect(parseCheck('{"verdict":"fail","reason":"Wrong article."}')).toMatchObject({ verdict: 'fail' });
  });

  it('marks broken answers and missing fields as broken', () => {
    for (const content of [null, 'pass', '{}', '{"verdict":"pass"}', '{"verdict":"yes","reason":"x"}', '{"reason":"x"}']) {
      expect(parseCheck(content), String(content)).toMatchObject({ verdict: 'broken' });
    }
  });
});

describe('fresh sentences: the code checks', () => {
  const problems = (word: Word, sentence: unknown, taken = new Set<string>()) => checkFreshSentence(word, sentence, spelling, taken).join('\n');
  const good = { ...fine, targetPrefix: undefined };

  it('passes a good sentence', () => {
    expect(problems(koffer, good)).toBe('');
  });

  it('holds a fresh sentence to the rules of the bank', () => {
    expect(problems(koffer, null)).toMatch(/tokens/);
    expect(problems(koffer, { ...good, tokens: good.tokens.map((t) => ({ ...t, gloss: '' })) })).toMatch(/gloss/);
    expect(problems(koffer, { ...good, target: 2 })).toMatch(/target token's lemma/);
    expect(problems(koffer, { ...good, target: 9 })).toMatch(/outside/);
    expect(problems(koffer, { ...good, de: 'Mein Koffer ist sehr neu.' })).toMatch(/joined/);
    expect(problems(koffer, { ...written('Mein Koffer ist heute wirklich sehr sehr sehr neu.', Array(9).fill('Koffer') as string[], 1), targetPrefix: undefined })).toMatch(/8 words/);
    expect(problems(koffer, { ...written('Mein Koffer ist nöj.', ['mein', 'Koffer', 'sein', 'neu'], 1), targetPrefix: undefined })).toMatch(/spelling/);
    expect(problems(koffer, { ...written('Mein Koffer kostet 9.', ['mein', 'Koffer', 'kosten', '9'], 1), targetPrefix: undefined })).toMatch(/character/);
  });

  it('refuses a sentence that is already taken', () => {
    expect(problems(koffer, bankSentence, new Set([sentenceKey(bankSentence)]))).toMatch(/identical/);
    const shouted = { ...bankSentence, de: 'Der Koffer ist schwer!', tokens: [...bankSentence.tokens.slice(0, 3), token('schwer!', 'schwer')] };
    expect(problems(koffer, shouted, new Set([sentenceKey(bankSentence)]))).toMatch(/identical/);
  });

  it('wants a separated prefix marked', () => {
    const sentence = written('Ich stehe früh auf.', ['ich', 'aufstehen', 'früh', 'aufstehen'], 1, 3);
    expect(problems(aufstehen, sentence)).toBe('');
    expect(problems(aufstehen, { ...sentence, targetPrefix: undefined })).toMatch(/prefix/);
  });

  const withEnglish = (en: string, gloss = 'gloss') => ({ ...good, en, tokens: good.tokens.map((t) => ({ ...t, gloss })) });

  it('allows "(female)" only where the word’s own English has it', () => {
    expect(problems(koffer, withEnglish('My suitcase (female) is new.'))).toMatch(/\(female\)/);
    expect(problems(koffer, withEnglish('My suitcase is new.', 'suitcase (Female)'))).toMatch(/\(female\)/);
    expect(problems({ ...koffer, en: 'suitcase (female)' }, withEnglish('My suitcase (female) is new.'))).toBe('');
  });

  it('refuses a comma before a subordinating word', () => {
    for (const word of ['dass', 'weil', 'wenn', 'ob', 'welche', 'welcher', 'welches', 'welchen', 'welchem', 'wie', 'was', 'wo', 'Wo']) {
      const sentence = written(`Anna fragt, ${word} er kommt.`, ['Anna', 'fragen', 'x', 'er', 'Koffer'], 4);
      expect(problems(koffer, { ...sentence, targetPrefix: undefined }), word).toMatch(/subordinate/);
    }
    // A comma before another word, and a question that starts with one of them, are main clauses.
    for (const de of ['Nein, wir kommen.', 'Ja, woher kommst du?', 'Wo ist der Koffer?']) {
      const sentence = written(de, de.split(' ').map(() => 'Koffer'), 0);
      expect(problems(koffer, { ...sentence, targetPrefix: undefined }), de).not.toMatch(/subordinate/);
    }
  });

  it('knows every name the writer is offered', () => {
    expect(NAMES).toEqual([...WOMEN, ...MEN]);
    for (const name of NAMES) for (const part of name.split(' ')) expect(spelling.allow.has(part) || spelling.correct(part), part).toBe(true);
  });
});

describe('fresh sentences: usable only with both', () => {
  const pass = { verdict: 'pass', reason: 'ok' } as const;

  it('needs the code checks and the grammar check', () => {
    expect(usable([], pass)).toBe(true);
    expect(usable(['spelling'], pass)).toBe(false);
    expect(usable([], { verdict: 'fail', reason: 'no' })).toBe(false);
    expect(usable([], { verdict: 'broken', problem: 'not JSON' })).toBe(false);
  });

  /** A stand-in model: the writer sends the given sentences, the checker fails sentences that mention Anna. */
  const standIn = (sentences: string) => {
    const asked: ChatRequest[] = [];
    const ask = async (request: ChatRequest) => {
      asked.push(request);
      if (request.system === WRITER.instructions) return { content: sentences, tokens: 1 };
      const bad = request.user.includes('Anna');
      return { content: JSON.stringify({ verdict: bad ? 'fail' : 'pass', reason: 'r' }), tokens: 1 };
    };
    return { ask, asked };
  };

  it('writes, checks each sentence, and says which would be shown', async () => {
    const { ask, asked } = standIn(reply(fine, second));
    const result = await freshFor('m', koffer, ask, spelling, new Set());
    expect(result.sentences.map((s) => s.usable)).toEqual([true, false]);
    expect(asked.map((r) => r.system)).toEqual([WRITER.instructions, CHECKER.instructions, CHECKER.instructions]);
    expect(JSON.parse(asked[1]!.user)).toEqual({ german: fine.de, english: fine.en });
  });

  it('does not show a repeat of the bank sentence or of the first new one, though the checker passes it', async () => {
    const repeat = { ...bankSentence, targetPrefix: -1 };
    const taken = new Set([sentenceKey(bankSentence)]);
    expect((await freshFor('m', koffer, standIn(reply(repeat, fine)).ask, spelling, taken)).sentences.map((s) => s.usable)).toEqual([false, true]);
    expect((await freshFor('m', koffer, standIn(reply(fine, fine)).ask, spelling, new Set())).sentences.map((s) => s.usable)).toEqual([true, false]);
    expect(taken.size).toBe(1);
  });

  it('returns no sentence when the writer is broken, and asks no check', async () => {
    const { ask, asked } = standIn('no');
    const result = await freshFor('m', koffer, ask, spelling, new Set());
    expect(result).toMatchObject({ sentences: [], problem: expect.any(String) });
    expect(asked).toHaveLength(1);
  });
});

describe('fresh sentences: what the writer is told', () => {
  it('gives the word, its grammar facts from code and the bank sentences', () => {
    const noun = JSON.parse(writerRequest('m', koffer).user);
    expect(noun.word).toEqual({ lemma: 'Koffer', type: 'noun', english: 'suitcase', article: 'der', plural: 'Koffer' });
    expect(noun.doNotRepeat).toEqual([bankSentence.de, bankSentence.de]);
    const verb = JSON.parse(writerRequest('m', aufstehen).user).word;
    expect(verb).toMatchObject({ separablePrefix: 'auf', perfect: 'ist aufgestanden', presentTense: { du: 'stehst auf' } });
  });

  it('is at version 2 with the stricter rules of the retry', () => {
    expect(FRESH.version).toBe('2');
    for (const text of [WRITER.instructions, CHECKER.instructions]) {
      for (const part of [/\(female\)/, /never for things, places or languages|a thing, a place or a language/i, /Anna ist meine Partnerin/, /kein Brot mehr/, /main clause/i]) {
        expect(text).toMatch(part);
      }
      for (const name of NAMES) expect(text).toContain(name);
    }
    expect(CHECKER.instructions).toMatch(/word by word/i);
    expect(CHECKER.instructions).toMatch(/whenever you are not sure/i);
    expect(WRITER.instructions).toMatch(/"Ja,", "wir", "kaufen", "heute", "Brot\."/);
    // The hash of the failed first test: version 2 must not be it.
    expect(freshHash).not.toBe('beb71d5b930d');
  });

  it('states the rules and has one hash over both texts', () => {
    for (const part of [/8 words/, /present tense/i, /main clause/i, /invented/i, /\(formal\)/, /targetPrefix/]) expect(WRITER.instructions).toMatch(part);
    expect(CHECKER.instructions).toMatch(/natural/);
    expect(freshHash).toMatch(/^[0-9a-f]{12}$/);
  });
});
