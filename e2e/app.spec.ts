import { readdirSync, readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { bare, headword } from '../src/content/text.ts';
import type { ChapterFile, Word } from '../src/content/types.ts';
import { drawWords } from '../src/engine/draw.ts';
import { rng, shuffle } from '../src/engine/random.ts';

/** Every chapter file, in the order the app loads them (src/content/load.ts). */
const chapters = new URL('../content/a1/', import.meta.url);
const bank: Word[] = readdirSync(chapters)
  .filter((name) => name.endsWith('.json'))
  .sort()
  .flatMap((name) => (JSON.parse(readFileSync(new URL(name, chapters), 'utf8')) as ChapterFile).words);
const wordById = (id: string) => bank.find((w) => w.id === id)!;

/** The words the app draws for ?seed=, computed the same way as src/main.ts. */
const drawnFor = (seed: number) => drawWords(bank, 5, rng(Math.floor(rng(seed)() * 2 ** 31))).map(wordById);
/** A seed whose five words hold a verb, so the summary has a table. */
const SEED = Array.from({ length: 500 }, (_, i) => i + 1).find((s) => drawnFor(s).some((w) => w.type === 'verb'))!;

/** Serious and critical accessibility problems, and sideways scrolling: both must be absent on every screen. */
async function checkScreen(page: Page, name: string) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  const bad = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`), `axe on ${name}`).toEqual([]);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, `sideways scroll on ${name}`).toBeLessThanOrEqual(0);
}

async function currentCard(page: Page) {
  const card = page.locator('article.card');
  const [kind, id, n] = await Promise.all(['data-kind', 'data-word', 'data-sentence'].map((a) => card.getAttribute(a)));
  const word = wordById(id!);
  const sentence = word.sentences[Number(n)]!;
  const answers = kind === 'write' ? [sentence.de] : [sentence.target, sentence.targetPrefix].filter((i) => i !== undefined).map((i) => bare(sentence.tokens[i]!.text));
  return { card, kind: kind!, word, sentence, answers };
}

async function fillIn(page: Page, answers: string[]) {
  const fields = page.locator('article.card input');
  for (const [i, answer] of answers.entries()) await fields.nth(i).fill(answer);
  await fields.nth(answers.length - 1).press('Enter');
}

test.beforeEach(async ({ page }) => {
  const foreign: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.protocol !== 'data:' && url.hostname !== 'localhost') foreign.push(request.url());
  });
  (page as Page & { foreign: string[] }).foreign = foreign;
});

test.afterEach(async ({ page }) => {
  expect((page as Page & { foreign: string[] }).foreign, 'requests to another host').toEqual([]);
});

test('home → choose 5 → a full session with one wrong answer → summary', async ({ page }) => {
  await page.goto(`/?seed=${SEED}`);
  await expect(page.getByRole('heading', { level: 1, name: 'Wortfluss' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Learn German by typing' })).toBeVisible();
  await expect(page.getByRole('contentinfo')).toContainText('not affiliated with Klett');
  await checkScreen(page, 'home');

  await page.getByRole('link', { name: 'Start learning' }).click();
  await expect(page.getByRole('radio', { name: '10' })).toBeChecked();
  await checkScreen(page, 'choose');
  await page.getByRole('radio', { name: '5' }).check();
  await page.getByRole('button', { name: 'Start' }).click();

  const checked = new Set<string>();
  const once = async (name: string) => {
    if (checked.has(name)) return;
    checked.add(name);
    await checkScreen(page, name);
  };
  let failedWord = '';
  const met = new Set<string>();

  for (let turn = 0; turn < 60; turn++) {
    await expect(page.locator('article.card, ul.words').first()).toBeVisible();
    if (await page.locator('ul.words').isVisible()) break;
    const { card, kind, word, sentence, answers } = await currentCard(page);
    if (kind === 'meet') {
      met.add(word.id);
      await expect(card.locator('.sentence .target').first()).toHaveText(sentence.tokens[sentence.target]!.text);
      await expect(card).toContainText(sentence.en);
      await once('meet card');
      await page.getByRole('button', { name: 'Got it' }).click();
      continue;
    }
    await once(`${kind} card`);
    if (!failedWord) {
      failedWord = word.id;
      await fillIn(page, answers.map(() => 'falsch'));
      await expect(card.locator('.verdict')).toContainText(`The answer: ${answers[0]}`);
      await expect(card).toContainText('comes back');
      await once('wrong answer');
    } else {
      await fillIn(page, answers);
      await expect(card.locator('.verdict')).toContainText('Correct.');
      await once(`${kind} feedback`);
    }
    await page.getByRole('button', { name: 'Next' }).click();
  }

  expect(met.size).toBe(5);
  expect([...checked]).toEqual(expect.arrayContaining(['meet card', 'fill card', 'write card', 'wrong answer', 'fill feedback', 'write feedback']));
  await expect(page.getByRole('heading', { level: 1, name: 'Words you learned' })).toBeVisible();
  await expect(page.locator('ul.words > li')).toHaveCount(5);
  await expect(page.locator('.badge')).toHaveCount(1);
  await expect(page.locator(`li[data-word="${failedWord}"] .badge`)).toHaveText('Needed a second try');
  const table = page.getByRole('table', { name: 'Present tense' }).first();
  await expect(table.getByRole('row')).toHaveCount(6);
  await expect(page.locator('ul.words')).toContainText(/Perfect: (hat|ist) /);
  await checkScreen(page, 'summary');

  await page.getByRole('link', { name: 'Home' }).click();
  await expect(page.getByRole('link', { name: 'Start learning' })).toBeVisible();
});

test('a word of a sentence shows its gloss when tapped or focused', async ({ page }) => {
  await page.goto(`/?seed=${SEED}#/learn`);
  await page.getByRole('button', { name: 'Start' }).click();
  const { sentence } = await currentCard(page);
  const tokens = page.locator('article.card .token');
  const gloss = page.locator('article.card .gloss');
  await tokens.nth(0).click();
  await expect(gloss).toHaveText(`${sentence.tokens[0]!.lemma} — ${sentence.tokens[0]!.gloss}`);
  await tokens.nth(1).focus();
  await expect(gloss).toHaveText(`${sentence.tokens[1]!.lemma} — ${sentence.tokens[1]!.gloss}`);
});

