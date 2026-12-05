import { headword } from '../content/text.ts';
import type { Sentence, Word } from '../content/types.ts';
import { shuffle, type Random } from '../engine/random.ts';
import { LEADING, matchTyping } from './match.ts';

/** Sentences fill this share of the time, in hundredths; single words fill the rest. */
const SENTENCES = 85;

/** What is on the line to be typed: a sentence, or a single word as the summary heads it. */
export interface Line {
  de: string;
  en: string;
}

/**
 * One run of typing, without a screen. The clock starts with the first key. A finished line brings the next one
 * by itself. When the sentences' share of the time has gone, the sentence on screen is finished first, and then
 * single words follow, none of them twice.
 */
export class TypingRun {
  /** Finished lines only, in the order typed. */
  readonly typedSentences: Sentence[] = [];
  readonly typedWords: Word[] = [];
  readonly #sentences: readonly Sentence[];
  readonly #words: readonly Word[];
  readonly #total: number;
  readonly #now: () => number;
  #deadline: number | null = null;
  #sentence = 0;
  #word = 0;
  #inWords = false;
  /** The line came by itself: a key left over from the one before may still arrive. */
  #followed = false;
  #line: Line;

  constructor(bank: { sentences: readonly Sentence[]; words: readonly Word[] }, random: Random, minutes: number, now: () => number = Date.now) {
    this.#sentences = shuffle(bank.sentences, random);
    this.#words = shuffle(bank.words, random);
    this.#total = minutes * 60_000;
    this.#now = now;
    this.#line = this.#sentences[0]!;
  }

  get current(): Line {
    return this.#line;
  }

  /** The sentence after this one; none once single words are next. */
  get upcoming(): Line | null {
    return this.#inWords || this.#wordsDue ? null : this.#sentences[(this.#sentence + 1) % this.#sentences.length]!;
  }

  get inWords(): boolean {
    return this.#inWords;
  }

  get started(): boolean {
    return this.#deadline !== null;
  }

  /** Milliseconds left. */
  get left(): number {
    return this.#deadline === null ? this.#total : Math.max(0, this.#deadline - this.#now());
  }

  get over(): boolean {
    return this.#deadline !== null && this.left === 0;
  }

  get #wordsDue(): boolean {
    return this.#deadline !== null && this.left * 100 <= this.#total * (100 - SENTENCES);
  }

  /** Takes what the field holds, moves on past every finished line, and returns what the field should hold now. */
  type(value: string): string {
    let input = this.#followed ? value.replace(LEADING, '') : value;
    if (input && this.#deadline === null) this.#deadline = this.#now() + this.#total;
    for (;;) {
      const state = matchTyping(this.#line.de, input);
      if (!state.done) return input;
      this.#advance();
      input = input.slice(state.used).replace(LEADING, '');
    }
  }

  #advance(): void {
    if (this.#inWords) {
      this.typedWords.push(this.#words[this.#word % this.#words.length]!);
      this.#word += 1;
    } else {
      this.typedSentences.push(this.#sentences[this.#sentence % this.#sentences.length]!);
      if (this.#wordsDue) this.#inWords = true;
      else this.#sentence += 1;
    }
    this.#followed = true;
    if (this.#inWords) {
      const word = this.#words[this.#word % this.#words.length]!;
      this.#line = { de: headword(word), en: word.en };
    } else this.#line = this.#sentences[this.#sentence % this.#sentences.length]!;
  }
}
