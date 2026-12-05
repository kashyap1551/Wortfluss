import { describe, expect, it } from 'vitest';
import { RateLimitError } from '../../server/ai/groq.ts';
import { pacer } from '../../server/ai/pace.ts';

const limits = { rpm: 3, rpd: 10, tpm: 1000, tpd: 5000 };

function clock(start = 1_000_000_000) {
  let time = start;
  const waits: number[] = [];
  return { now: () => time, sleep: async (ms: number) => { waits.push(ms); time += ms; }, waits };
}

describe('pacing', () => {
  it('waits when the tokens of the last minute are used up', async () => {
    const c = clock();
    const pace = pacer(limits, c);
    await pace.before(600);
    pace.after(600);
    await pace.before(600);
    expect(c.waits).toEqual([60_000]);
  });

  it('counts what a call really used', async () => {
    const c = clock();
    const pace = pacer(limits, c);
    await pace.before(100);
    pace.after(950);
    await pace.before(100);
    expect(c.waits).toEqual([60_000]);
  });

  it('waits when the requests of the last minute are used up', async () => {
    const c = clock();
    const pace = pacer(limits, c);
    for (let i = 0; i < 4; i++) {
      await pace.before(1);
      pace.after(1);
    }
    expect(c.waits).toEqual([60_000]);
  });

  it('lets a single large call through when the minute is empty', async () => {
    const c = clock();
    await pacer(limits, c).before(1500);
    expect(c.waits).toEqual([]);
  });

  it('stops at the daily limits, counting earlier runs of the last day only', async () => {
    const c = clock();
    const recent = Array.from({ length: 10 }, () => ({ at: c.now() - 3_600_000, tokens: 1 }));
    await expect(pacer(limits, c, recent).before(1)).rejects.toMatchObject({ daily: true });
    await expect(pacer(limits, c, [{ at: c.now() - 3_600_000, tokens: 4900 }]).before(200)).rejects.toBeInstanceOf(RateLimitError);
    await expect(pacer(limits, c, [{ at: c.now() - 25 * 3_600_000, tokens: 4900 }]).before(200)).resolves.toBeUndefined();
    expect(c.waits).toEqual([]);
  });
});
