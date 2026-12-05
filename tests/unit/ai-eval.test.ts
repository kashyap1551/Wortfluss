import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { WRITER } from '../../server/ai/fresh.ts';
import { RateLimitError, GroqError, type ChatRequest } from '../../server/ai/groq.ts';
import { JUDGE } from '../../server/ai/judge.ts';
import { evaluate, mayRun, MODELS, type Saved } from '../../scripts/eval/evaluate.ts';
import { firstSample, pickWords, SEED } from '../../scripts/eval/sample.ts';
import { loadBank, loadCases } from '../../scripts/eval/inputs.ts';
import { loadSpelling } from '../../scripts/spelling.ts';

const words = loadBank();
const cases = loadCases();
const spelling = loadSpelling();
const root = fileURLToPath(new URL('../../', import.meta.url));

describe('the eval switches', () => {
  it('needs both', () => {
    expect(mayRun({})).toBe(false);
    expect(mayRun({ AI_ENABLED: 'true' })).toBe(false);
    expect(mayRun({ AI_ENABLED: 'true', AI_EVAL_GO: '' })).toBe(false);
    expect(mayRun({ AI_ENABLED: 'true', AI_EVAL_GO: 'true' })).toBe(false);
    expect(mayRun({ AI_ENABLED: '1', AI_EVAL_GO: 'no' })).toBe(false);
    expect(mayRun({ AI_ENABLED: 'true', AI_EVAL_GO: 'yes' })).toBe(true);
  });

  /** Runs the real script, with any network call turned into a crash. */
  const run = (extra: Record<string, string>, ...args: string[]) => {
    const env = { ...process.env, ...extra };
    delete env.AI_EVAL_GO;
    if (!('AI_ENABLED' in extra)) delete env.AI_ENABLED;
    const block = 'data:text/javascript,globalThis.fetch=()=>{console.log("NETWORK CALL");process.exit(99)}';
    return spawnSync(process.execPath, ['--import', block, 'scripts/ai-eval.ts', ...args], { cwd: root, env, encoding: 'utf8' });
  };

  it('the script only says what it would do without both', () => {
    const tried: Record<string, string>[] = [{}, { AI_ENABLED: 'true' }];
    for (const env of tried) {
      const result = run(env);
      expect(result.status, result.stderr).toBe(0);
      expect(result.stdout).toMatch(/Nothing was called/);
      expect(result.stdout).toMatch(/openai\/gpt-oss-120b/);
      expect(result.stdout).toMatch(/\d+ calls/);
      expect(result.stdout).toMatch(/minutes/);
      expect(result.stdout).not.toMatch(/NETWORK CALL/);
    }
  });

  it('can plan the fresh retry alone, and refuses an unknown word', () => {
    const only = run({}, '--fresh-only');
    expect(only.status, only.stderr).toBe(0);
    expect(only.stdout).toMatch(/Nothing was called/);
    expect(only.stdout).toMatch(/npm run eval:ai -- --fresh-only/);
    expect(only.stdout).toMatch(/version 2/);
    expect(only.stdout).not.toMatch(/Part 1|openai\/gpt-oss-20b|NETWORK CALL/);
    const typo = run({}, '--fresh');
    expect(typo.status).toBe(1);
    expect(typo.stderr).toMatch(/--fresh-only/);
  });

  it('is never started by a test, a check or the workflow', () => {
    const scripts = (JSON.parse(readFileSync(`${root}package.json`, 'utf8')) as { scripts: Record<string, string> }).scripts;
    expect(scripts['eval:ai']).toBe('node scripts/ai-eval.ts');
    for (const [name, command] of Object.entries(scripts)) if (name !== 'eval:ai') expect(command).not.toMatch(/ai-eval|eval:ai/);
    expect(readFileSync(`${root}scripts/verify.ts`, 'utf8') + readFileSync(`${root}.github/workflows/ci.yml`, 'utf8')).not.toMatch(/ai-eval|eval:ai/);
  });
});

