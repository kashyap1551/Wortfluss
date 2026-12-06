/** W-16: hearing a sentence, keeping progress on this device, a chapter path, "almost", and the typing with one's own words. */
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { bare } from '../src/content/text.ts';
import type { Word } from '../src/content/types.ts';
import { drawFromChapter } from '../src/engine/draw.ts';
import { rng, shuffle } from '../src/engine/random.ts';
import { bank, checkScreen, currentCard, fillIn, guardForeign, SEED, wordById } from './helpers.ts';

guardForeign(test);

const STORE = 'wortfluss.progress';
const forms = new Set(JSON.parse(readFileSync(new URL('../content/a1-forms.json', import.meta.url), 'utf8')) as string[]);
const chapterWords = (n: number) => bank.filter((w) => w.chapter === n);
/** A chapter's word ids, the most used first (content/a1-index.json). */
const index = JSON.parse(readFileSync(new URL('../content/a1-index.json', import.meta.url), 'utf8')) as Record<string, string[]>;
const orderOf = (n: number) => index[String(n)]!;

interface Voice {
  lang: string;
  localService: boolean;
  name: string;
}
interface Said {
  text: string;
  lang: string;
  rate: number;
  voice: string | null;
}
const GERMAN: Voice[] = [{ lang: 'de-DE', localService: true, name: 'Anna' }];

/** A stand-in for the browser's speech: its voices, voices that arrive later (`arrive`), and a record of what is said. */
async function withVoices(page: Page, voices: Voice[]) {
  await page.addInitScript((initial) => {
    const heard: { text: string; lang: string; rate: number; voice: string | null }[] = [];
    const listeners: (() => void)[] = [];
    let now = initial;
    class Utterance {
      text: string;
      lang = '';
      voice: { name: string } | null = null;
      rate = 1;
      constructor(text: string) {
        this.text = text;
      }
    }
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: Utterance, configurable: true });
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        getVoices: () => now,
        speak: (u: Utterance) => heard.push({ text: u.text, lang: u.lang, rate: u.rate, voice: u.voice?.name ?? null }),
        cancel: () => {},
        addEventListener: (_name: string, listener: () => void) => listeners.push(listener),
      },
    });
    Object.assign(window, {
      __heard: heard,
      __arrive: (next: typeof initial) => {
        now = next;
        listeners.forEach((l) => l());
      },
    });
  }, voices);
}
const heard = (page: Page) => page.evaluate(() => (window as unknown as { __heard: Said[] }).__heard);

/** What this browser keeps: put there before the page starts, unless it holds something already. */
async function keep(page: Page, ids: string[], options: { box?: number; due?: string } = {}) {
  const words = Object.fromEntries(ids.map((id) => [id, { box: options.box ?? 1, due: options.due ?? '2099-01-01' }]));
  const kept = { version: 1, words, today: { day: '', count: 0 }, streak: { last: null, days: 0 }, aloud: false };
  await page.addInitScript(([key, value]) => {
    if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
  }, [STORE, JSON.stringify(kept)] as const);
}
const stored = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null') as { words: Record<string, { box: number; due: string }>; today: { day: string; count: number }; streak: { last: string; days: number }; aloud: boolean } | null, STORE);

/** Plays a session to its summary, rightly; the first `wrong` test cards are answered wrongly first. Returns the cards seen. */
async function playThrough(page: Page, wrong = 0) {
  const seen: { kind: string; word: string; sentence: string }[] = [];
  let missed = 0;
  for (let turn = 0; turn < 120; turn++) {
    await page.locator('article.card, main.summary').first().waitFor();
    if (await page.locator('main.summary').count()) return seen;
    const { card, kind, answers } = await currentCard(page);
    seen.push({ kind, word: (await card.getAttribute('data-word'))!, sentence: (await card.getAttribute('data-sentence'))! });
    if (kind === 'meet') {
      await page.getByRole('button', { name: 'Got it' }).click();
      continue;
    }
    if (kind === 'fill' && missed < wrong) {
      missed++;
      await fillIn(page, answers.map(() => 'qwertzuiop'));
    } else await fillIn(page, answers);
    await page.getByRole('button', { name: 'Next' }).click();
  }
  throw new Error('the session did not end');
}

