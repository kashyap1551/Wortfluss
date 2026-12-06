import { describe, expect, it } from 'vitest';
import { cardKey, MAX_ACTIVE, Session, type Card, type Outcome } from '../../src/engine/session';

const ids = (n: number) => Array.from({ length: n }, (_, i) => `w${i}`);

/** Plays a whole session; `fails` decides which graded cards are answered wrongly. */
function play(session: Session, fails: (card: Card, turn: number) => boolean = () => false, slips: (card: Card, turn: number) => boolean = () => false) {
  const log: { card: Card; passed: boolean }[] = [];
  for (let turn = 0; session.current; turn++) {
    if (turn > 2000) throw new Error('the session never ends');
    const card = session.current;
    const passed = card.kind === 'meet' || !fails(card, turn);
    log.push({ card, passed });
    session.answer(passed, !passed && slips(card, turn));
  }
  return log;
}

const seeds = Array.from({ length: 60 }, (_, i) => i + 1);
const randomFails = (seed: number) => (_: Card, turn: number) => (turn * 7919 + seed * 104729) % 5 < 2;

describe('session engine', () => {
  it('makes every word pass Fill, Fill, Write in that order, after meeting it', () => {
    for (const seed of seeds) {
      for (const n of [1, 2, 5, 10, 20]) {
        const log = play(new Session(ids(n), seed), randomFails(seed));
        for (const id of ids(n)) {
          const own = log.filter((e) => e.card.wordId === id && !e.card.review);
          expect(own[0]!.card.kind).toBe('meet');
          const passed = own.filter((e) => e.passed && e.card.kind !== 'meet').map((e) => `${e.card.kind}${e.card.step}`);
          expect(passed).toEqual(['fill0', 'fill1', 'write2']);
        }
      }
    }
  });

  it('asks Fill with sentence 0, then Fill with sentence 1, then Write with sentence 0', () => {
    const log = play(new Session(ids(5), 3));
    const own = log.filter((e) => e.card.wordId === 'w0' && !e.card.review).map((e) => [e.card.kind, e.card.sentence]);
    expect(own).toEqual([['meet', 0], ['fill', 0], ['fill', 1], ['write', 0]]);
  });

  it('brings a wrong answer back, a few cards later, as the same test, and does not count it', () => {
    const session = new Session(ids(5), 11);
    let failedAt = -1;
    const log = play(session, (card, turn) => {
      if (failedAt === -1 && card.kind === 'fill') {
        failedAt = turn;
        return true;
      }
      return false;
    });
    const failed = log[failedAt]!.card;
    const next = log.findIndex((e, i) => i > failedAt && cardKey(e.card) === cardKey(failed));
    expect(next - failedAt - 1).toBeGreaterThanOrEqual(1);
    expect(next - failedAt - 1).toBeLessThanOrEqual(3);
    expect(log.slice(failedAt + 1, next).some((e) => e.card.wordId === failed.wordId)).toBe(false);
    expect(session.needsRetry(failed.wordId)).toBe(true);
    expect(ids(5).filter((id) => session.needsRetry(id))).toEqual([failed.wordId]);
  });

  it('does not move progress on a wrong answer', () => {
    const session = new Session(ids(5), 4);
    session.answer(true);
    while (session.current!.kind === 'meet') session.answer(true);
    const before = session.progress.passed;
    session.answer(false);
    expect(session.progress.passed).toBe(before);
    expect(session.progress.total).toBe(15);
  });

  it('never shows the same card twice in a row, and the same word only when nothing else exists', () => {
    for (const seed of seeds) {
      for (const n of [1, 2, 3, 5, 10]) {
        const log = play(new Session(ids(n), seed), randomFails(seed));
        for (let i = 1; i < log.length; i++) {
          expect(cardKey(log[i]!.card)).not.toBe(cardKey(log[i - 1]!.card));
          if (n > 1 && i > 3) expect(log[i]!.card.wordId).not.toBe(log[i - 1]!.card.wordId);
        }
      }
    }
  });

  it('ends even when one word keeps failing', () => {
    let fails = 0;
    const log = play(new Session(ids(1), 2), (card) => card.kind === 'write' && fails++ < 8);
    expect(log.filter((e) => e.card.kind === 'write')).toHaveLength(9);
  });

  it('keeps at most 3 words in progress', () => {
    for (const seed of seeds) {
      const open = new Set<string>();
      const session = new Session(ids(20), seed);
      const fails = randomFails(seed);
      for (let turn = 0; session.current; turn++) {
        const card = session.current;
        if (card.kind === 'meet') open.add(card.wordId);
        expect(open.size).toBeLessThanOrEqual(MAX_ACTIVE);
        const passed = card.kind === 'meet' || !fails(card, turn);
        session.answer(passed);
        if (passed && card.kind === 'write' && !card.review) open.delete(card.wordId);
      }
    }
  });

  it('meets a new word when nothing is due', () => {
    const session = new Session(ids(5), 1);
    const first = session.current!;
    session.answer(true);
    expect(session.current!.kind).toBe('meet');
    expect(session.current!.wordId).not.toBe(first.wordId);
  });

  it('spaces the three tests further and further apart', () => {
    const log = play(new Session(ids(20), 8));
    const at = (id: string) => log.flatMap((e, i) => (e.card.wordId === id && !e.card.review ? [i] : []));
    const [meet, fill1, fill2, write] = at('w5') as [number, number, number, number];
    expect(fill1 - meet - 1).toBeGreaterThanOrEqual(1);
    expect(fill2 - fill1 - 1).toBeGreaterThanOrEqual(2);
    expect(write - fill2 - 1).toBeGreaterThanOrEqual(4);
  });

  it('ends when every word has passed', () => {
    const session = new Session(ids(10), 5);
    play(session);
    expect(session.current).toBeNull();
    expect(session.progress).toEqual({ passed: 30, total: 30 });
  });

  it('gives the same session for the same seed', () => {
    const run = (seed: number) => play(new Session(ids(10), seed), randomFails(1)).map((e) => cardKey(e.card));
    expect(run(42)).toEqual(run(42));
    expect(seeds.some((s) => run(s).join() !== run(42).join())).toBe(true);
  });
});

