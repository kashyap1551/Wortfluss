/** Keeps one model's calls inside its limits: waits out the minute, stops at the day. */
import { RateLimitError } from './groq.ts';

export interface Limits {
  /** Requests and tokens, per minute and per day. */
  rpm: number;
  rpd: number;
  tpm: number;
  tpd: number;
}

/** console.groq.com/docs/rate-limits, read 2026-12-05 (docs/DECISIONS.md). Limits are per model. */
export const LIMITS: Readonly<Record<string, Limits>> = {
  'openai/gpt-oss-120b': { rpm: 30, rpd: 1000, tpm: 8000, tpd: 200_000 },
  'openai/gpt-oss-20b': { rpm: 30, rpd: 1000, tpm: 8000, tpd: 200_000 },
};

export interface Clock {
  now(): number;
  sleep(ms: number): Promise<void>;
}

export interface Use {
  at: number;
  tokens: number;
}

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

export function pacer(limits: Limits, clock: Clock, history: readonly Use[] = []) {
  const uses: Use[] = history.map((u) => ({ ...u })).sort((a, b) => a.at - b.at);
  let current: Use | undefined;
  const total = (list: readonly Use[]) => list.reduce((sum, u) => sum + u.tokens, 0);

  return {
    /** Resolves when a call of about this many tokens may go; throws when the day's allowance would be passed. */
    async before(estimate: number): Promise<void> {
      for (;;) {
        const now = clock.now();
        const day = uses.filter((u) => now - u.at < DAY);
        if (day.length >= limits.rpd || total(day) + estimate > limits.tpd) {
          throw new RateLimitError(`by our own count: ${day.length} of ${limits.rpd} requests and ${total(day)} of ${limits.tpd} tokens used in 24 hours`, true);
        }
        const minute = day.filter((u) => now - u.at < MINUTE);
        if (minute.length === 0 || (minute.length < limits.rpm && total(minute) + estimate <= limits.tpm)) break;
        await clock.sleep(MINUTE - (now - minute[0]!.at));
      }
      current = { at: clock.now(), tokens: estimate };
      uses.push(current);
    },
    /** What the call really used. */
    after(tokens: number): void {
      if (current) current.tokens = tokens;
    },
  };
}