test('the keyboard alone: Enter submits, Enter again goes on, holding Enter does not', async ({ page }) => {
  await page.goto(`/?seed=${SEED}`);
  await page.getByRole('link', { name: 'Start learning' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'How many new words?' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('radio', { name: '10' })).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('radio', { name: '5' })).toBeChecked();
  await page.keyboard.press('Enter');

  while ((await currentCard(page)).kind === 'meet') {
    await expect(page.getByRole('button', { name: 'Got it' })).toBeFocused();
    await page.keyboard.press('Enter');
  }
  const { card, answers } = await currentCard(page);
  await expect(card.locator('input').first()).toBeFocused();
  // An empty answer is not judged.
  await page.keyboard.press('Enter');
  await expect(card.locator('.verdict')).toHaveCount(0);
  for (const [i, answer] of answers.entries()) {
    await card.locator('input').nth(i).focus();
    await page.keyboard.type(answer);
  }
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await expect(card.locator('.verdict')).toContainText('Correct.');
  await expect(page.getByRole('button', { name: 'Next' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('article.card .verdict')).toHaveCount(0);
});

test('an umlaut key puts its letter at the cursor, and ae is accepted with the exact spelling shown', async ({ page }) => {
  // A seed whose five words hold one that has an umlaut or ß where its first sentence uses it.
  const hasUmlaut = (w: Word) => /[äöüß]/.test(bare(w.sentences[0]!.tokens[w.sentences[0]!.target]!.text));
  const seed = Array.from({ length: 2000 }, (_, i) => i + 1).find((s) => drawnFor(s).some(hasUmlaut))!;
  await page.goto(`/?seed=${seed}#/learn`);
  await page.getByRole('radio', { name: '5' }).check();
  await page.getByRole('button', { name: 'Start' }).click();
  for (let turn = 0; turn < 60; turn++) {
    const { card, kind, answers } = await currentCard(page);
    if (kind === 'meet') {
      await page.getByRole('button', { name: 'Got it' }).click();
      continue;
    }
    if (kind === 'fill' && answers.length === 1 && /[äöüß]/.test(answers[0]!)) {
      const field = card.locator('input');
      await field.fill('ab');
      await field.evaluate((input: HTMLInputElement) => input.setSelectionRange(1, 1));
      await page.getByRole('button', { name: 'ö', exact: true }).click();
      await expect(field).toHaveValue('aöb');
      await expect(field).toBeFocused();
      const spelled = answers[0]!.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
      await fillIn(page, [spelled]);
      await expect(card.locator('.verdict')).toContainText(`Correct. Written: ${answers[0]}`);
      return;
    }
    await fillIn(page, answers);
    await page.getByRole('button', { name: 'Next' }).click();
  }
  throw new Error('no Fill card with an umlaut came up');
});

/** What the typing page draws for ?seed=, computed the same way as src/main.ts and src/typing/run.ts. */
function typingDraw(seed: number) {
  const random = rng(Math.floor(rng(seed)() * 2 ** 31));
  return { sentences: shuffle(bank.flatMap((w) => w.sentences), random), words: shuffle(bank, random) };
}

/** What a learner types: no punctuation, and the keys of an English keyboard. */
const keysFor = (de: string) => de.replace(/[.,!?:;…]/g, '').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/é/g, 'e');

async function startTyping(page: Page, seed: number) {
  await page.clock.install();
  await page.goto(`/?seed=${seed}#/typing`);
  await page.getByRole('button', { name: '1 minute' }).click();
  const target = page.locator('#typing-target');
  await expect(target).not.toHaveText(''); // the sentences are fetched when the typing starts
  return { target, field: page.getByRole('textbox', { name: 'Type the German sentence' }) };
}

test('typing for 1 minute: each next sentence comes by itself, and the end lists those finished', async ({ page }) => {
  await page.clock.install();
  await page.goto('/?seed=5#/typing');
  await checkScreen(page, 'typing choice');
  await page.getByRole('button', { name: '1 minute' }).click();
  const field = page.getByRole('textbox', { name: 'Type the German sentence' });
  const timer = page.getByRole('timer', { name: 'Time left' });
  await expect(field).toBeFocused();
  await page.clock.runFor(5000);
  await expect(timer).toHaveText('1:00'); // not started before the first key

  const target = page.locator('#typing-target');
  const [one, two, three] = typingDraw(5).sentences as [Word['sentences'][number], Word['sentences'][number], Word['sentences'][number]];
  await expect(target).toHaveText(one.de);
  await page.keyboard.type('#');
  await expect(page.locator('.letter.wrong')).toHaveCount(1);
  await page.keyboard.press('Backspace');
  await expect(page.locator('.letter.wrong')).toHaveCount(0);

  await page.keyboard.type(keysFor(one.de).slice(0, -1));
  await expect(page.locator('.letter.wrong')).toHaveCount(0);
  await expect(target).toHaveText(one.de);
  await checkScreen(page, 'typing');
  // The last letter: no space, no Enter.
  await page.keyboard.type(keysFor(one.de).slice(-1));
  await expect(target).toHaveText(two.de);
  await expect(field).toHaveValue('');
  // What a learner used to ending a line may still type: nothing of the new one goes wrong.
  await page.keyboard.type('. ');
  await page.keyboard.press('Enter');
  await expect(field).toHaveValue('');
  await expect(page.locator('.letter.wrong')).toHaveCount(0);
  await expect(page.locator('.note')).toHaveText('');

  // Typed with its punctuation, a sentence is right as well.
  await page.keyboard.type(two.de);
  await expect(target).toHaveText(three.de);
  await expect(field).toHaveValue('');
  await page.keyboard.type('x');

  await page.clock.runFor(30_000);
  await expect(timer).toHaveText(/0:(2\d|30)/);
  await page.clock.runFor(31_000);
  await expect(page.getByRole('heading', { level: 1, name: 'Time’s up' })).toBeVisible();
  const list = page.locator('ol.typed-list > li');
  await expect(list).toHaveCount(2);
  await expect(list.nth(0).locator('.sentence')).toHaveText(one.de);
  await expect(list.nth(1).locator('.sentence')).toHaveText(two.de);
  await expect(page.getByRole('heading', { name: 'Words you typed' })).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText(/wpm|accuracy|score/i);
  await checkScreen(page, 'time up');
});

test('punctuation is shown, jumped over, and right if typed all the same', async ({ page }) => {
  const seed = Array.from({ length: 5000 }, (_, i) => i + 1).find((s) => /^[A-Za-z ]+, [A-Za-z ]+\?$/.test(typingDraw(s).sentences[0]!.de))!;
  const { target } = await startTyping(page, seed);
  const sentence = typingDraw(seed).sentences[0]!.de;
  await expect(target).toHaveText(sentence);
  const skipped = page.locator('.letter.skipped');
  await expect(skipped).toHaveText([',', '?']);

  const before = sentence.slice(0, sentence.indexOf(','));
  await page.keyboard.type(before);
  expect(await page.locator('.letter.caret').textContent()).toBe(' ');
  await page.keyboard.type(',');
  await expect(skipped).toHaveText(['?']);
  await expect(page.locator('.letter.right')).toHaveCount(before.length + 1);
  await expect(page.locator('.letter.wrong')).toHaveCount(0);
});

test('in the last 15% of the time, the sentence is finished and then single words come', async ({ page }) => {
  const seed = Array.from({ length: 500 }, (_, i) => i + 1).find((s) => {
    const word = typingDraw(s).words[0]!;
    return word.type === 'noun' && word.article !== null;
  })!;
  const { sentences, words } = typingDraw(seed);
  const { target, field } = await startTyping(page, seed);
  const note = page.locator('.note');
  const upcoming = page.locator('.upcoming');

  // 11 seconds left: still a sentence after this one.
  await page.keyboard.type(keysFor(sentences[0]!.de).slice(0, 1));
  await page.clock.runFor(49_000);
  await page.keyboard.type(keysFor(sentences[0]!.de).slice(1));
  await expect(target).toHaveText(sentences[1]!.de);
  await expect(upcoming).toContainText(sentences[2]!.de);

  // 8 seconds left: the sentence on screen stays, and no further one is announced.
  await page.clock.runFor(3000);
  await expect(upcoming).toHaveText('');
  await expect(target).toHaveText(sentences[1]!.de);
  await expect(note).toHaveText('');
  await page.keyboard.type(keysFor(sentences[1]!.de));

  const typed = words.slice(0, 3);
  for (const [i, word] of typed.entries()) {
    await expect(target).toHaveText(headword(word));
    await expect(page.locator('#typing-english')).toHaveText(word.en);
    await expect(note).toHaveText('Last seconds: single words.');
    await expect(upcoming).toHaveText('');
    if (i === 0) await checkScreen(page, 'typing words');
    await page.keyboard.type(keysFor(headword(word)).toUpperCase());
  }
  await expect(target).toHaveText(headword(words[3]!));
  await expect(field).toHaveValue('');
  await page.keyboard.type(keysFor(headword(words[3]!)).slice(0, 1));

  await page.clock.runFor(10_000);
  await expect(page.getByRole('heading', { level: 1, name: 'Time’s up' })).toBeVisible();
  await expect(page.locator('ol.typed-list > li .sentence')).toHaveText([sentences[0]!.de, sentences[1]!.de]);
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Sentences you typed', 'Words you typed']);
  const tiles = page.locator('ul.words > li.tile');
  await expect(tiles).toHaveCount(3);
  expect(await tiles.evaluateAll((all) => all.map((li) => li.getAttribute('data-word')))).toEqual(typed.map((w) => w.id));
  const noun = typed[0] as Extract<Word, { type: 'noun' }>;
  await expect(tiles.first().locator('.headword .chip')).toHaveText(noun.article!);
  await expect(tiles.first().locator('.meaning')).toHaveText(noun.en);
  await checkScreen(page, 'time up with words');
});

test('e typed for é counts, and the card shows how it is written', async ({ page }) => {
  const seed = Array.from({ length: 20_000 }, (_, i) => i + 1).find((s) => drawnFor(s).some((w) => w.lemma === 'Café'))!;
  await page.goto(`/?seed=${seed}#/learn`);
  await page.getByRole('radio', { name: '5' }).check();
  await page.getByRole('button', { name: 'Start' }).click();
  for (let turn = 0; turn < 60; turn++) {
    const { card, kind, word, answers } = await currentCard(page);
    if (kind === 'meet') {
      await page.getByRole('button', { name: 'Got it' }).click();
      continue;
    }
    if (kind === 'fill' && word.lemma === 'Café') {
      expect(answers).toEqual(['Café']);
      await fillIn(page, ['Cafe']);
      await expect(card.locator('.verdict')).toHaveText('Correct. Written: Café');
      return;
    }
    await fillIn(page, answers);
    await page.getByRole('button', { name: 'Next' }).click();
  }
  throw new Error('no Fill card for Café came up');
});

/** The chapter files the page has asked for. */
function chapterRequests(page: Page) {
  const asked: string[] = [];
  page.on('request', (request) => {
    const name = new URL(request.url()).pathname.match(/\/assets\/(k\d\d)-[^/]*\.js$/)?.[1];
    if (name) asked.push(name);
  });
  return asked;
}
const CHAPTERS = readdirSync(chapters).filter((name) => name.endsWith('.json')).map((name) => name.replace('.json', '')).sort();

test('the home page fetches Kapitel 1 only; the choice and the typing page fetch nothing until they need it', async ({ page }) => {
  const asked = chapterRequests(page);
  await page.goto('/');
  await expect(page.locator('.hero .sentence')).toBeVisible();
  await page.getByRole('link', { name: 'Start learning' }).click();
  await expect(page.getByRole('heading', { name: 'How many new words?' })).toBeVisible();
  await page.goto('/#/typing');
  await expect(page.getByRole('button', { name: '1 minute' })).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(asked).toEqual(['k01']);

  await page.getByRole('button', { name: '1 minute' }).click();
  await expect(page.locator('#typing-target')).not.toHaveText('');
  expect([...asked].sort()).toEqual(CHAPTERS);

  // A session afterwards uses what is already there.
  await page.goto('/#/learn');
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.locator('article.card')).toBeVisible();
});

