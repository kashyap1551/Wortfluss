import { createServer, type IncomingMessage, type Server } from 'node:http';
import { afterEach, describe, expect, it } from 'vitest';
import { GroqError, groqClient, RateLimitError, type ChatRequest } from '../../server/ai/groq.ts';

/** A stand-in for Groq on this computer. Nothing here reaches the network. */
interface Reply {
  status?: number;
  headers?: Record<string, string>;
  body?: unknown;
  /** Never answer, to force a timeout. */
  hang?: boolean;
}

const servers: Server[] = [];
afterEach(() => {
  for (const server of servers.splice(0)) {
    server.closeAllConnections();
    server.close();
  }
});

async function standIn(replies: Reply[]) {
  const seen: { path: string; auth: string; body: Record<string, unknown> }[] = [];
  const read = async (request: IncomingMessage) => {
    let text = '';
    for await (const chunk of request) text += chunk;
    return JSON.parse(text) as Record<string, unknown>;
  };
  const server = createServer(async (request, response) => {
    seen.push({ path: request.url!, auth: request.headers.authorization!, body: await read(request) });
    const reply = replies[Math.min(seen.length, replies.length) - 1]!;
    if (reply.hang) return;
    response.writeHead(reply.status ?? 200, { 'content-type': 'application/json', ...reply.headers });
    response.end(JSON.stringify(reply.body ?? {}));
  });
  servers.push(server);
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const { port } = server.address() as { port: number };
  return { baseUrl: `http://127.0.0.1:${port}/openai/v1`, seen };
}

const good: Reply = { body: { choices: [{ message: { content: '{"a":1}' } }], usage: { total_tokens: 321 } } };
const tooMany = (retryAfter: string, message = 'Rate limit reached on tokens per minute (TPM).'): Reply => ({
  status: 429,
  headers: { 'retry-after': retryAfter },
  body: { error: { message } },
});

const request: ChatRequest = {
  model: 'openai/gpt-oss-120b',
  system: 'Answer in JSON.',
  user: '{"x":1}',
  schema: { name: 'answer', schema: { type: 'object' } },
  effort: 'low',
  maxTokens: 500,
};

function client(baseUrl: string, timeoutMs = 2000) {
  const waits: number[] = [];
  const send = groqClient({ apiKey: 'test-key-123', baseUrl, timeoutMs, sleep: async (ms) => { waits.push(ms); } });
  return { send, waits };
}

describe('groq client', () => {
  it('sends an OpenAI-style request for a JSON answer and returns content and tokens', async () => {
    const { baseUrl, seen } = await standIn([good]);
    await expect(client(baseUrl).send(request)).resolves.toEqual({ content: '{"a":1}', tokens: 321 });
    expect(seen[0]!.path).toBe('/openai/v1/chat/completions');
    expect(seen[0]!.auth).toBe('Bearer test-key-123');
    expect(seen[0]!.body).toMatchObject({
      model: 'openai/gpt-oss-120b',
      messages: [{ role: 'system', content: 'Answer in JSON.' }, { role: 'user', content: '{"x":1}' }],
      response_format: { type: 'json_schema', json_schema: { name: 'answer', strict: true, schema: { type: 'object' } } },
      reasoning_effort: 'low',
      include_reasoning: false,
      max_completion_tokens: 500,
    });
  });

  it('on 429 waits as told and tries again', async () => {
    const { baseUrl, seen } = await standIn([tooMany('7'), tooMany('2.5'), good]);
    const { send, waits } = client(baseUrl);
    await expect(send(request)).resolves.toMatchObject({ content: '{"a":1}' });
    expect(waits).toEqual([7000, 2500]);
    expect(seen).toHaveLength(3);
  });

  it('retries at most twice', async () => {
    const { baseUrl, seen } = await standIn([tooMany('1')]);
    const error = await client(baseUrl).send(request).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(RateLimitError);
    expect(error).toMatchObject({ daily: false });
    expect(seen).toHaveLength(3);
  });

  it('does not wait out a daily limit', async () => {
    for (const reply of [tooMany('30', 'Rate limit reached on tokens per day (TPD): Limit 200000'), tooMany('3600')]) {
      const { baseUrl, seen } = await standIn([reply]);
      const { send, waits } = client(baseUrl);
      await expect(send(request)).rejects.toMatchObject({ daily: true });
      expect(waits).toEqual([]);
      expect(seen).toHaveLength(1);
    }
  });

  it('gives up after the timeout', async () => {
    const { baseUrl, seen } = await standIn([{ hang: true }]);
    const error = await client(baseUrl, 100).send(request).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(GroqError);
    expect((error as Error).message).toMatch(/timed out/);
    expect(seen).toHaveLength(1);
  });

  it('reports an answer the model could not form as JSON, without retrying', async () => {
    const { baseUrl, seen } = await standIn([{ status: 400, body: { error: { code: 'json_validate_failed', message: 'Failed to generate JSON' } } }]);
    await expect(client(baseUrl).send(request)).resolves.toMatchObject({ content: null, problem: expect.stringContaining('JSON') });
    expect(seen).toHaveLength(1);
  });

  it('throws on other errors and never repeats the key', async () => {
    const { baseUrl } = await standIn([{ status: 401, body: { error: { message: 'Invalid API Key test-key-123' } } }]);
    const error = (await client(baseUrl).send(request).catch((e: unknown) => e)) as GroqError;
    expect(error).toBeInstanceOf(GroqError);
    expect(error.status).toBe(401);
    expect(error.message).not.toContain('test-key-123');
  });

  it('throws on a reply with no message', async () => {
    const { baseUrl } = await standIn([{ body: { choices: [] } }]);
    await expect(client(baseUrl).send(request)).rejects.toThrow(GroqError);
  });
});