describe('a review: words already met, with no New word card', () => {
  const review = (n: number, seed: number, onDone?: (id: string, outcome: Outcome) => void) => new Session(ids(n), seed, { skipMeet: true, onDone });

  it('starts at once with a test of a word, and never shows a Meet card', () => {
    for (const seed of seeds) {
      const log = play(review(6, seed), randomFails(seed));
      expect(log.some((e) => e.card.kind === 'meet')).toBe(false);
      expect(log[0]!.card.kind).toBe('fill');
    }
  });

  it('asks each word Fill with both of its sentences, then Write', () => {
    const log = play(review(5, 3));
    for (const id of ids(5)) {
      const own = log.filter((e) => e.card.wordId === id && !e.card.review).map((e) => [e.card.kind, e.card.sentence]);
      expect(own).toEqual([['fill', 0], ['fill', 1], ['write', 0]]);
    }
  });

  it('keeps at most three words in progress, and takes the words in the order given', () => {
    const finished: string[] = [];
    const session = review(8, 2, (id) => finished.push(id));
    const seen: string[] = [];
    while (session.current) {
      const id = session.current.wordId;
      if (!seen.includes(id)) seen.push(id);
      expect(seen.filter((s) => !finished.includes(s)).length).toBeLessThanOrEqual(MAX_ACTIVE);
      session.answer(true);
    }
    expect(seen).toEqual(ids(8));
  });

  it('tells, for each word, when it is finished and whether it had a wrong answer on the way', () => {
    const done: [string, Outcome][] = [];
    let failed = false;
    const log = play(review(5, 7, (id, outcome) => done.push([id, outcome])), (card) => card.wordId === 'w2' && card.kind === 'fill' && card.step === 1 && !failed && (failed = true));
    expect(done).toHaveLength(5);
    expect(new Set(done.map(([id]) => id))).toEqual(new Set(ids(5)));
    expect(Object.fromEntries(done)).toEqual({ w0: 'clean', w1: 'clean', w2: 'wrong', w3: 'clean', w4: 'clean' });
    expect(log.length).toBeGreaterThan(15);
  });

  it('tells it the same in a session that starts with Meet cards', () => {
    const done: [string, Outcome][] = [];
    play(new Session(ids(4), 5, { onDone: (id, outcome) => done.push([id, outcome]) }));
    expect(done.map(([, outcome]) => outcome)).toEqual(['clean', 'clean', 'clean', 'clean']);
  });

  it('counts a word with a wrong answer as not clean even when the retry passes', () => {
    const done: [string, Outcome][] = [];
    let first = true;
    play(review(3, 1, (id, outcome) => done.push([id, outcome])), (card) => {
      if (first && card.wordId === 'w0') return (first = false), true;
      return false;
    });
    expect(done.find(([id]) => id === 'w0')![1]).toBe('wrong');
  });

  it('tells an almost when the only failed answers were one-letter slips, and the word still comes back', () => {
    const done: [string, Outcome][] = [];
    let first = true;
    const log = play(
      review(3, 1, (id, outcome) => done.push([id, outcome])),
      (card) => card.wordId === 'w0' && first && !(first = false),
      () => true,
    );
    expect(done.find(([id]) => id === 'w0')![1]).toBe('almost');
    expect(done.filter(([id]) => id !== 'w0').map(([, outcome]) => outcome)).toEqual(['clean', 'clean']);
    // The slip came back once more, as a wrong answer does: the word was asked four times, not three.
    expect(log.filter((e) => e.card.wordId === 'w0' && !e.card.review)).toHaveLength(4);
  });

  it('lets a wrong answer decide when a word had both an almost and a wrong answer, in either order', () => {
    for (const slipFirst of [true, false]) {
      const done: [string, Outcome][] = [];
      let turns = 0;
      play(
        review(1, 1, (id, outcome) => done.push([id, outcome])),
        (card) => card.wordId === 'w0' && ++turns <= 2 && !card.review,
        () => (slipFirst ? turns === 1 : turns === 2),
      );
      expect(done).toEqual([['w0', 'wrong']]);
    }
  });
});
