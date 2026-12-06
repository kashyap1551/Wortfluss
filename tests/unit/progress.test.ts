import { afterEach, describe, expect, it } from 'vitest';
import { addDays, dayOf } from '../../src/progress/days';
import { BOX_DAYS, Progress, STORED_AS, read, type Store } from '../../src/progress/progress';

/** A store that is a plain object, and a clock the test turns. */
function setup(start = new Date(2026, 11, 6, 10, 0)) {
  const data = new Map<string, string>();
  const store: Store = { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => void data.set(key, value), removeItem: (key) => void data.delete(key) };
  const clock = { at: start };
  const make = () => new Progress(() => store, () => clock.at);
  return { data, store, clock, make, progress: make(), at: (y: number, m: number, d: number, h = 10, min = 0) => (clock.at = new Date(y, m - 1, d, h, min)) };
}

describe('days', () => {
  it('counts on the calendar across month ends, a year end and a leap day', () => {
    expect(addDays('2026-12-06', 30)).toBe('2027-01-05');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
});

describe('the boxes', () => {
  it('is due after 1, 3, 7, 14 and 30 days', () => {
    expect(BOX_DAYS).toEqual([1, 3, 7, 14, 30]);
  });

  it('puts a word met into box 1, due tomorrow', () => {
    const { progress } = setup();
    progress.meet('tisch');
    expect(progress.boxOf('tisch')).toBe(1);
    expect(progress.dueOf('tisch')).toBe('2026-12-07');
  });

  it('moves a word up one box for each clean review, and stays in box 5', () => {
    const { progress, at } = setup();
    progress.meet('tisch');
    const days: string[] = [];
    for (const [i, day] of ['2026-12-07', '2026-12-10', '2026-12-17', '2026-12-31', '2027-01-30', '2027-03-01'].entries()) {
      const [y, m, d] = day.split('-').map(Number) as [number, number, number];
      at(y, m, d);
      progress.review('tisch', 'clean');
      days.push(`${progress.boxOf('tisch')}:${progress.dueOf('tisch')}`);
      expect(i).toBeLessThan(6);
    }
    // Box n is due BOX_DAYS[n-1] days after the review that put it there.
    expect(days).toEqual(['2:2026-12-10', '3:2026-12-17', '4:2026-12-31', '5:2027-01-30', '5:2027-03-01', '5:2027-03-31']);
  });

  it('sends a word back to box 1 after a wrong answer, from any box', () => {
    const { progress } = setup();
    progress.meet('tisch');
    for (let i = 0; i < 3; i++) progress.review('tisch', 'clean');
    expect(progress.boxOf('tisch')).toBe(4);
    progress.review('tisch', 'wrong');
    expect(progress.boxOf('tisch')).toBe(1);
    expect(progress.dueOf('tisch')).toBe('2026-12-07');
  });

  it('keeps a word in its box after an almost: it does not move up and does not go back to box 1', () => {
    const { progress, at } = setup();
    progress.meet('tisch');
    for (let i = 0; i < 2; i++) progress.review('tisch', 'clean');
    expect(progress.boxOf('tisch')).toBe(3);
    at(2026, 12, 7);
    progress.review('tisch', 'almost');
    expect(progress.boxOf('tisch')).toBe(3);
    // Due again after the days of box 3, from the day of the review.
    expect(progress.dueOf('tisch')).toBe('2026-12-14');
  });

  it('keeps box 1 and box 5 as they are after an almost, and counts the word for the day', () => {
    const { progress } = setup();
    progress.meet('a');
    progress.review('a', 'almost');
    expect(progress.boxOf('a')).toBe(1);
    expect(progress.count).toBe(2);
    for (let i = 0; i < 5; i++) progress.review('a', 'clean');
    expect(progress.boxOf('a')).toBe(5);
    progress.review('a', 'almost');
    expect(progress.boxOf('a')).toBe(5);
  });

  it('leaves a word met before as it is when it is met again', () => {
    const { progress } = setup();
    progress.meet('tisch');
    progress.review('tisch', 'clean');
    progress.meet('tisch');
    expect(progress.boxOf('tisch')).toBe(2);
  });

  it('lists what is due, the longest waiting first, across a month', () => {
    const { progress, at } = setup();
    progress.meet('a'); // due 12-07
    at(2026, 12, 20);
    progress.meet('b'); // due 12-21
    at(2027, 1, 2);
    progress.meet('c'); // due 01-03
    expect(progress.due()).toEqual(['a', 'b']);
    at(2027, 1, 3);
    expect(progress.due()).toEqual(['a', 'b', 'c']);
    expect(progress.dueBy('2026-12-07')).toEqual(['a']);
    at(2026, 12, 6);
    expect(progress.due()).toEqual([]);
  });

  it('is due all the same on a day the learner was away, and a late review counts from that day', () => {
    const { progress, at } = setup();
    progress.meet('a');
    at(2027, 2, 1);
    expect(progress.due()).toEqual(['a']);
    progress.review('a', 'clean');
    expect(progress.dueOf('a')).toBe('2027-02-04');
  });
});

describe('the day and the streak', () => {
  it('counts words met and reviewed today, and starts again the next day', () => {
    const { progress, at } = setup();
    progress.meet('a');
    progress.meet('b');
    progress.review('a', 'clean');
    expect(progress.count).toBe(3);
    at(2026, 12, 7);
    expect(progress.count).toBe(0);
  });

  it('adds a day when the next day has a word, also across midnight', () => {
    const { progress, at } = setup();
    at(2026, 12, 6, 23, 50);
    progress.meet('a');
    expect(progress.streak).toBe(1);
    at(2026, 12, 7, 0, 10);
    expect(progress.streak).toBe(1); // yesterday's streak still stands while today has not begun
    progress.meet('b');
    expect(progress.streak).toBe(2);
    progress.meet('c');
    expect(progress.streak).toBe(2); // the same day twice is one day
    at(2026, 12, 8);
    progress.review('a', 'clean');
    expect(progress.streak).toBe(3);
  });

  it('starts again at 1 after a missed day, and is 0 while it is broken', () => {
    const { progress, at } = setup();
    progress.meet('a');
    at(2026, 12, 7);
    progress.review('a', 'clean');
    expect(progress.streak).toBe(2);
    at(2026, 12, 9);
    expect(progress.streak).toBe(0);
    progress.review('a', 'clean');
    expect(progress.streak).toBe(1);
  });

  describe('in the time zone of the browser', () => {
    const before = process.env.TZ;
    afterEach(() => {
      if (before === undefined) delete process.env.TZ;
      else process.env.TZ = before;
    });

    it('takes the day from the local clock, not from UTC', () => {
      const moment = new Date('2026-12-06T23:30:00Z');
      process.env.TZ = 'Pacific/Auckland'; // already 7 December
      expect(dayOf(moment)).toBe('2026-12-07');
      process.env.TZ = 'America/Los_Angeles'; // still 6 December
      expect(dayOf(moment)).toBe('2026-12-06');
    });

    it('does not lose or double a day where the clocks change', () => {
      process.env.TZ = 'Europe/Berlin';
      expect(addDays('2026-03-28', 1)).toBe('2026-03-29');
      expect(addDays('2026-03-28', 2)).toBe('2026-03-30');
      expect(addDays('2026-10-24', 2)).toBe('2026-10-26');
    });
  });
});

describe('what is kept', () => {
  it('keeps everything under one key with a version, and nothing a learner typed', () => {
    const { progress, data } = setup();
    progress.meet('tisch');
    progress.aloud = true;
    expect([...data.keys()]).toEqual([STORED_AS]);
    const kept = JSON.parse(data.get(STORED_AS)!);
    expect(Object.keys(kept).sort()).toEqual(['aloud', 'streak', 'today', 'version', 'words']);
    expect(kept.version).toBe(1);
    expect(kept.words).toEqual({ tisch: { box: 1, due: '2026-12-07' } });
    expect(kept.aloud).toBe(true);
  });

  it('comes back after a reload', () => {
    const { progress, make, at } = setup();
    progress.meet('tisch');
    progress.aloud = true;
    at(2026, 12, 7);
    const again = make();
    expect(again.has('tisch')).toBe(true);
    expect(again.due()).toEqual(['tisch']);
    expect(again.aloud).toBe(true);
    expect(again.streak).toBe(1);
  });

  it('starts empty where there is nothing, and says nothing', () => {
    const { progress } = setup();
    expect(progress.any).toBe(false);
    expect(progress.saved).toBe(true);
    expect(progress.takeNotice()).toBe(false);
  });

  it('starts empty from a broken text, and writes over it at the next save', () => {
    const { data, make } = setup();
    for (const text of ['{', 'null', '[]', '"x"', '12', '{"version":1,"words":5}']) {
      data.set(STORED_AS, text);
      const progress = make();
      expect(progress.any, text).toBe(false);
    }
    data.set(STORED_AS, '{');
    const progress = make();
    progress.meet('tisch');
    expect(JSON.parse(data.get(STORED_AS)!).words.tisch.box).toBe(1);
  });

  it('starts empty from an old or another version, as it cannot read it', () => {
    const { data, make } = setup();
    const old = { version: 0, words: { tisch: { box: 3, due: '2026-12-01' } }, today: { day: '2026-12-06', count: 4 }, streak: { last: '2026-12-06', days: 3 }, aloud: true };
    for (const version of [0, 2, '1', undefined]) {
      data.set(STORED_AS, JSON.stringify({ ...old, version }));
      const progress = make();
      expect(progress.any, String(version)).toBe(false);
      expect(progress.count).toBe(0);
      expect(progress.aloud).toBe(false);
    }
  });

  it('drops a bad entry and keeps the good ones', () => {
    const { data, make } = setup();
    data.set(STORED_AS, JSON.stringify({ version: 1, words: { ok: { box: 2, due: '2026-12-09' }, box: { box: 9, due: '2026-12-09' }, day: { box: 1, due: 'tomorrow' }, nothing: null }, aloud: 'yes' }));
    const progress = make();
    expect([...progress.met]).toEqual(['ok']);
    expect(progress.aloud).toBe(false);
  });

  it('keeps working in memory where the store throws, and says so once', () => {
    const throwing: Store = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
      removeItem: () => {
        throw new Error('blocked');
      },
    };
    const progress = new Progress(() => throwing, () => new Date(2026, 11, 6));
    expect(progress.saved).toBe(false);
    expect(progress.takeNotice()).toBe(true);
    expect(progress.takeNotice()).toBe(false);
    progress.meet('tisch');
    progress.review('tisch', 'clean');
    expect(progress.boxOf('tisch')).toBe(2);
    expect(progress.count).toBe(2);
    progress.forget();
    expect(progress.any).toBe(false);
  });

  it('keeps working where only the writing fails (a full store)', () => {
    const { data } = setup();
    const full: Store = { getItem: (key) => data.get(key) ?? null, setItem: () => { throw new Error('quota'); }, removeItem: () => {} };
    const progress = new Progress(() => full, () => new Date(2026, 11, 6));
    expect(progress.saved).toBe(true);
    progress.meet('tisch');
    expect(progress.saved).toBe(false);
    expect(progress.takeNotice()).toBe(true);
    expect(progress.has('tisch')).toBe(true);
  });

  it('works where the whole store is missing', () => {
    const progress = new Progress(() => {
      throw new Error('no localStorage');
    });
    progress.meet('a');
    expect(progress.has('a')).toBe(true);
  });

  it('forgets everything, here and in the store', () => {
    const { progress, data } = setup();
    progress.meet('tisch');
    progress.aloud = true;
    progress.forget();
    expect(progress.any).toBe(false);
    expect(progress.count).toBe(0);
    expect(progress.streak).toBe(0);
    expect(progress.aloud).toBe(false);
    expect(data.has(STORED_AS)).toBe(false);
  });

  it('reads nothing of a text that is not ours', () => {
    expect(read(null)).toBeNull();
    expect(read('{"version":1}')).toMatchObject({ words: {}, aloud: false });
  });
});