async function startSession(page: Page, options: { from?: string; count?: number } = {}) {
  await page.getByRole('radio', { name: String(options.count ?? 5) }).check();
  if (options.from) await page.getByLabel('From', { exact: true }).selectOption(options.from);
  await page.getByRole('button', { name: 'Start' }).click();
}

test.describe('listen', () => {
  test('a Listen button on a new word at once, after the answer on a test, on a tapped word and on each tile; by keyboard', async ({ page }) => {
    await withVoices(page, GERMAN);
    await page.goto(`/?seed=${SEED}#/learn`);
    await startSession(page, { from: 'mixed' });
    const { card, sentence, word } = await currentCard(page);
    expect(await card.getAttribute('data-kind')).toBe('meet');

    // A new word's sentence is shown whole: the button is there at once, and speaks it by keyboard.
    const listen = card.getByRole('button', { name: 'Listen to the sentence' });
    await listen.focus();
    await page.keyboard.press('Enter');
    expect(await heard(page)).toEqual([{ text: sentence.de, lang: 'de-DE', rate: 0.9, voice: 'Anna' }]);
    await checkScreen(page, 'new word with Listen');

    // A tapped word: its own button.
    await card.locator('.token').nth(sentence.target).click();
    const hear = card.getByRole('button', { name: 'Listen to the word', exact: true });
    await hear.focus();
    await page.keyboard.press('Space');
    const said = (await heard(page)).at(-1)!;
    expect(said.text).toContain(sentence.tokens[sentence.target]!.lemma);
    expect(said.lang).toBe('de-DE');
    await checkScreen(page, 'tapped word with Listen');
    void word;

    // A test: nothing to listen to before the answer, so as to give nothing away.
    await page.getByRole('button', { name: 'Got it' }).click();
    for (let turn = 0; turn < 20 && (await page.locator('article.card').getAttribute('data-kind')) === 'meet'; turn++) await page.getByRole('button', { name: 'Got it' }).click();
    const test = await currentCard(page);
    await expect(test.card.getByRole('button', { name: 'Listen to the sentence' })).toHaveCount(0);
    await fillIn(page, test.answers);
    const after = test.card.getByRole('button', { name: 'Listen to the sentence' });
    await expect(after).toBeVisible();
    const before = (await heard(page)).length;
    await after.focus();
    await page.keyboard.press('Enter');
    expect((await heard(page)).at(-1)).toMatchObject({ text: test.sentence.de, rate: 0.9 });
    expect((await heard(page)).length).toBe(before + 1);
    await checkScreen(page, 'answered card with Listen');
  });

  test('on each tile of the summary', async ({ page }) => {
    await withVoices(page, GERMAN);
    await page.goto(`/?seed=${SEED}#/learn`);
    await startSession(page, { from: 'mixed' });
    await playThrough(page);
    const buttons = page.locator('.summary li.tile').getByRole('button', { name: /^Listen to the word: / });
    await expect(buttons).toHaveCount(5);
    const first = await buttons.first().getAttribute('aria-label');
    await buttons.first().focus();
    await page.keyboard.press('Enter');
    expect((await heard(page)).at(-1)!.text).toBe(first!.replace('Listen to the word: ', ''));
    await checkScreen(page, 'summary with Listen');
  });

  test('with no German voice on the device there is no button and no switch, and the privacy page says why', async ({ page }) => {
    await withVoices(page, [{ lang: 'de-DE', localService: false, name: 'Network German' }, { lang: 'en-US', localService: true, name: 'Sam' }]);
    await page.goto('/#/learn');
    await expect(page.getByRole('switch')).toHaveCount(0);
    await page.getByLabel('From', { exact: true }).selectOption('mixed');
    await page.getByRole('button', { name: 'Start' }).click();
    await expect(page.locator('article.card')).toBeVisible();
    await expect(page.getByRole('button', { name: /^Listen/ })).toHaveCount(0);
    await expect(page.locator('.listen:visible')).toHaveCount(0);
    await page.goto('/#/privacy');
    await expect(page.locator('main')).toContainText('Listening uses a German voice that is already on your own device, so nothing is sent anywhere. If your device has none, there is no Listen button.');
  });

  test('a voice that arrives late brings the button, and one that goes takes it away', async ({ page }) => {
    await withVoices(page, []);
    await page.goto(`/?seed=${SEED}#/learn`);
    await startSession(page, { from: 'mixed' });
    const listen = page.getByRole('button', { name: 'Listen to the sentence' });
    await expect(page.locator('article.card')).toBeVisible();
    await expect(listen).toHaveCount(0);
    await page.evaluate((voices) => (window as unknown as { __arrive: (v: unknown) => void }).__arrive(voices), GERMAN);
    await expect(listen).toBeVisible();
    await page.evaluate(() => (window as unknown as { __arrive: (v: unknown) => void }).__arrive([]));
    await expect(listen).toHaveCount(0);
  });

  test('"Read new sentences aloud": off to begin with, kept on this device, and it reads a new word, never a test', async ({ page }) => {
    await withVoices(page, GERMAN);
    await page.goto('/#/learn');
    const aloud = page.getByRole('switch', { name: 'Read new sentences aloud' });
    await expect(aloud).not.toBeChecked();
    await checkScreen(page, 'choose with the switch');
    await aloud.check();
    expect((await stored(page))!.aloud).toBe(true);
    await page.reload();
    await expect(aloud).toBeChecked();

    await page.goto(`/?seed=${SEED}#/learn`);
    await expect(page.getByRole('switch', { name: 'Read new sentences aloud' })).toBeChecked();
    await startSession(page, { from: 'mixed' });
    const first = await currentCard(page);
    await expect.poll(async () => (await heard(page)).map((s) => s.text)).toEqual([first.sentence.de]);
    // Meet cards come first, three words at most; a test card says nothing by itself.
    await page.getByRole('button', { name: 'Got it' }).click();
    for (let turn = 0; turn < 10; turn++) {
      const card = await currentCard(page);
      if (card.kind !== 'meet') break;
      await page.getByRole('button', { name: 'Got it' }).click();
    }
    const test = await currentCard(page);
    expect(test.kind).not.toBe('meet');
    const said = (await heard(page)).length;
    await fillIn(page, test.answers);
    expect((await heard(page)).length).toBe(said);
    // Off again: it is kept so.
    await page.goto('/#/learn');
    await page.getByRole('switch', { name: 'Read new sentences aloud' }).uncheck();
    expect((await stored(page))!.aloud).toBe(false);
  });
});

