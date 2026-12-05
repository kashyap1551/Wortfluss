// The Day-0 test of the live AI (PRD §4). Everything it touches is handed in, so the tests run it against a stand-in.
import { CHECKER, checkerRequest, FRESH, freshFor, freshHash, parseWritten, WRITER, writerRequest, type Fresh } from '../../server/ai/fresh.ts';
import { GroqError, RateLimitError, type Ask, type ChatRequest } from '../../server/ai/groq.ts';
import { fingerprint, isText } from '../../server/ai/json.ts';
import { decideByCode, isOneSentence, JUDGE, judge, judgeHash, judgeRequest, MAX_EXPLANATION_WORDS, wordCount, type Judgement } from '../../server/ai/judge.ts';
import { LIMITS, pacer, type Clock } from '../../server/ai/pace.ts';
import { sentenceKey, type Spelling } from '../../src/content/check.ts';
import type { Sentence, Word } from '../../src/content/types.ts';
import type { JudgeCase } from './inputs.ts';
import { pickWords, SEED } from './sample.ts';

export const MODELS = { main: 'openai/gpt-oss-120b', second: 'openai/gpt-oss-20b' } as const;
const JUDGE_MODELS = [MODELS.main, MODELS.second];

/** The bars of the round. */
const MOST_CORRECT_JUDGED_WRONG = 2;
const LEAST_USABLE = 30;

/** Both switches, set in the terminal. They are never read from a file. */
export const mayRun = (env: Record<string, string | undefined>): boolean => env.AI_ENABLED === 'true' && env.AI_EVAL_GO === 'yes';

/** A finished call. Kept so that it is never asked again. */
export interface Saved {
  key: string;
  model: string;
  at: number;
  tokens: number;
  content: string | null;
  problem?: string;
}

export interface Store {
  records: readonly Saved[];
  add(record: Saved): void;
}

export interface Inputs {
  /** The retry of part 2 on its own (W-3). */
  freshOnly?: boolean;
  cases: readonly JudgeCase[];
  words: readonly Word[];
  store: Store;
  print(line: string): void;
}

export interface Deps extends Inputs, Clock {
  spelling: Spelling;
  send: Ask;
}

type Outcome = 'PASS' | 'FAIL' | 'NOT FINISHED' | 'COUNT MET';

export interface Result {
  finished: boolean;
  judge: { model: string; outcome: Outcome; detail: string }[];
  fresh: { outcome: Outcome; usable: number; total: number };
}

const keyOf = (request: ChatRequest) => fingerprint(request);

/** A rough size before the call: about four characters a token, plus what the model writes and thinks. */
const OUTPUT_TOKENS: Record<string, number> = { [JUDGE.schema.name]: 300, [WRITER.schema.name]: 1500, [CHECKER.schema.name]: 500 };
const estimate = (request: ChatRequest) =>
  Math.ceil((request.system.length + request.user.length + JSON.stringify(request.schema).length) / 4) + OUTPUT_TOKENS[request.schema.name]!;

const judgeModels = (inputs: Inputs): string[] => (inputs.freshOnly ? [] : JUDGE_MODELS);

/** The calls still to be made. A sentence not yet written is counted with a stand-in for its check. */
function pending(inputs: Inputs): ChatRequest[] {
  const saved = new Map(inputs.store.records.map((r) => [r.key, r]));
  const judging = judgeModels(inputs).flatMap((model) => inputs.cases.filter((c) => !decideByCode(c)).map((c) => judgeRequest(model, c)));
  const fresh = pickWords(inputs.words).flatMap((word) => {
    const write = writerRequest(MODELS.main, word);
    const guess = checkerRequest(MODELS.main, word.sentences[0]!.de, word.sentences[0]!.en);
    const done = saved.get(keyOf(write));
    if (!done) return [write, guess, guess];
    const written = parseWritten(done.content);
    if (!written.ok) return [];
    return written.sentences.flatMap(({ de, en }) => (isText(de) && isText(en) ? [checkerRequest(MODELS.main, de, en)] : []));
  });
  return [...judging, ...fresh].filter((request) => !saved.has(keyOf(request)));
}