describe('the sample of part 2', () => {
  const picked = pickWords(words);

  it('is 20 different words, the same every time', () => {
    expect(new Set(picked.map((w) => w.id)).size).toBe(20);
    expect(pickWords(words).map((w) => w.id)).toEqual(picked.map((w) => w.id));
  });

  it('has a new seed and none of the words of the first test', () => {
    expect(SEED).not.toBe(20261205);
    const first = firstSample(words);
    expect(first.map((w) => w.lemma)).toEqual(expect.arrayContaining(['Spanisch', 'mitsprechen', 'nicht', 'guten Tag', 'ciao', 'guten Morgen']));
    expect(first).toHaveLength(20);
    expect(picked.filter((w) => first.includes(w))).toEqual([]);
    expect(picked.every((w) => w.chapter === 1)).toBe(true);
  });

  it('is spread over the types, with a separable verb', () => {
    const count = (type: string) => picked.filter((w) => w.type === type).length;
    expect([count('noun'), count('verb'), count('adjective-adverb'), count('phrase')]).toEqual([8, 5, 4, 3]);
    expect(picked.some((w) => w.type === 'verb' && w.prefix)).toBe(true);
  });
});

describe('the judge cases', () => {
  it('are 20 correct and 22 wrong', () => {
    expect(cases.filter((c) => c.expect === 'correct')).toHaveLength(20);
    expect(cases.filter((c) => c.expect === 'wrong')).toHaveLength(22);
  });
});

/** A stand-in model that knows the expected verdicts. */
function standIn(mistake: (id: string, model: string) => boolean = () => false) {
  return vi.fn(async (request: ChatRequest) => {
    if (request.system === JUDGE.instructions) {
      const { learnerAnswer, bankSentence } = JSON.parse(request.user);
      const found = cases.find((c) => c.answer === learnerAnswer && c.ref === bankSentence)!;
      const wrong = (found.expect === 'wrong') !== mistake(found.id, request.model);
      return { content: JSON.stringify(wrong ? { verdict: 'wrong', explanation: 'The verb is wrong.', better: found.ref } : { verdict: 'correct', explanation: '', better: '' }), tokens: 500 };
    }
    if (request.system === WRITER.instructions) {
      const { word } = JSON.parse(request.user);
      const make = (text: string) => ({ de: text, en: `English, ${word.lemma}.`, target: 0, targetPrefix: -1, tokens: [{ text, lemma: word.lemma, gloss: 'gloss' }] });
      return { content: JSON.stringify({ sentences: [make('Haus.'), make(`Haus ${word.lemma.split(' ')[0]}.`)] }), tokens: 900 };
    }
    return { content: '{"verdict":"pass","reason":"Fine."}', tokens: 400 };
  });
}

function setup(send: ReturnType<typeof standIn>, records: Saved[] = [], freshOnly = false) {
  const lines: string[] = [];
  let time = Date.UTC(2026, 11, 5);
  const store = { records, add: (record: Saved) => { records.push(record); } };
  const go = () => evaluate({ freshOnly, cases, words, spelling, send, store, now: () => time, sleep: async (ms) => { time += ms; }, print: (line) => lines.push(line) });
  return { go, lines, records, text: () => lines.join('\n') };
}

