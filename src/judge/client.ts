/** Asks our own server what it thinks of a Write answer that is not the expected sentence. */

export interface Question {
  en: string;
  ref: string;
  answer: string;
}

export type Opinion = { verdict: 'correct' } | { verdict: 'wrong'; explanation: string; better: string };

/** The same as one visitor's day on the server, so an honest learner stops here and not there. */
export const BROWSER_PER_DAY = 30;
const MOST_CHARACTERS = 200;
/** A little longer than the server waits for the model. */
const TIMEOUT_MS = 10_000;
const STORED_AS = 'wortfluss.aiChecks';

export interface ClientDeps {
  fetch: typeof fetch;
  /** A function, because some browsers throw on the mere mention of localStorage. */
  storage: () => Pick<Storage, 'getItem' | 'setItem'>;
  now: () => number;
}

const browser: ClientDeps = {
  fetch: (...args) => fetch(...args),
  storage: () => localStorage,
  now: () => Date.now(),
};

/** One number for today (UTC), kept in the browser; in memory too, where the browser keeps nothing. */
function counter({ storage, now }: ClientDeps): () => boolean {
  let memory = { day: '', used: 0 };
  return () => {
    const day = new Date(now()).toISOString().slice(0, 10);
    let used = memory.day === day ? memory.used : 0;
    try {
      const kept = JSON.parse(storage().getItem(STORED_AS) ?? 'null') as { day?: unknown; used?: unknown } | null;
      if (kept?.day === day && typeof kept.used === 'number') used = Math.max(used, kept.used);
    } catch {
      // No storage, or something else in it: the count in memory has to do.
    }
    if (used >= BROWSER_PER_DAY) return false;
    memory = { day, used: used + 1 };
    try {
      storage().setItem(STORED_AS, JSON.stringify(memory));
    } catch {
      // As above.
    }
    return true;
  };
}

function read(body: unknown): Opinion | null {
  if (typeof body !== 'object' || body === null) return null;
  const { verdict, explanation, better } = body as Record<string, unknown>;
  if (verdict === 'correct') return { verdict };
  if (verdict === 'wrong' && typeof explanation === 'string' && typeof better === 'string' && explanation && better) return { verdict, explanation, better };
  return null;
}

/** null: no opinion (a limit, a failure, too long). The caller then keeps to the code check. */
export function judgeClient(deps: ClientDeps = browser): (question: Question) => Promise<Opinion | null> {
  const mayAsk = counter(deps);
  return async ({ en, ref, answer }) => {
    if (answer.length > MOST_CHARACTERS || !mayAsk()) return null;
    try {
      const response = await deps.fetch('/api/judge', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ en, ref, answer }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      return response.ok ? read(await response.json()) : null;
    } catch {
      return null;
    }
  };
}