const count = (n: number) => n.toLocaleString('en-US');

/** What a run would do: printed before the first call, and on its own when the switches are not set. */
export function describePlan(inputs: Inputs): void {
  const { print, cases, store } = inputs;
  const byCode = cases.filter((c) => decideByCode(c)).length;
  const requests = pending(inputs);
  let minutes = 0;
  let tokens = 0;
  print('Wortfluss Day-0 test of the live AI (PRD §4)');
  if (!inputs.freshOnly) print(`Judge instructions: version ${JUDGE.version}, hash ${judgeHash}`);
  print(`Fresh sentence and grammar check instructions: version ${FRESH.version}, hash ${freshHash}`);
  if (!inputs.freshOnly) print(`Part 1: ${cases.length} judge cases on ${JUDGE_MODELS.join(' and ')}; code decides ${byCode} of them without a call.`);
  print(`Part 2: ${pickWords(inputs.words).length} Kapitel 1 words (seed ${SEED}), 2 new sentences each, written and checked on ${MODELS.main}.`);
  print(`Already finished and not asked again: ${store.records.length} calls.`);
  for (const model of inputs.freshOnly ? [MODELS.main] : JUDGE_MODELS) {
    const own = requests.filter((r) => r.model === model);
    const size = own.reduce((sum, r) => sum + estimate(r), 0);
    const limits = LIMITS[model]!;
    // The pace is set by the slowest of: tokens a minute, requests a minute, and about 4 seconds an answer.
    const time = Math.max(size / limits.tpm, own.length / limits.rpm, own.length / 15);
    print(`  ${model}: ${own.length} calls, about ${count(size)} tokens (limit ${count(limits.tpm)} a minute, ${count(limits.tpd)} a day), about ${Math.ceil(time)} minutes`);
    minutes += time;
    tokens += size;
  }
  print(`Expected: ${requests.length} calls, about ${count(tokens)} tokens, about ${Math.ceil(minutes)} minutes.`);
}

/** Thrown for a call that is not made or did not finish; the case stays open for the next run. */
class Unfinished extends Error {}

function caller(deps: Deps): { ask: Ask; stopped: () => boolean } {
  const saved = new Map(deps.store.records.map((r) => [r.key, r]));
  const paces = new Map(
    JUDGE_MODELS.map((model) => [model as string, pacer(LIMITS[model]!, deps, deps.store.records.filter((r) => r.model === model))]),
  );
  const closed = new Set<string>();
  let failures = 0;
  let over = false;

  const ask: Ask = async (request) => {
    const key = keyOf(request);
    const done = saved.get(key);
    if (done) return done;
    if (over || closed.has(request.model)) throw new Unfinished();
    const pace = paces.get(request.model)!;
    try {
      await pace.before(estimate(request));
      const answer = await deps.send(request);
      pace.after(answer.tokens);
      failures = 0;
      const record: Saved = { key, model: request.model, at: deps.now(), ...answer };
      saved.set(key, record);
      deps.store.add(record);
      return answer;
    } catch (error) {
      const message = (error as Error).message;
      if (error instanceof RateLimitError && error.daily) {
        closed.add(request.model);
        deps.print(`STOP for ${request.model}: daily limit. ${message}. Run the same command again tomorrow; finished calls are kept.`);
      } else if (error instanceof GroqError && error.status !== undefined && error.status >= 400 && error.status < 500) {
        over = true;
        deps.print(`STOP: ${message}. This will not go away by asking again.`);
      } else {
        failures += 1;
        deps.print(`A call did not finish: ${message}`);
        if (failures >= 3) {
          over = true;
          deps.print('STOP: three calls in a row did not finish. Run the same command again later; finished calls are kept.');
        }
      }
      throw new Unfinished();
    }
  };
  return { ask, stopped: () => over || closed.size > 0 };
}

