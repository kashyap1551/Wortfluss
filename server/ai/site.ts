/** The judge as the site runs it: what may be asked, how often, and what counts as an answer. `api/judge.ts` serves it. */
import { createHash, randomBytes } from 'node:crypto';
import { isBankSentence } from './bank.ts';
import { groqClient, GroqError, RateLimitError } from './groq.ts';
import { isText, parseObject } from './json.ts';
import { decideByCode, isOneSentence, judge, MAX_EXPLANATION_WORDS, wordCount, type Judgement, type JudgeInput } from './judge.ts';

/** The model that passed the Day-0 test (docs/ai-eval/day0-results.md). */
export const SITE_MODEL = 'openai/gpt-oss-120b';
export const TIMEOUT_MS = 8000;
export const VISITOR_PER_DAY = 30;
export const VISITOR_PER_MINUTE = 6;
/** All visitors together, for each running instance of the function. */
export const ALL_PER_DAY = 200;
const MOST_CHARACTERS = 200;
const MOST_BODY = 4000;
const MINUTE = 60_000;

/**
 * Counts judgements in memory only. A visitor is a hash of the address with a salt that is new every day (UTC)
 * and never leaves this memory; nothing here is logged or stored.
 */
function limiter(now: () => number): (address: string) => boolean {
  let day = '';
  let salt = '';
  let all = 0;
  const visitors = new Map<string, number[]>();
  return (address) => {
    const time = now();
    const today = new Date(time).toISOString().slice(0, 10);
    if (today !== day) {
      day = today;
      salt = randomBytes(16).toString('hex');
      all = 0;
      visitors.clear();
    }
    if (all >= ALL_PER_DAY) return false;
    const visitor = createHash('sha256').update(`${salt} ${address}`).digest('hex');
    const times = visitors.get(visitor) ?? [];
    if (times.length >= VISITOR_PER_DAY || times.filter((at) => time - at < MINUTE).length >= VISITOR_PER_MINUTE) return false;
    visitors.set(visitor, [...times, time]);
    all += 1;
    return true;
  };
}

/** Exactly { en, ref, answer }, each a text of at most 200 characters; en and ref are one sentence of the bank. */
function readInput(body: string): JudgeInput | null {
  if (body.length > MOST_BODY) return null;
  const value = parseObject(body);
  if (!value || Object.keys(value).sort().join() !== 'answer,en,ref') return null;
  const fits = (text: unknown): text is string => isText(text) && text.length <= MOST_CHARACTERS;
  const { en, ref, answer } = value;
  return fits(en) && fits(ref) && fits(answer) && isBankSentence(en, ref) ? { en, ref, answer } : null;
}

/** What goes to the browser, or null when the model's answer is not good enough to show. */
function shown(judgement: Judgement): object | null {
  if (judgement.verdict === 'correct') return { verdict: 'correct' };
  if (judgement.verdict !== 'wrong' || judgement.by !== 'model') return null;
  const { explanation, better } = judgement;
  if (!isOneSentence(explanation) || wordCount(explanation) > MAX_EXPLANATION_WORDS || /\n/.test(explanation)) return null;
  if (better.length > MOST_CHARACTERS || /\n/.test(better)) return null;
  return { verdict: 'wrong', explanation, better };
}

const reply = (status: number, body: object) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

export interface SiteOptions {
  apiKey: () => string | undefined;
  fetch?: typeof fetch;
  now?: () => number;
  timeoutMs?: number;
  /** One short line about a failure. It never holds the key, an address or anything the learner typed. */
  log?: (line: string) => void;
}

export function judgeHandler(options: SiteOptions): (request: Request) => Promise<Response> {
  const { apiKey, now = Date.now, timeoutMs = TIMEOUT_MS, log = console.error } = options;
  const allow = limiter(now);

  return async (request) => {
    const json = request.headers.get('content-type')?.startsWith('application/json');
    const input = json ? readInput(await request.text()) : null;
    if (!input) return reply(400, { error: 'bad request' });

    const decided = decideByCode(input);
    if (decided) return reply(200, { verdict: decided.verdict });

    const key = apiKey();
    if (!key) {
      log('judge: no key is set');
      return reply(503, { error: 'not available' });
    }
    // Vercel writes this header itself, so a visitor cannot choose it.
    const address = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    if (!allow(address)) return reply(429, { error: 'limit' });

    try {
      const ask = groqClient({ apiKey: key, timeoutMs, maxRetries: 0, fetch: options.fetch });
      const body = shown(await judge(SITE_MODEL, input, ask));
      if (body) return reply(200, body);
      log('judge: the answer of the model was broken');
    } catch (error) {
      if (error instanceof RateLimitError) {
        log('judge: Groq limit');
        return reply(429, { error: 'limit' });
      }
      // The message of an error may repeat what was sent, so only the status is written.
      const status = error instanceof GroqError ? error.status : undefined;
      log(status ? `judge: Groq answered ${status}` : 'judge: no answer from Groq');
    }
    return reply(502, { error: 'not available' });
  };
}
