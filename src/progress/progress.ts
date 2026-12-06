import type { Outcome } from '../engine/session.ts';
import { addDays, dayOf, isDay, type Day } from './days.ts';

/** A word moves up a box when answered right, stays where it is after a one-letter slip, and goes back to box 1 when wrong. Box n is due this many days after. */
export const BOX_DAYS = [1, 3, 7, 14, 30] as const;
export type Box = 1 | 2 | 3 | 4 | 5;
/** Words a day, new or reviewed. */
export const GOAL = 10;
/** The most words one review takes up; a longer wait is reviewed in more than one go. */
export const REVIEW_AT_MOST = 20;
export const STORED_AS = 'wortfluss.progress';
const VERSION = 1;

export interface Kept {
  version: typeof VERSION;
  /** Every word met: its box and the day it is next due. Nothing the learner types is kept. */
  words: Record<string, { box: Box; due: Day }>;
  /** Words counted towards the goal on `day`. */
  today: { day: Day; count: number };
  /** The last day on which a word counted, and the days in a row up to it. */
  streak: { last: Day | null; days: number };
  /** Read the new sentences aloud. */
  aloud: boolean;
}

export type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const empty = (): Kept => ({ version: VERSION, words: {}, today: { day: '', count: 0 }, streak: { last: null, days: 0 }, aloud: false });

const isBox = (value: unknown): value is Box => Number.isInteger(value) && (value as number) >= 1 && (value as number) <= 5;
const isCount = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0;

/** What a stored text holds, or null where it is not ours, broken or of another version. Bad entries are dropped one by one. */
export function read(text: string | null): Kept | null {
  if (text === null) return null;
  try {
    const data = JSON.parse(text) as Partial<Kept> | null;
    if (typeof data !== 'object' || data === null || data.version !== VERSION) return null;
    const kept = empty();
    for (const [id, entry] of Object.entries(data.words ?? {})) {
      if (entry && isBox(entry.box) && isDay(entry.due)) kept.words[id] = { box: entry.box, due: entry.due };
    }
    if (data.today && isDay(data.today.day) && isCount(data.today.count)) kept.today = { day: data.today.day, count: data.today.count };
    if (data.streak && isDay(data.streak.last) && isCount(data.streak.days)) kept.streak = { last: data.streak.last, days: data.streak.days };
    kept.aloud = data.aloud === true;
    return kept;
  } catch {
    return null;
  }
}

/**
 * What this browser keeps of the learner's progress: which words were met, when each is next due, the day's count, the
 * streak and one switch. All of it works in memory too, so that a browser that keeps nothing loses it only on reload.
 */
export class Progress {
  readonly #store: () => Store;
  readonly #now: () => Date;
  #kept: Kept = empty();
  #broken = false;
  #told = false;

  /** `store` is a function, because some browsers throw on the mere mention of localStorage. */
  constructor(store: () => Store, now: () => Date = () => new Date()) {
    this.#store = store;
    this.#now = now;
    try {
      this.#kept = read(store().getItem(STORED_AS)) ?? empty();
    } catch {
      this.#broken = true;
    }
  }

  /** Whether the browser can keep it. */
  get saved(): boolean {
    return !this.#broken;
  }

  /** True once, the first time something is found not to be kept: the screen then says so. */
  takeNotice(): boolean {
    if (!this.#broken || this.#told) return false;
    return (this.#told = true);
  }

  get today(): Day {
    return dayOf(this.#now());
  }

  /** Whether any word was ever met. */
  get any(): boolean {
    return Object.keys(this.#kept.words).length > 0;
  }

  has(id: string): boolean {
    return id in this.#kept.words;
  }

  /** Ids of every word met. */
  get met(): ReadonlySet<string> {
    return new Set(Object.keys(this.#kept.words));
  }

  boxOf(id: string): Box | null {
    return this.#kept.words[id]?.box ?? null;
  }

  dueOf(id: string): Day | null {
    return this.#kept.words[id]?.due ?? null;
  }

  /** A word met for the first time: box 1, due tomorrow, and it counts for today. One met before is left as it is. */
  meet(id: string): void {
    if (this.has(id)) return;
    this.#kept.words[id] = { box: 1, due: addDays(this.today, BOX_DAYS[0]) };
    this.#count();
    this.#save();
  }

  /** A word met before and now finished again: up a box if `clean`, in the same box after an `almost`, box 1 if `wrong`. It counts for today. */
  review(id: string, outcome: Outcome): void {
    const entry = this.#kept.words[id];
    if (!entry) return this.meet(id);
    const box = outcome === 'clean' ? (Math.min(entry.box + 1, 5) as Box) : outcome === 'almost' ? entry.box : 1;
    this.#kept.words[id] = { box, due: addDays(this.today, BOX_DAYS[box - 1]!) };
    this.#count();
    this.#save();
  }

  /** The words due today or before, the longest waiting first. */
  due(): string[] {
    return this.dueBy(this.today);
  }

  /** The words due on `day` or before. */
  dueBy(day: Day): string[] {
    return Object.entries(this.#kept.words)
      .filter(([, entry]) => entry.due <= day)
      .sort(([a, x], [b, y]) => (x.due < y.due ? -1 : x.due > y.due ? 1 : a < b ? -1 : 1))
      .map(([id]) => id);
  }

  /** Words counted today. */
  get count(): number {
    return this.#kept.today.day === this.today ? this.#kept.today.count : 0;
  }

  /** Days in a row up to today, or up to yesterday while today has not begun; 0 once a day has been missed. */
  get streak(): number {
    const { last, days } = this.#kept.streak;
    return last === this.today || last === addDays(this.today, -1) ? days : 0;
  }

  get aloud(): boolean {
    return this.#kept.aloud;
  }

  set aloud(on: boolean) {
    this.#kept.aloud = on;
    this.#save();
  }

  /** Everything is forgotten, here and in the browser. */
  forget(): void {
    this.#kept = empty();
    try {
      this.#store().removeItem(STORED_AS);
    } catch {
      this.#broken = true;
    }
  }

  #count(): void {
    const today = this.today;
    this.#kept.today = { day: today, count: this.count + 1 };
    const { last, days } = this.#kept.streak;
    if (last === today) return;
    this.#kept.streak = { last: today, days: last === addDays(today, -1) ? days + 1 : 1 };
  }

  #save(): void {
    try {
      this.#store().setItem(STORED_AS, JSON.stringify(this.#kept));
    } catch {
      this.#broken = true;
    }
  }
}