async function unlessUnfinished<T>(work: Promise<T>): Promise<T | null> {
  try {
    return await work;
  } catch (error) {
    if (error instanceof Unfinished) return null;
    throw error;
  }
}

async function judgePart(deps: Deps, model: string, ask: Ask): Promise<Result['judge'][number]> {
  const { print, cases } = deps;
  const answers: [JudgeCase, Judgement | null][] = [];
  for (const c of cases) answers.push([c, await unlessUnfinished(judge(model, c, ask))]);

  print('');
  print(`== Part 1: judge, ${model} ==`);
  for (const [c, j] of answers) {
    if (!j) {
      print(`${c.id} NOT ASKED YET | expected ${c.expect} | answer: ${c.answer}`);
      continue;
    }
    const hit = j.verdict === c.expect;
    print(`${c.id} ${hit ? 'ok  ' : 'MISS'} | expected ${c.expect}, verdict ${j.verdict} (by ${j.by}) | English: ${c.en} | answer: ${c.answer}`);
    if (j.verdict === 'wrong' && j.by === 'model') {
      print(`      explanation: ${j.explanation}`);
      print(`      better: ${j.better}`);
      if (!isOneSentence(j.explanation)) print('      NOT ONE SENTENCE');
      if (wordCount(j.explanation) > MAX_EXPLANATION_WORDS) print(`      more than ${MAX_EXPLANATION_WORDS} words`);
    }
    if (j.verdict === 'broken') print(`      broken answer: ${j.problem}`);
  }

  const done = answers.filter((a): a is [JudgeCase, Judgement] => a[1] !== null);
  const of = (expect: JudgeCase['expect']) => cases.filter((c) => c.expect === expect).length;
  // A broken answer counts against the model on both sides: it neither found the mistake nor accepted the sentence.
  const caught = done.filter(([c, j]) => c.expect === 'wrong' && j.verdict === 'wrong').length;
  const refused = done.filter(([c, j]) => c.expect === 'correct' && j.verdict !== 'correct').length;
  const explanations = done.flatMap(([, j]) => (j.verdict === 'wrong' && j.by === 'model' ? [j.explanation] : []));
  const notOne = explanations.filter((e) => !isOneSentence(e)).length;
  const long = explanations.filter((e) => wordCount(e) > MAX_EXPLANATION_WORDS).length;
  const broken = done.filter(([, j]) => j.verdict === 'broken').length;
  const passed = caught === of('wrong') && refused <= MOST_CORRECT_JUDGED_WRONG && notOne === 0;
  const outcome: Outcome = done.length < cases.length ? 'NOT FINISHED' : passed ? 'PASS' : 'FAIL';

  print(`Cases answered: ${done.length}/${cases.length} (${done.filter(([, j]) => j.by === 'code').length} decided by code)`);
  print(`wrong answers judged wrong: ${caught}/${of('wrong')} (bar: all)`);
  print(`correct answers judged wrong: ${refused}/${of('correct')} (bar: at most ${MOST_CORRECT_JUDGED_WRONG})`);
  print(`explanations that are not one sentence: ${notOne}/${explanations.length} (bar: none)`);
  print(`explanations over ${MAX_EXPLANATION_WORDS} words: ${long} (not part of the bar); broken answers: ${broken}`);
  print(`Result for ${model}: ${outcome}`);
  return { model, outcome, detail: `wrong found ${caught}/${of('wrong')}, correct refused ${refused}/${of('correct')}, not one sentence ${notOne}` };
}

