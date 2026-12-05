/** A small client for Groq's OpenAI-compatible chat API. For the server and for scripts only: it holds the key. */

export interface ChatRequest {
  model: string;
  system: string;
  user: string;
  /** The shape of the JSON answer. Strict mode: every field required, no others. */
  schema: { name: string; schema: object };
  effort: 'low' | 'medium' | 'high';
  maxTokens: number;
}

export interface ChatAnswer {
  /** The JSON text, or null when the model could not form one. */
  content: string | null;
  tokens: number;
  problem?: string;
}

export type Ask = (request: ChatRequest) => Promise<ChatAnswer>;

export class GroqError extends Error {
  readonly status: number | undefined;
  constructor(message: string, status?: number) {
    super(message);
    this.name = 'GroqError';
    this.status = status;
  }
}

export class RateLimitError extends Error {
  /** true: the day's allowance is gone (or the wait is too long to sit out). Stop and come back later. */
  readonly daily: boolean;
  constructor(message: string, daily: boolean) {
    super(message);
    this.name = 'RateLimitError';
    this.daily = daily;
  }
}

export interface GroqOptions {
  apiKey: string;
  baseUrl?: string;
  timeoutMs?: number;
  /** After a 429. */
  maxRetries?: number;
  fetch?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
}

const BASE_URL = 'https://api.groq.com/openai/v1';
const LONGEST_WAIT_SECONDS = 120;
const DEFAULT_WAIT_SECONDS = 10;
const DAILY = /per day|\b(RPD|TPD)\b/i;
const NO_JSON = /failed to (generate|validate) JSON|generated JSON does not match/i;

interface Body {
  choices?: { message?: { content?: unknown } }[];
  usage?: { total_tokens?: number };
  error?: { code?: string; message?: string };
}

function waitSeconds(header: string | null, message: string): number {
  const told = Number(header ?? message.match(/try again in ([\d.]+)s/i)?.[1]);
  return Number.isFinite(told) && told >= 0 ? told : DEFAULT_WAIT_SECONDS;
}

export function groqClient(options: GroqOptions): Ask {
  const { apiKey, baseUrl = BASE_URL, timeoutMs = 30_000, maxRetries = 2 } = options;
  const send = options.fetch ?? fetch;
  const sleep = options.sleep ?? ((ms: number) => new Promise<void>((done) => setTimeout(done, ms)));
  const hide = (text: string) => text.replaceAll(apiKey, '[key]');

  async function post(request: ChatRequest): Promise<{ response: Response; body: Body }> {
    try {
      const response = await send(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          model: request.model,
          messages: [
            { role: 'system', content: request.system },
            { role: 'user', content: request.user },
          ],
          response_format: { type: 'json_schema', json_schema: { name: request.schema.name, strict: true, schema: request.schema.schema } },
          reasoning_effort: request.effort,
          include_reasoning: false,
          max_completion_tokens: request.maxTokens,
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      const text = await response.text();
      let body: Body = {};
      try {
        body = (JSON.parse(text) ?? {}) as Body;
      } catch {
        body = { error: { message: text.slice(0, 200) } };
      }
      return { response, body };
    } catch (error) {
      const { name, message } = error as Error;
      if (name === 'TimeoutError') throw new GroqError(`Groq timed out after ${timeoutMs / 1000} s`);
      throw new GroqError(hide(`Groq could not be reached: ${message}`));
    }
  }

  return async (request) => {
    for (let attempt = 0; ; attempt++) {
      const { response, body } = await post(request);
      const message = hide(body.error?.message ?? '');
      if (response.status === 429) {
        const wait = waitSeconds(response.headers.get('retry-after'), message);
        if (DAILY.test(message) || wait > LONGEST_WAIT_SECONDS) throw new RateLimitError(`Groq limit, wait ${wait} s: ${message}`, true);
        if (attempt >= maxRetries) throw new RateLimitError(`Groq limit, still 429 after ${maxRetries} retries: ${message}`, false);
        await sleep(wait * 1000);
        continue;
      }
      // The answer was asked for and spent, it just is not JSON of the shape: a result, not a fault of the connection.
      if (response.status === 400 && (body.error?.code === 'json_validate_failed' || NO_JSON.test(message))) {
        return { content: null, tokens: body.usage?.total_tokens ?? request.maxTokens, problem: `no valid JSON: ${message}` };
      }
      if (!response.ok) throw new GroqError(`Groq answered ${response.status}: ${message}`, response.status);
      const content = body.choices?.[0]?.message?.content;
      if (typeof content !== 'string') throw new GroqError('Groq sent a reply without a message', response.status);
      return { content, tokens: body.usage?.total_tokens ?? 0 };
    }
  };
}