test('a session fetches the chapters when it starts', async ({ page }) => {
  const asked = chapterRequests(page);
  await page.goto('/#/learn');
  await page.waitForLoadState('networkidle');
  expect(asked).toEqual([]);
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.locator('article.card')).toBeVisible();
  expect([...asked].sort()).toEqual(CHAPTERS);
});

const LOAD_FAILED = 'The words could not be loaded. Check your connection and reload the page.';

test('if the words cannot be fetched, the page says so', async ({ page }) => {
  await page.route('**/assets/k01-*.js', (route) => route.abort());
  await page.goto('/#/learn');
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByRole('alert')).toHaveText(LOAD_FAILED);
  await expect(page.getByRole('button', { name: 'Start' })).toBeEnabled();
  await checkScreen(page, 'words not loaded');
  await page.goto('/#/typing');
  await page.getByRole('button', { name: '1 minute' }).click();
  await expect(page.getByRole('status').filter({ hasText: LOAD_FAILED })).toBeVisible();
});

/** Plays a session rightly up to its first Write card. */
async function toWriteCard(page: Page) {
  await page.goto(`/?seed=${SEED}#/learn`);
  await page.getByRole('radio', { name: '5' }).check();
  await page.getByRole('button', { name: 'Start' }).click();
  for (let turn = 0; turn < 40; turn++) {
    const found = await currentCard(page);
    if (found.kind === 'write') return found;
    if (found.kind === 'meet') {
      await page.getByRole('button', { name: 'Got it' }).click();
      continue;
    }
    await fillIn(page, found.answers);
    await page.getByRole('button', { name: 'Next' }).click();
  }
  throw new Error('no Write card came up');
}