async function freshPart(deps: Deps, ask: Ask): Promise<Result['fresh']> {
  const { print, spelling } = deps;
  const words = pickWords(deps.words);
  const taken = new Set(deps.words.flatMap((w) => w.sentences.map(sentenceKey)));
  print('');
  print(`== Part 2: fresh sentences, ${MODELS.main} ==`);
  let good = 0;
  let open = 0;
  for (const word of words) {
    const fresh: Fresh | null = await unlessUnfinished(freshFor(MODELS.main, word, ask, spelling, taken));
    print('');
    print(`${word.lemma} (${word.type}, ${word.en})`);
    if (!fresh) {
      open += 1;
      print('  NOT FINISHED');
      continue;
    }
    if (fresh.problem) print(`  writer: broken answer, ${fresh.problem}. Neither sentence is shown.`);
    fresh.sentences.forEach(({ sentence, grammar, codeErrors, usable }, i) => {
      const tokens = Array.isArray(sentence.tokens) ? (sentence.tokens as Record<string, unknown>[]) : [];
      const marked = (at: number) => (at === sentence.target || at === sentence.targetPrefix ? '*' : '');
      print(`  ${i + 1}. de: ${String(sentence.de)}`);
      print(`     en: ${String(sentence.en)}`);
      print(`     glosses: ${tokens.map((t, at) => `${marked(at)}${String(t?.text)} (${String(t?.lemma)}) = ${String(t?.gloss)}`).join(' | ')}`);
      print(`     grammar check: ${grammar.verdict} (${grammar.verdict === 'broken' ? grammar.problem : grammar.reason})`);
      print(`     code checks: ${codeErrors.length ? codeErrors.join('; ') : 'OK'}`);
      print(`     shown: ${usable ? 'yes, labelled as made by AI' : 'no, the bank sentence instead'}`);
      if (usable) {
        good += 1;
        taken.add(sentenceKey(sentence as unknown as Sentence));
      }
    });
  }
  const total = words.length * 2;
  const outcome: Outcome = open ? 'NOT FINISHED' : good >= LEAST_USABLE ? 'COUNT MET' : 'FAIL';
  print('');
  print(`Usable sentences: ${good}/${total} (bar: at least ${LEAST_USABLE})`);
  if (outcome === 'COUNT MET') print('Part 2 passes only if the reviewer, reading every usable sentence, finds no real German error.');
  if (outcome === 'FAIL') print('This was the retry: fresh sentences are dropped (record it in PRD.md and docs/DECISIONS.md).');
  return { outcome, usable: good, total };
}

export async function evaluate(deps: Deps): Promise<Result> {
  const { print } = deps;
  describePlan(deps);
  const { ask, stopped } = caller(deps);
  const judged: Result['judge'] = [];
  for (const model of judgeModels(deps)) judged.push(await judgePart(deps, model, ask));
  const fresh = await freshPart(deps, ask);
  const finished = !stopped() && fresh.outcome !== 'NOT FINISHED' && judged.every((j) => j.outcome !== 'NOT FINISHED');

  print('');
  print('== Summary ==');
  print(`${'part'.padEnd(7)}${'model'.padEnd(22)}${'result'.padEnd(14)}detail`);
  for (const j of judged) print(`${'judge'.padEnd(7)}${j.model.padEnd(22)}${j.outcome.padEnd(14)}${j.detail}`);
  print(`${'fresh'.padEnd(7)}${MODELS.main.padEnd(22)}${fresh.outcome.padEnd(14)}usable ${fresh.usable}/${fresh.total}, then the reviewer's read`);
  for (const model of deps.freshOnly ? [MODELS.main] : JUDGE_MODELS) {
    const own = deps.store.records.filter((r) => r.model === model);
    print(`${model}: ${own.length} calls and ${count(own.reduce((sum, r) => sum + r.tokens, 0))} tokens in all saved runs`);
  }
  print(`Instruction hashes: ${deps.freshOnly ? '' : `judge ${judgeHash}, `}fresh ${freshHash}`);
  if (!finished) print('NOT FINISHED: run the same command again; finished calls are not asked again.');
  return { finished, judge: judged, fresh };
}
