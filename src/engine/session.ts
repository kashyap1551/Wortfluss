import { rng, type Random } from './random.ts';

export const MAX_ACTIVE = 3;
/** How many other cards should lie before Fill, the second Fill and Write. */
export const GAPS = [1, 3, 6] as const;
/** A failed test comes back after about this many other cards. */
export const RETRY_GAP = 2;

/** How a word went in a session: `clean` (nothing wrong), `almost` (a one-letter slip, and no other wrong answer) or `wrong`. */
export type Outcome = 'clean' | 'almost' | 'wrong';

export type CardKind = 'meet' | 'fill' | 'write';
export type Step = 0 | 1 | 2;

export interface Card {
  kind: CardKind;
  wordId: string;
  /** Which of the word's two sentences. */
  sentence: 0 | 1;
  /** Which of the three tests; null for a Meet card. */
  step: Step | null;
  /** An extra card on a word already passed, shown only so the last word is not asked twice in a row. Counts for nothing. */
  review: boolean;
}

export const cardKey = (card: Card): string => `${card.wordId}:${card.kind}:${card.sentence}`;

/** Fill with the sentence that was met, Fill with the other one, then Write the first one from its English. */
const TESTS = [
  { kind: 'fill', sentence: 0 },
  { kind: 'fill', sentence: 1 },
  { kind: 'write', sentence: 0 },
] as const;

interface Open {
  id: string;
  passed: Step;
  /** The card number from which this word's next test is due. */
  dueAt: number;
}

export interface SessionOptions {
  /** Words already met: no New word card, each word goes straight to its tests. */
  skipMeet?: boolean;
  /** Called when a word has passed all its tests, with how it went: a wrong answer outweighs an almost. */
  onDone?: (wordId: string, outcome: Outcome) => void;
}

export class Session {
  readonly wordIds: readonly string[];
  current: Card | null;
  private readonly random: Random;
  private waiting: string[];
  private open: Open[] = [];
  private done: string[] = [];
  private retried = new Set<string>();
  /** Words with a wrong answer, and words with a one-letter slip; both come back, only the first sends a word to box 1. */
  private wrong = new Set<string>();
  private slipped = new Set<string>();
  private shown = 0;
  private readonly options: SessionOptions;

  constructor(wordIds: readonly string[], seed: number, options: SessionOptions = {}) {
    this.options = options;
    this.wordIds = [...wordIds];
    this.waiting = [...wordIds];
    this.random = rng(seed);
    this.current = this.choose(null);
  }

  /** Tests passed out of all tests in the session. */
  get progress(): { passed: number; total: number } {
    const passed = this.done.length * TESTS.length + this.open.reduce((sum, word) => sum + word.passed, 0);
    return { passed, total: this.wordIds.length * TESTS.length };
  }

  needsRetry(wordId: string): boolean {
    return this.retried.has(wordId);
  }

  /** Finishes the current card and moves to the next. `passed` is ignored for a Meet card. A `slip` is a failed answer that was only one letter off. */
  answer(passed: boolean, slip = false): void {
    const card = this.current;
    if (!card) return;
    const index = this.shown++;
    const word = this.open.find((w) => w.id === card.wordId);
    if (card.kind === 'meet') {
      if (!word) this.open.push({ id: card.wordId, passed: 0, dueAt: index + 1 + GAPS[0] });
    } else if (!card.review && word) {
      if (!passed) {
        this.retried.add(word.id);
        (slip ? this.slipped : this.wrong).add(word.id);
        word.dueAt = index + 1 + RETRY_GAP;
      } else if (word.passed === 2) {
        this.open = this.open.filter((w) => w !== word);
        this.done.push(word.id);
        this.options.onDone?.(word.id, this.wrong.has(word.id) ? 'wrong' : this.slipped.has(word.id) ? 'almost' : 'clean');
      } else {
        word.passed = (word.passed + 1) as Step;
        word.dueAt = index + 1 + GAPS[word.passed];
      }
    }
    this.current = this.choose(card);
  }

  private choose(last: Card | null): Card | null {
    if (!this.waiting.length && !this.open.length) return null;
    const others = this.open.filter((w) => w.id !== last?.wordId);
    const due = others.filter((w) => w.dueAt <= this.shown);
    if (due.length) return this.test(this.earliest(due));
    if (this.waiting.length && this.open.length < MAX_ACTIVE) {
      const next = this.waiting.shift()!;
      if (!this.options.skipMeet) return this.meet(next);
      const word: Open = { id: next, passed: 0, dueAt: this.shown };
      this.open.push(word);
      return this.test(word);
    }
    if (others.length) return this.test(this.earliest(others));
    // Only the word just shown is left in progress.
    const finished = this.done.filter((id) => id !== last?.wordId);
    if (finished.length) return this.review(finished[Math.floor(this.random() * finished.length)]!);
    const next = this.test(this.open[0]!);
    return last && cardKey(next) === cardKey(last) ? this.meet(next.wordId) : next;
  }

  private earliest(words: Open[]): Open {
    const first = Math.min(...words.map((w) => w.dueAt));
    const tied = words.filter((w) => w.dueAt === first);
    return tied[Math.floor(this.random() * tied.length)]!;
  }

  private meet(wordId: string): Card {
    return { kind: 'meet', wordId, sentence: 0, step: null, review: false };
  }

  private test(word: Open): Card {
    return { ...TESTS[word.passed], wordId: word.id, step: word.passed, review: false };
  }

  private review(wordId: string): Card {
    return { kind: 'fill', wordId, sentence: this.random() < 0.5 ? 0 : 1, step: null, review: true };
  }
}