/** Plays a session up to its first Fill card. */
async function toFillCard(page: Page) {
  await page.goto(`/?seed=${SEED}#/learn`);
  await page.getByRole('radio', { name: '5' }).check();
  await page.getByRole('button', { name: 'Start' }).click();
  for (let turn = 0; turn < 10; turn++) {
    const found = await currentCard(page);
    if (found.kind === 'fill') return found;
    await page.getByRole('button', { name: 'Got it' }).click();
  }
  throw new Error('no Fill card came up');
}

/** Stands in for /api/judge, so no browser test needs the network. Returns what was sent. */
async function judgeSays(page: Page, status: number, body: object) {
  const sent: unknown[] = [];
  await page.route('**/api/judge', (route) => {
    sent.push(route.request().postDataJSON());
    return route.fulfill({ status, json: body });
  });
  return sent;
}

const NOT_AVAILABLE = 'The AI check is not available right now, so only the exact sentence counts.';
const OTHER = 'Das ist ein anderer Satz.';

test('Write: the judge accepts another right way to say it', async ({ page }) => {
  const sent = await judgeSays(page, 200, { verdict: 'correct' });
  const { card, sentence, word } = await toWriteCard(page);
  await expect(card).toContainText('Your answer is sent to Groq, an AI service, to be judged. Wortfluss stores nothing.');
  await checkScreen(page, 'write card with the privacy line');
  expect(sent, 'no Meet or Fill card asks the judge').toEqual([]);

  await fillIn(page, [OTHER]);
  await expect(card.locator('.verdict')).toHaveText('Correct. That is another right way to say it.');
  await expect(card.locator('.sheet .sentence')).toHaveText(sentence.de);
  await expect(card.locator('.result .sentence')).toHaveCount(0);
  // What the learner wrote was accepted, so it stays to be seen beside the course’s sentence.
  await expect(card.locator('input')).toHaveValue(OTHER);
  await expect(card).not.toContainText('comes back');
  await expect(page.getByRole('button', { name: 'Next' })).toBeFocused();
  expect(sent).toEqual([{ en: sentence.en, ref: sentence.de, answer: OTHER }]);
  await checkScreen(page, 'another right way');
  // Nothing moves on by itself.
  await expect(card).toHaveAttribute('data-word', word.id);
});

