import { describe, expect, it, vi } from 'vitest';
import { BROWSER_PER_DAY, judgeClient } from '../../src/judge/client.ts';

const input = { en: 'I live in Berlin.', ref: 'Ich wohne in Berlin.', answer: 'Ich lebe in Berlin.' };
const wrong = { verdict: 'wrong', explanation: 'The verb is wrong.', better: 'Ich wohne in Berlin.' };

function memory(): Pick<Storage, 'getItem' | 'setItem'> {
  const items = new Map<string, string>();
  return { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => void items.set(key, value) };
}

function setup(reply: () => Promise<Response> = async () => Response.json({ verdict: 'correct' }), storage: () => Pick<Storage, 'getItem' | 'setItem'> = (() => {
  const kept = memory();
  return () => kept;
})()) {
  const send = vi.fn<(url: unknown, init?: RequestInit) => Promise<Response>>(() => reply());
  let time = Date.UTC(2026, 11, 5, 12);
  const deps = { fetch: send as unknown as typeof fetch, storage, now: () => time };
  return { send, ask: judgeClient(deps), again: () => judgeClient(deps), pass: (ms: number) => (time += ms) };
}

describe('asking the judge from the browser', () => {
  it('sends the three texts, and nothing else, to its own server', async () => {
    const s = setup();
    await expect(s.ask(input)).resolves.toEqual({ verdict: 'correct' });
    const [url, init] = s.send.mock.calls[0]!;
    expect(url).toBe('/api/judge');
    expect(init!.method).toBe('POST');
    expect(JSON.parse(String(init!.body))).toEqual(input);
    expect(init!.signal).toBeInstanceOf(AbortSignal);
  });

  it('reads a wrong verdict', async () => {
    await expect(setup(async () => Response.json(wrong)).ask(input)).resolves.toEqual(wrong);
  });

  it('has no opinion at a limit, on a failure or on a strange reply', async () => {
    const replies = [
      async () => Response.json({ error: 'limit' }, { status: 429 }),
      async () => new Response('<html>not found</html>', { status: 404 }),
      async () => new Response('<html></html>'),
      async () => Response.json({ verdict: 'maybe' }),
      async () => Response.json({ verdict: 'wrong' }),
      async () => Response.json(null),
      async () => { throw new TypeError('offline'); },
    ];
    for (const reply of replies) await expect(setup(reply).ask(input)).resolves.toBeNull();
  });

  it('does not ask about an answer longer than the server takes', async () => {
    const s = setup();
    await expect(s.ask({ ...input, answer: 'a'.repeat(201) })).resolves.toBeNull();
    expect(s.send).not.toHaveBeenCalled();
  });

  it('stops at its own count for the day, also after a reload, and starts again the next day', async () => {
    const s = setup();
    expect(BROWSER_PER_DAY).toBe(30);
    for (let i = 0; i < BROWSER_PER_DAY; i++) await expect(s.ask(input)).resolves.not.toBeNull();
    await expect(s.ask(input)).resolves.toBeNull();
    await expect(s.again()(input)).resolves.toBeNull();
    expect(s.send).toHaveBeenCalledTimes(BROWSER_PER_DAY);
    s.pass(24 * 60 * 60_000);
    await expect(s.ask(input)).resolves.not.toBeNull();
  });

  it('works, and still counts, where the browser gives no storage', async () => {
    const s = setup(undefined, () => { throw new Error('SecurityError'); });
    for (let i = 0; i < BROWSER_PER_DAY; i++) await expect(s.ask(input)).resolves.not.toBeNull();
    await expect(s.ask(input)).resolves.toBeNull();
  });

  it('survives rubbish in storage', async () => {
    const s = setup(undefined, () => ({ getItem: () => '{{', setItem: () => { throw new Error('full'); } }));
    await expect(s.ask(input)).resolves.toEqual({ verdict: 'correct' });
  });
});
