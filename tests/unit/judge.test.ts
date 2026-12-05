import { describe, expect, it, vi } from 'vitest';
import { decideByCode, isOneSentence, JUDGE, judge, judgeHash, judgeRequest, parseJudgement } from '../../server/ai/judge.ts';

const input = (answer: string) => ({ en: 'Is the flat big?', ref: 'Ist die Wohnung groß?', answer });

describe('judge: what code decides before asking', () => {
  it('does not ask about an empty answer', () => {
    for (const answer of ['', '   ', ' ?! ']) expect(decideByCode(input(answer))).toEqual({ verdict: 'wrong', by: 'code' });
  });

  it('accepts the bank sentence itself, ignoring case, spaces and punctuation', () => {
    for (const answer of ['Ist die Wohnung groß?', 'ist die wohnung groß', '  Ist  die Wohnung, groß!  ', 'Ist die Wohnung gross?']) {
      expect(decideByCode(input(answer)), answer).toEqual({ verdict: 'correct', by: 'code' });
    }
  });

  it('accepts ae, oe, ue for umlauts in one direction only', () => {
    expect(decideByCode({ en: '', ref: 'Ich möchte Tee.', answer: 'Ich moechte Tee' })).toMatchObject({ verdict: 'correct' });
    expect(decideByCode({ en: '', ref: 'Ich moechte Tee.', answer: 'Ich möchte Tee' })).toBeNull();
    expect(decideByCode({ en: '', ref: 'Ich möchte Tee.', answer: 'Ich mochte Tee' })).toBeNull();
  });

  it('leaves everything else to the model', () => {
    for (const answer of ['Die Wohnung ist groß.', 'Ist die Wohnung klein?', 'Ist die Wohnung']) expect(decideByCode(input(answer))).toBeNull();
  });

  it('calls nothing when code has decided', async () => {
    const ask = vi.fn();
    await expect(judge('m', input('ist die wohnung gross'), ask)).resolves.toEqual({ verdict: 'correct', by: 'code' });
    await expect(judge('m', input(''), ask)).resolves.toMatchObject({ verdict: 'wrong' });
    expect(ask).not.toHaveBeenCalled();
  });

  it('asks the model otherwise, with the three texts as JSON', async () => {
    const ask = vi.fn(async () => ({ content: '{"verdict":"correct","explanation":"","better":""}', tokens: 1 }));
    await expect(judge('m', input('Die Wohnung ist groß.'), ask)).resolves.toEqual({ verdict: 'correct', by: 'model' });
    expect(ask).toHaveBeenCalledWith(judgeRequest('m', input('Die Wohnung ist groß.')));
    expect(JSON.parse(judgeRequest('m', input('Die Wohnung ist groß.')).user)).toEqual({
      english: 'Is the flat big?', bankSentence: 'Ist die Wohnung groß?', learnerAnswer: 'Die Wohnung ist groß.',
    });
  });
});

describe('judge: reading the answer', () => {
  it('reads a good answer', () => {
    expect(parseJudgement('{"verdict":"correct","explanation":"","better":""}')).toEqual({ verdict: 'correct', by: 'model' });
    expect(parseJudgement('{"verdict":"correct"}')).toEqual({ verdict: 'correct', by: 'model' });
    expect(parseJudgement('{"verdict":"wrong","explanation":" Use einen here. ","better":"Ich habe einen Bruder."}')).toEqual({
      verdict: 'wrong', by: 'model', explanation: 'Use einen here.', better: 'Ich habe einen Bruder.',
    });
  });

  it('marks a broken answer as broken', () => {
    for (const content of [null, '', 'correct', '{"verdict":', '[1]', '"wrong"', 'null']) {
      expect(parseJudgement(content), String(content)).toMatchObject({ verdict: 'broken' });
    }
  });

  it('marks missing or wrong fields as broken', () => {
    for (const content of [
      '{}',
      '{"verdict":"maybe"}',
      '{"verdict":"wrong"}',
      '{"verdict":"wrong","explanation":"Use einen here.","better":""}',
      '{"verdict":"wrong","explanation":"  ","better":"Ja."}',
      '{"verdict":"wrong","explanation":3,"better":"Ja."}',
    ]) {
      expect(parseJudgement(content), content).toMatchObject({ verdict: 'broken' });
    }
  });

  it('knows one sentence from two', () => {
    for (const text of [
      'The verb needs the ending -e with ich.',
      'Use "einen" before Bruder',
      'After "Heute" the verb comes second, as in "Heute arbeite ich."',
      "Don't use 'nicht ein'; German says 'kein' here.",
      'Use a number word, e.g. sieben, here.',
      'Write „Wie geht’s?“ with a y sound in English.',
    ]) expect(isOneSentence(text), text).toBe(true);
    for (const text of ['The verb is wrong. Use wohne.', 'Wrong! Try again.', '', 'Is it die? It is die.']) {
      expect(isOneSentence(text), text).toBe(false);
    }
  });
});

describe('judge: the instruction text', () => {
  it('states the policy', () => {
    for (const part of [/never errors/i, /ae.*oe.*ue/i, /ß/, /same meaning/i, /different meaning/i, /English word/i, /25 words/]) {
      expect(JUDGE.instructions).toMatch(part);
    }
  });

  it('has a version and a hash', () => {
    expect(JUDGE.version).toMatch(/^\d+$/);
    expect(judgeHash).toMatch(/^[0-9a-f]{12}$/);
  });
});
