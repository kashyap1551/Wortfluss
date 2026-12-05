import { describe, expect, it } from 'vitest';
import { cardKey, MAX_ACTIVE, Session, type Card } from '../../src/engine/session';

const ids = (n: number) => Array.from({ length: n }, (_, i) => `w${i}`);

/** Plays a whole session; `fails` decides which graded cards are answered wrongly. */
function play(session: Session, fails: (card: Card, turn: number) => boolean = () => false) {
  const log: { card: Card; passed: boolean }[] = [];
  for (let turn = 0; session.current; turn++) {
    if (turn > 2000) throw new Error('the session never ends');
    const card = session.current;
    const passed = card.kind === 'meet' || !fails(card, turn);
    log.push({ card, passed });
    session.answer(passed);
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