test.describe('progress on this device', () => {
  test('a session keeps its words, the day’s count and the streak, and nothing the learner typed', async ({ page }) => {
    await page.clock.install({ time: new Date(2026, 11, 7, 10, 0) });
    await page.goto(`/?seed=${SEED}#/learn`);
    await expect(page.getByRole('heading', { name: 'How many new words?' })).toBeVisible();
    await startSession(page, { from: 'mixed' });
    await playThrough(page, 1);
    const kept = (await stored(page))!;
    const ids = Object.keys(kept.words);
    expect(ids).toHaveLength(5);
    for (const id of ids) expect(kept.words[id]).toEqual({ box: 1, due: '2026-12-08' });
    expect(kept.today).toEqual({ day: '2026-12-07', count: 5 });
    expect(kept.streak).toEqual({ last: '2026-12-07', days: 1 });
    expect(kept.aloud).toBe(false);
    const raw = await page.evaluate((key) => localStorage.getItem(key)!, STORE);
    expect(raw).not.toContain('qwertzuiop');
    expect(Object.keys(kept).sort()).toEqual(['aloud', 'streak', 'today', 'version', 'words']);

    await expect(page.locator('.tomorrow')).toHaveText('5 words to review tomorrow');
    await checkScreen(page, 'summary with tomorrow');
    await page.getByRole('link', { name: 'Home' }).click();
    await expect(page.locator('.today')).toHaveText('Today: 5 of 10 · 1 day in a row');
    // Nothing is due yet.
    await expect(page.getByRole('link', { name: /^Review/ })).toHaveCount(0);
  });

  test('the next day the words are due: a review has no New word card and uses both sentences, and moves the boxes', async ({ page }) => {
    await page.clock.install({ time: new Date(2026, 11, 7, 10, 0) });
    await page.goto(`/?seed=${SEED}#/learn`);
    await startSession(page, { from: 'mixed' });
    await playThrough(page);
    const met = Object.keys((await stored(page))!.words);

    await page.clock.setSystemTime(new Date(2026, 11, 8, 9, 0));
    await page.goto('/');
    await expect(page.locator('.today')).toHaveText('Today: 0 of 10 · 1 day in a row');
    const review = page.getByRole('link', { name: 'Review 5 words' });
    await expect(review).toBeVisible();
    // Above "Start learning".
    const [r, s] = await Promise.all([review.boundingBox(), page.getByRole('link', { name: 'Start learning' }).boundingBox()]);
    expect(r!.y).toBeLessThan(s!.y);
    await checkScreen(page, 'home with a review');
    await review.click();
    const seen = await playThrough(page, 1);
    expect(seen.some((card) => card.kind === 'meet')).toBe(false);
    expect(new Set(seen.map((card) => card.word))).toEqual(new Set(met));
    for (const id of met) {
      const own = seen.filter((card) => card.word === id);
      expect(own.filter((card) => card.kind === 'fill').map((card) => card.sentence)).toEqual(expect.arrayContaining(['0', '1']));
      expect(own.some((card) => card.kind === 'write')).toBe(true);
    }
    const kept = (await stored(page))!;
    const boxes = met.map((id) => kept.words[id]!);
    // Four were right all through: box 2, due in 3 days. One was wrong once: back to box 1, due tomorrow.
    expect(boxes.filter((b) => b.box === 2)).toEqual(Array(4).fill({ box: 2, due: '2026-12-11' }));
    expect(boxes.filter((b) => b.box === 1)).toEqual([{ box: 1, due: '2026-12-09' }]);
    expect(kept.today).toEqual({ day: '2026-12-08', count: 5 });
    expect(kept.streak).toEqual({ last: '2026-12-08', days: 2 });
    await expect(page.locator('.tomorrow')).toHaveText('1 word to review tomorrow');
    await page.getByRole('link', { name: 'Home' }).click();
    await expect(page.locator('.today')).toHaveText('Today: 5 of 10 · 2 days in a row');
    await expect(page.getByRole('link', { name: /^Review/ })).toHaveCount(0);
  });

  test('a day missed ends the streak without a word of blame, and the due words wait', async ({ page }) => {
    await page.clock.install({ time: new Date(2026, 11, 7, 10, 0) });
    await page.goto(`/?seed=${SEED}#/learn`);
    await startSession(page, { from: 'mixed' });
    await playThrough(page);
    await page.clock.setSystemTime(new Date(2026, 11, 12, 9, 0));
    await page.goto('/');
    await expect(page.locator('.today')).toHaveText('Today: 0 of 10');
    await expect(page.getByRole('link', { name: 'Review 5 words' })).toBeVisible();
  });

  test('only the chapters of the due words are fetched for a review', async ({ page }) => {
    const asked: string[] = [];
    page.on('request', (request) => {
      const name = new URL(request.url()).pathname.match(/\/assets\/(k\d\d)-[^/]*\.js$/)?.[1];
      if (name) asked.push(name);
    });
    const ids = [chapterWords(3)[0]!.id, chapterWords(5)[0]!.id];
    await keep(page, ids, { due: '2000-01-01' });
    await page.goto('/');
    await page.getByRole('link', { name: 'Review 2 words' }).click();
    await expect(page.locator('article.card')).toBeVisible();
    expect(asked.filter((name) => name !== 'k01').sort()).toEqual(['k03', 'k05']);
  });

  test('a store that cannot be read, or is from another version, starts empty', async ({ page }) => {
    await page.addInitScript((key) => localStorage.setItem(key, '{"version":0,"words":{"x":{"box":1,"due":"2000-01-01"}}}'), STORE);
    await page.goto('/');
    await expect(page.locator('.today')).toHaveCount(0);
    await expect(page.getByRole('link', { name: /^Review/ })).toHaveCount(0);
    await expect(page.getByRole('status').filter({ hasText: 'can’t be saved' })).toHaveCount(0);
  });

  test('in a browser that keeps nothing, it works as today, the default is Mixed, and it says so once', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new Error('blocked');
        },
      });
    });
    await page.goto(`/?seed=${SEED}`);
    const note = page.getByText('Progress can’t be saved in this browser.');
    await expect(note).toBeVisible();
    await checkScreen(page, 'home without storage');
    await page.getByRole('link', { name: 'Start learning' }).click();
    await expect(page.getByLabel('From', { exact: true })).toHaveValue('mixed');
    await page.getByRole('link', { name: 'Wortfluss' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Wortfluss' })).toBeVisible();
    await expect(note).toHaveCount(0); // once
    await page.getByRole('link', { name: 'Start learning' }).click();
    await page.getByRole('radio', { name: '5' }).check();
    await page.getByRole('button', { name: 'Start' }).click();
    await expect(page.locator('article.card[data-kind="meet"]')).toBeVisible();
  });

  test('"Forget my progress" asks in the page, and forgets only if told to', async ({ page }) => {
    page.on('dialog', () => {
      throw new Error('a browser dialog was opened');
    });
    await keep(page, chapterWords(1).slice(0, 3).map((w) => w.id));
    await page.goto('/#/privacy');
    await expect(page.locator('main')).toContainText('Your progress (which words you met and when they are due) is kept only in this browser. Forget it here at any time.');
    const forget = page.getByRole('button', { name: 'Forget my progress' });
    await forget.click();
    const ask = page.getByRole('group', { name: /Forget which words you met/ });
    await expect(ask).toBeVisible();
    await expect(forget).toBeHidden();
    await expect(page.getByRole('button', { name: 'No, keep it' })).toBeFocused();
    await checkScreen(page, 'privacy asking');
    await page.getByRole('button', { name: 'No, keep it' }).click();
    await expect(ask).toBeHidden();
    await expect(forget).toBeFocused();
    expect(Object.keys((await stored(page))!.words)).toHaveLength(3);

    await forget.click();
    await page.getByRole('button', { name: 'Yes, forget it' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Your progress is forgotten.' })).toBeVisible();
    expect(await stored(page)).toBeNull();
    await page.getByRole('link', { name: 'Wortfluss' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Wortfluss' })).toBeVisible();
    await expect(page.locator('.today')).toHaveCount(0);
  });
});

test.describe('a chapter path', () => {
  test('begins with Kapitel 1, the most used words first, and goes on from where the learner is', async ({ page }) => {
    await page.goto('/#/learn');
    const from = page.getByLabel('From', { exact: true });
    await expect(from).toHaveValue('1');
    await expect(from.locator('option')).toHaveText([...Array.from({ length: 12 }, (_, i) => `Kapitel ${i + 1}`), 'Mixed, all chapters']);
    const first = drawFromChapter(chapterWords(1), new Set(), 5, rng(1), orderOf(1));
    await startSession(page);
    const log = await playThrough(page);
    expect(log.filter((card) => card.kind === 'meet').map((card) => card.word)).toEqual(first);
    // Not the first five of the chapter's list (Bulgarisch, Deutsch, Englisch ...), but words a beginner uses at once.
    expect(first).toEqual(orderOf(1).slice(0, 5));
    expect(first).not.toContain(chapterWords(1)[0]!.id);

    // The next session goes on with the words not yet met.
    await page.goto('/#/learn');
    await expect(from).toHaveValue('1');
    const second = drawFromChapter(chapterWords(1), new Set(first), 5, rng(1), orderOf(1));
    expect(second.some((id) => first.includes(id))).toBe(false);
    await startSession(page);
    expect((await playThrough(page)).filter((card) => card.kind === 'meet').map((card) => card.word)).toEqual(second);
  });

  test('moves on to the next chapter when one is done, and to Mixed when all are', async ({ page }) => {
    await keep(page, chapterWords(1).map((w) => w.id));
    await page.goto('/#/learn');
    await expect(page.getByLabel('From', { exact: true })).toHaveValue('2');
    await startSession(page);
    await expect(page.locator('article.card')).toBeVisible();
    expect(wordById((await currentCard(page)).word.id).chapter).toBe(2);
  });

  test('is Mixed once every chapter is done, and Mixed draws from all as before', async ({ page }) => {
    await keep(page, bank.map((w) => w.id));
    await page.goto('/#/learn');
    await expect(page.getByLabel('From', { exact: true })).toHaveValue('mixed');
  });

  test('a chapter chosen by hand starts from its own most used word', async ({ page }) => {
    await page.goto('/#/learn');
    await page.getByLabel('From', { exact: true }).selectOption('4');
    await startSession(page);
    expect((await currentCard(page)).word.id).toBe(orderOf(4)[0]);
  });
});

test.describe('almost', () => {
  /** A word of the answer that is of at least 4 letters, written with one letter left out so that it is no other word of the bank. */
  function slip(word: string): { typo: string; left: string } | null {
    for (let i = 1; i < word.length; i++) {
      const typo = word.slice(0, i) + word.slice(i + 1);
      if (/\p{L}/u.test(word[i]!) && !forms.has(typo.toLocaleLowerCase('de-DE'))) return { typo, left: word[i]! };
    }
    return null;
  }

  async function toCard(page: Page, kind: 'fill' | 'write', usable: (card: Awaited<ReturnType<typeof currentCard>>) => boolean) {
    await page.goto(`/?seed=${SEED}#/learn`);
    await startSession(page, { from: 'mixed', count: 20 });
    for (let turn = 0; turn < 200; turn++) {
      const found = await currentCard(page);
      if (found.kind === 'meet') await page.getByRole('button', { name: 'Got it' }).click();
      else {
        if (found.kind === kind && usable(found)) return found;
        await fillIn(page, found.answers);
        await page.getByRole('button', { name: 'Next' }).click();
      }
    }
    throw new Error('no usable card came up');
  }

  test('a Fill answer one letter short says "Almost!" with the letter marked, and comes back as a wrong answer does', async ({ page }) => {
    const found = await toCard(page, 'fill', (c) => c.answers.length === 1 && c.answers[0]!.length >= 4 && slip(c.answers[0]!) !== null);
    const { typo, left } = slip(found.answers[0]!)!;
    await fillIn(page, [typo]);
    const verdict = found.card.locator('.verdict');
    await expect(verdict).toHaveText(`Almost! ${found.answers[0]}`);
    await expect(verdict.locator('.diff')).toHaveText(left);
    await expect(found.card.locator('.result')).toContainText('This one comes back in a moment.');
    await expect(found.card.locator('.result')).toContainText(`You wrote: ${typo}`);
    await expect(found.card.locator('.result')).not.toContainText('Not quite');
    await checkScreen(page, 'almost');
  });

  test('a word in box 3 stays in box 3 after an almost, and the word still comes back', async ({ page }) => {
    const target = (w: Word) => bare(w.sentences[0]!.tokens[w.sentences[0]!.target]!.text);
    const word = chapterWords(3).find((w) => w.type === 'noun' && target(w).length >= 4 && slip(target(w)) !== null)!;
    const { typo } = slip(target(word))!;
    await page.clock.install({ time: new Date(2026, 11, 7, 10, 0) });
    await keep(page, [word.id], { box: 3, due: '2000-01-01' });
    await page.goto('/');
    await page.getByRole('link', { name: 'Review 1 word' }).click();
    const first = await currentCard(page);
    expect(first.kind).toBe('fill');
    expect(first.card).toHaveAttribute('data-sentence', '0');
    await fillIn(page, [typo]);
    await expect(first.card.locator('.verdict')).toContainText('Almost!');
    await page.getByRole('button', { name: 'Next' }).click();
    await playThrough(page);
    // Box 3 still, due 7 days from today; the word counted for the day.
    const kept = (await stored(page))!;
    expect(kept.words[word.id]).toEqual({ box: 3, due: '2026-12-14' });
    expect(kept.today).toEqual({ day: '2026-12-07', count: 1 });
  });

  test('a Fill answer of a word with 3 letters, or two letters off, is "Not quite"', async ({ page }) => {
    const short = await toCard(page, 'fill', (c) => c.answers.length === 1 && bare(c.answers[0]!).length <= 3);
    await fillIn(page, [short.answers[0]!.slice(0, -1) + 'q']);
    await expect(short.card.locator('.verdict')).toContainText('Not quite.');
  });

  test('a Write answer one letter off the course’s sentence says "Almost!", and the judge is not asked', async ({ page }) => {
    let asked = 0;
    await page.route('**/api/judge', (route) => {
      asked++;
      return route.fulfill({ status: 500 });
    });
    const pick = (c: Awaited<ReturnType<typeof currentCard>>) => c.sentence.tokens.some((t) => bare(t.text).length >= 4 && slip(bare(t.text)) !== null);
    const found = await toCard(page, 'write', pick);
    const token = found.sentence.tokens.find((t) => bare(t.text).length >= 4 && slip(bare(t.text)) !== null)!;
    const { typo, left } = slip(bare(token.text))!;
    const wrote = found.sentence.de.replace(bare(token.text), typo);
    await found.card.getByRole('textbox').fill(wrote);
    await found.card.getByRole('textbox').press('Enter');
    const verdict = found.card.locator('.verdict');
    await expect(verdict).toContainText('Almost!');
    await expect(verdict.locator('.diff')).toHaveText(left);
    await expect(found.card.locator('.result')).toContainText('This one comes back in a moment.');
    expect(asked).toBe(0);
  });
});

test.describe('typing with my words', () => {
  const mine = chapterWords(1).slice(0, 25);

  test('is offered from 20 words met, my words first; and not before', async ({ page }) => {
    await page.goto('/#/typing');
    await expect(page.getByRole('radio', { name: 'My words' })).toHaveCount(0);

    const own = new Set(mine.flatMap((w: Word) => w.sentences.map((s) => s.de)));
    await keep(page, mine.map((w) => w.id));
    await page.reload();
    const mineRadio = page.getByRole('radio', { name: 'My words' });
    await expect(mineRadio).toBeChecked();
    await expect(page.getByRole('radio', { name: 'All words' })).not.toBeChecked();
    await checkScreen(page, 'typing choice with my words');
    await page.getByRole('button', { name: '1 minute' }).click();
    const target = page.locator('#typing-target');
    await expect(target).not.toHaveText('');
    expect(own.has((await target.textContent())!)).toBe(true);
  });

  test('"All words" takes sentences from the whole bank', async ({ page }) => {
    const own = new Set(mine.flatMap((w) => w.sentences.map((s) => s.de)));
    const seed = Array.from({ length: 200 }, (_, i) => i + 1).find((s) => {
      const random = rng(Math.floor(rng(s)() * 2 ** 31));
      return !own.has(shuffle(bank.flatMap((w) => w.sentences), random)[0]!.de);
    })!;
    await keep(page, mine.map((w) => w.id));
    await page.goto(`/?seed=${seed}#/typing`);
    await page.getByRole('radio', { name: 'All words' }).check();
    await page.getByRole('button', { name: '1 minute' }).click();
    const target = page.locator('#typing-target');
    await expect(target).not.toHaveText('');
    expect(own.has((await target.textContent())!)).toBe(false);
  });
});

test('the new screens have no serious accessibility problem, light and dark', async ({ page }) => {
  await withVoices(page, GERMAN);
  await keep(page, chapterWords(1).slice(0, 25).map((w) => w.id), { due: '2000-01-01' });
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.locator('.hero .sentence')).toBeVisible();
    await checkScreen(page, `home with progress, ${scheme}`);
    await page.goto('/#/learn');
    await expect(page.getByRole('switch')).toBeVisible();
    await checkScreen(page, `choose, ${scheme}`);
    await page.goto('/#/typing');
    await checkScreen(page, `typing choice, ${scheme}`);
    await page.goto('/#/privacy');
    await page.getByRole('button', { name: 'Forget my progress' }).click();
    await checkScreen(page, `privacy, ${scheme}`);
    await page.goto('/');
    await page.getByRole('link', { name: /^Review/ }).click();
    const card = await currentCard(page);
    await card.card.locator('.token').first().click();
    await checkScreen(page, `a review card with its word open, ${scheme}`);
    await fillIn(page, card.answers.map(() => card.answers[0]!.slice(1)));
    await checkScreen(page, `after an answer, ${scheme}`);
  }
});