describe('the eval run', () => {
  it('prints the expected calls, tokens and time before the first call', async () => {
    const send = standIn();
    const s = setup(send);
    send.mockImplementationOnce(async () => {
      expect(s.text()).toMatch(/Expected: 134 calls, about [\d,]+ tokens, about \d+ minutes/);
      return { content: '{"verdict":"correct","explanation":"","better":""}', tokens: 1 };
    });
    await s.go();
    expect(send).toHaveBeenCalledTimes(134);
  });

  it('passes the judge bar with a good judge and prints every case', async () => {
    const s = setup(standIn());
    const result = await s.go();
    expect(result.finished).toBe(true);
    expect(result.judge.map((j) => [j.model, j.outcome])).toEqual([[MODELS.main, 'PASS'], [MODELS.second, 'PASS']]);
    for (const c of cases) expect(s.text()).toContain(`${c.id} `);
    expect(s.text()).toMatch(/wrong answers judged wrong: 22\/22/);
    expect(s.text()).toMatch(/correct answers judged wrong: 0\/20/);
    expect(s.text()).toMatch(/Summary/);
  });

  it('fails the bar on one missed mistake, or on a third correct answer judged wrong', async () => {
    const missed = await setup(standIn((id, model) => id === 'W05' && model === MODELS.main)).go();
    expect(missed.judge.map((j) => j.outcome)).toEqual(['FAIL', 'PASS']);
    const two = await setup(standIn((id) => ['C01', 'C02'].includes(id))).go();
    expect(two.judge.map((j) => j.outcome)).toEqual(['PASS', 'PASS']);
    const three = await setup(standIn((id) => ['C01', 'C02', 'C03'].includes(id))).go();
    expect(three.judge.map((j) => j.outcome)).toEqual(['FAIL', 'FAIL']);
  });

  it('fails the bar on an explanation of two sentences', async () => {
    const send = standIn();
    send.mockImplementationOnce(async () => ({ content: '{"verdict":"wrong","explanation":"No. Bad.","better":"x"}', tokens: 1 }));
    const result = await setup(send).go();
    expect(result.judge[0]!.outcome).toBe('FAIL');
  });

  it('shows each fresh sentence with its glosses and verdicts, and applies the count bar', async () => {
    const s = setup(standIn());
    const result = await s.go();
    expect(result.fresh.total).toBe(40);
    expect(result.fresh.usable).toBeLessThan(30);
    expect(result.fresh.outcome).toBe('FAIL');
    expect(s.text()).toMatch(/grammar check: pass/);
    expect(s.text()).toMatch(/code checks: /);
    expect(s.text()).toMatch(/shown: no/);
    expect(s.text()).toMatch(/Haus\./);
    expect(s.text()).toMatch(/= gloss/);
  });

  it('runs the fresh retry alone: no judge call, 60 calls, and says what a failure means', async () => {
    const send = standIn();
    const s = setup(send, [], true);
    const result = await s.go();
    expect(send).toHaveBeenCalledTimes(60);
    expect(send.mock.calls.some(([request]) => request.system === JUDGE.instructions)).toBe(false);
    expect(result).toMatchObject({ finished: true, judge: [], fresh: { outcome: 'FAIL', total: 40 } });
    expect(s.text()).toMatch(/Expected: 60 calls/);
    expect(s.text()).toMatch(/fresh sentences are dropped/);
    expect(s.text()).not.toMatch(/Part 1|gpt-oss-20b/);
  });

  it('does not ask a finished case again', async () => {
    const first = setup(standIn());
    await first.go();
    const send = standIn();
    const again = setup(send, first.records);
    const result = await again.go();
    expect(send).not.toHaveBeenCalled();
    expect(again.text()).toMatch(/Expected: 0 calls/);
    expect(result.finished).toBe(true);
  });

  it('stops cleanly at a daily limit and goes on later where it left off', async () => {
    const send = standIn();
    const real = send.getMockImplementation()!;
    let calls = 0;
    send.mockImplementation(async (request) => {
      if (++calls > 10 && request.model === MODELS.main) throw new RateLimitError('tokens per day', true);
      return real(request);
    });
    const s = setup(send);
    const result = await s.go();
    expect(result.finished).toBe(false);
    expect(result.judge.map((j) => j.outcome)).toEqual(['NOT FINISHED', 'PASS']);
    expect(result.fresh.outcome).toBe('NOT FINISHED');
    expect(s.text()).toMatch(/daily limit/i);
    expect(s.records).toHaveLength(10 + 37);
    const rest = standIn();
    expect((await setup(rest, s.records).go()).finished).toBe(true);
    expect(rest).toHaveBeenCalledTimes(134 - 47);
  });

  it('stops at once on a refused key, and after three failures in a row', async () => {
    const refused = standIn();
    refused.mockImplementation(async () => { throw new GroqError('Invalid API key', 401); });
    expect((await setup(refused).go()).finished).toBe(false);
    expect(refused).toHaveBeenCalledTimes(1);
    const down = standIn();
    down.mockImplementation(async () => { throw new GroqError('timed out'); });
    const s = setup(down);
    expect((await s.go()).finished).toBe(false);
    expect(down).toHaveBeenCalledTimes(3);
    expect(s.records).toEqual([]);
  });
});