test('Write: a wrong answer gets the explanation, a suggestion by AI and the course’s sentence', async ({ page }) => {
  const explanation = 'The verb needs another ending here.';
  const better = 'Das ist ein besserer Satz.';
  await judgeSays(page, 200, { verdict: 'wrong', explanation, better });
  const { card, sentence } = await toWriteCard(page);
  await fillIn(page, [OTHER]);
  await expect(card.locator('.verdict')).toHaveText('Not quite.');
  const text = (await card.locator('.result').innerText()).replace(/\s+/g, ' ');
  const order = ['Not quite.', `You wrote: ${OTHER}`, explanation, `Suggested by AI: ${better}`, `The answer: ${sentence.de}`].map((part) => text.indexOf(part));
  expect(order, text).toEqual([...order].sort((a, b) => a - b));
  expect(order[0], text).toBeGreaterThanOrEqual(0);
  expect(order, text).not.toContain(-1);
  await expect(card.locator('.sheet .sentence')).toHaveText(sentence.de);
  await expect(card.locator('.result .sentence')).toHaveCount(0);
  await expect(card.locator('input')).toHaveCount(0);
  await expect(card).toContainText('comes back');
  await expect(card).not.toContainText(NOT_AVAILABLE);
  await checkScreen(page, 'wrong with an explanation');
});

for (const [name, status] of [['a limit', 429], ['a failure', 502], ['no function at all', 404]] as const) {
  test(`Write: at ${name} only the exact sentence counts, and the card says so`, async ({ page }) => {
    await judgeSays(page, status, { error: 'x' });
    const { card, sentence } = await toWriteCard(page);
    await fillIn(page, [OTHER]);
    await expect(card.locator('.verdict')).toContainText(`Not quite. The answer: ${sentence.de}`);
    await expect(card).toContainText(NOT_AVAILABLE);
    await expect(card).toContainText('comes back');
    await expect(card).not.toContainText('Suggested by AI');
    await checkScreen(page, `fallback at ${name}`);
  });
}

test('Write: while the judge is thinking the card waits; the exact sentence never asks', async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((done) => (release = done));
  let calls = 0;
  await page.route('**/api/judge', async (route) => {
    calls += 1;
    await held;
    await route.fulfill({ json: { verdict: 'correct' } });
  });
  const { card } = await toWriteCard(page);
  await fillIn(page, [OTHER]);
  await expect(card).toContainText('Checking your answer…');
  await expect(page.getByRole('button', { name: 'Check' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Show answer' })).toBeDisabled();
  await card.locator('input').press('Enter');
  await checkScreen(page, 'checking');
  release();
  await expect(card.locator('.verdict')).toContainText('Correct.');
  await expect(card).not.toContainText('Checking your answer');
  expect(calls).toBe(1);

  await page.getByRole('button', { name: 'Next' }).click();
  const next = await toWriteCard(page);
  await fillIn(page, next.answers);
  await expect(next.card.locator('.verdict')).toHaveText('Correct.');
  expect(calls).toBe(1);
});

test('the privacy line leads to the privacy page in a new tab, and the session stays', async ({ page }) => {
  const { card } = await toWriteCard(page);
  await card.locator('input').fill('Das ist');
  const [tab] = await Promise.all([page.waitForEvent('popup'), card.getByRole('link', { name: 'Privacy' }).click()]);
  await expect(tab.getByRole('heading', { level: 1, name: 'Privacy' })).toBeVisible();
  await expect(tab.locator('main')).toContainText('the English sentence, the course’s German sentence and your answer');
  await expect(tab.locator('main')).toContainText('“Your Data in GroqCloud”, read on 5 December 2026');
  await expect(tab.locator('main')).toContainText('By default, Groq does not retain customer data for inference requests.');
  await checkScreen(tab, 'privacy');
  await tab.close();
  await expect(card.locator('input')).toHaveValue('Das ist');

  await page.goto('/');
  await page.getByRole('contentinfo').getByRole('link', { name: 'Privacy' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Privacy' })).toBeFocused();
});

/** The home page's sentences for ?seed=, drawn the same way as src/ui/home.ts: one of Kapitel 1 for each visit. */
function heroesFor(seed: number, visits: number) {
  const sentences = bank.filter((w) => w.chapter === 1).flatMap((w) => w.sentences);
  const random = rng(seed + 1);
  return Array.from({ length: visits }, () => sentences[Math.floor(random() * sentences.length)]!);
}

test('home shows a sentence of Kapitel 1 with its word under the highlighter, another on the next visit', async ({ page }) => {
  const [first, second] = heroesFor(SEED, 2) as [Word['sentences'][number], Word['sentences'][number]];
  expect(second.de).not.toBe(first.de);
  await page.goto(`/?seed=${SEED}`);
  const hero = page.locator('.hero');
  const shown = async (sentence: typeof first) => {
    await expect(hero.locator('.sentence')).toHaveText(sentence.de);
    await expect(hero.locator('.english')).toHaveText(sentence.en);
    const marked = [sentence.targetPrefix, sentence.target].filter((i) => i !== undefined).sort((a, b) => a - b);
    await expect(hero.locator('.hl')).toHaveText(marked.map((i) => bare(sentence.tokens[i]!.text)));
  };
  await shown(first);
  await page.getByRole('link', { name: 'Start learning' }).click();
  await page.getByRole('link', { name: 'Wortfluss' }).click();
  await shown(second);
});

test('a noun carries its article in its colour: on its card, and when tapped in a sentence', async ({ page }) => {
  // A seed whose first word is a noun said with one article, in a sentence that holds it.
  const seed = Array.from({ length: 500 }, (_, i) => i + 1).find((s) => {
    const word = drawnFor(s)[0]!;
    return word.type === 'noun' && word.article !== null && !word.article.includes('/') && !word.pluralOnly && word.plural !== null;
  })!;
  await page.goto(`/?seed=${seed}#/learn`);
  await page.getByRole('radio', { name: '5' }).check();
  await page.getByRole('button', { name: 'Start' }).click();
  const { card, word, sentence } = await currentCard(page);
  const noun = word as Extract<Word, { type: 'noun' }>;
  const head = card.locator('.headword .half');
  await expect(head).toHaveText(noun.article!);
  await expect(head).toHaveAttribute('data-colour', noun.article!);
  await expect(card.locator('.headword')).toHaveText(`${noun.article} ${noun.lemma}`);
  await expect(card.locator('.facts .half[data-colour="plural"]')).toHaveText('die');
  await card.locator('.token').nth(sentence.target).click();
  const token = sentence.tokens[sentence.target]!;
  await expect(card.locator('.gloss')).toHaveText(`${noun.article} ${token.lemma} — ${token.gloss}`);
});

test('the river fills as cards are passed, and ripples on a right answer', async ({ page }) => {
  const { card, answers } = await toFillCard(page);
  const progress = page.getByRole('progressbar', { name: 'Session progress' });
  const before = Number(await progress.getAttribute('value'));
  await fillIn(page, answers);
  await expect(card.locator('.result')).toHaveClass(/is-right/);
  await expect(page.locator('.river')).toHaveClass(/is-rippling/);
  await expect(progress).toHaveAttribute('value', String(before));
  await expect(page.getByRole('button', { name: 'Next' })).toBeFocused();
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(progress).toHaveAttribute('value', String(before + 1));
  await expect(page.locator('.river')).not.toHaveClass(/is-rippling/);
});

test('the dark theme has no serious accessibility problem', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await page.goto(`/?seed=${SEED}`);
  await expect(page.locator('.hero .sentence')).toBeVisible();
  await checkScreen(page, 'home, dark');
  await page.getByRole('link', { name: 'Start learning' }).click();
  await checkScreen(page, 'choose, dark');
  const { card } = await toFillCard(page);
  await checkScreen(page, 'fill card, dark');
  await card.locator('.token').first().click();
  await checkScreen(page, 'a tapped word, dark');
  await fillIn(page, (await currentCard(page)).answers.map(() => 'falsch'));
  await expect(card.locator('.verdict')).toContainText('Not quite.');
  await checkScreen(page, 'not quite, dark');
  await page.getByRole('button', { name: 'Next' }).click();
  const next = await currentCard(page);
  if (next.kind === 'fill') {
    await fillIn(page, next.answers);
    await checkScreen(page, 'correct, dark');
  }
  for (const route of ['typing', 'privacy']) {
    await page.goto(`/#/${route}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await checkScreen(page, `${route}, dark`);
  }
});

test('with less motion asked for, nothing is drawn, rises or ripples', async ({ page }) => {
  const animation = (selector: string) => page.locator(selector).first().evaluate((element) => getComputedStyle(element).animationName);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  expect(await animation('.hero .hl')).toBe('none');
  const { answers } = await toFillCard(page);
  await fillIn(page, answers);
  expect(await animation('.result')).toBe('none');
  expect(await animation('.sheet .hl')).toBe('none');
  expect(await animation('.river .ripple')).toBe('none');
});

test('the card under a tapped word is not squeezed at the edge, also when its font arrives late', async ({ page }) => {
  await page.route('**/assets/bricolage-grotesque-latin-700-*', async (route) => {
    await new Promise((done) => setTimeout(done, 400));
    await route.continue();
  });
  await page.setViewportSize({ width: 390, height: 844 });
  // "Ich sehe keine Wolke." or another card of die Wolke: its word stands near the right edge.
  const seed = Array.from({ length: 5000 }, (_, i) => i + 1).find((s) => drawnFor(s)[0]!.lemma === 'Wolke')!;
  await page.goto(`/?seed=${seed}#/learn`);
  await page.getByRole('radio', { name: '5' }).check();
  await page.getByRole('button', { name: 'Start' }).click();
  const { sentence } = await currentCard(page);
  await page.locator('article.card .token').nth(sentence.target).click();
  const heights = () =>
    page.locator('article.card .gloss').evaluate(async (card: HTMLElement) => {
      await new Promise((done) => setTimeout(done, 700));
      await document.fonts.ready;
      const placed = card.getBoundingClientRect().height;
      const at = card.style.marginLeft;
      card.style.marginLeft = '0';
      const free = card.getBoundingClientRect().height;
      card.style.marginLeft = at;
      return { placed, free };
    });
  const { placed, free } = await heights();
  expect(placed).toBe(free);
});

/** Whether the highlighter in the card has the colour of a token. */
const marker = (page: Page, token: 'yolk' | 'moss') =>
  page.locator('article.card .sheet .hl').first().evaluate((element, name) => {
    const probe = document.body.appendChild(document.createElement('span'));
    probe.style.backgroundColor = `var(--${name})`;
    const want = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return getComputedStyle(element).backgroundColor === want;
  }, token);

/** After Check the card holds the whole sentence over its English, and the panel only says how it went. */
async function expectSolved(page: Page, sentence: Word['sentences'][number], right: boolean) {
  const card = page.locator('article.card');
  await expect(card.locator('.verdict')).toBeVisible();
  const german = card.locator('.sheet .sentence');
  await expect(german).toHaveText(sentence.de);
  const marked = [sentence.targetPrefix, sentence.target].filter((i) => i !== undefined).sort((a, b) => a - b);
  await expect(card.locator('.sheet .hl')).toHaveText(marked.map((i) => bare(sentence.tokens[i]!.text)));
  await expect.poll(() => marker(page, right ? 'moss' : 'yolk')).toBe(true);
  const english = card.locator('.sheet .english');
  await expect(english).toHaveText(sentence.en);
  expect((await english.boundingBox())!.y).toBeGreaterThan((await german.boundingBox())!.y);
  await expect(card.locator('.result .sentence')).toHaveCount(0);
  await expect(card.locator('input')).toHaveCount(0);
  await expect(card.locator('.ai-notice')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Next' })).toBeFocused();
}

test('a Fill card keeps its sentence after Check: moss when right, yellow when not', async ({ page }) => {
  const { card, sentence, answers } = await toFillCard(page);
  await fillIn(page, answers);
  await expectSolved(page, sentence, true);
  await expect(card.locator('.result > *')).toHaveText(['Correct.', 'Next']);
  await page.getByRole('button', { name: 'Next' }).click();
  const next = await currentCard(page);
  if (next.kind === 'meet') await page.getByRole('button', { name: 'Got it' }).click();
  const wrong = await currentCard(page);
  expect(wrong.kind).toBe('fill');
  await fillIn(page, wrong.answers.map(() => 'falsch'));
  await expectSolved(page, wrong.sentence, false);
  await expect(card.locator('.result > *')).toHaveText([`Not quite. The answer: ${wrong.answers.join(' … ')}`, `You wrote: ${wrong.answers.map(() => 'falsch').join(' … ')}`, 'This one comes back in a moment.', 'Next']);
});

test('a Write card keeps its sentence after Check in the same way', async ({ page }) => {
  await judgeSays(page, 502, { error: 'x' });
  const { sentence } = await toWriteCard(page);
  await fillIn(page, [sentence.de]);
  await expectSolved(page, sentence, true);
  await page.getByRole('button', { name: 'Next' }).click();
  const next = await toWriteCard(page);
  await fillIn(page, [OTHER]);
  await expectSolved(page, next.sentence, false);
});
