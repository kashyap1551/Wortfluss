import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { bare } from '../src/content/text.ts';
import type { ChapterFile, Word } from '../src/content/types.ts';
import { drawWords } from '../src/engine/draw.ts';
import { rng } from '../src/engine/random.ts';

const bank: Word[] = (JSON.parse(readFileSync(new URL('../content/a1/k01.json', import.meta.url), 'utf8')) as ChapterFile).words;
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

test('typing for 1 minute ends in the list of sentences typed', async ({ page }) => {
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
  const first = (await target.textContent())!;
  await page.keyboard.type('#');
  await expect(page.locator('.letter.wrong')).toHaveCount(1);
  await page.keyboard.press('Backspace');
  await expect(page.locator('.letter.wrong')).toHaveCount(0);
  await page.keyboard.type(first.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss'));
  await expect(page.locator('.letter.right')).toHaveCount([...first].length);
  await checkScreen(page, 'typing');
  await page.keyboard.press('Space');
  await expect(target).not.toHaveText(first);
  await expect(field).toHaveValue('');

  const second = (await target.textContent())!;
  await page.keyboard.type(second);
  await page.keyboard.press('Enter');
  await expect(target).not.toHaveText(second);
  await page.keyboard.type('x');

  await page.clock.runFor(30_000);
  await expect(timer).toHaveText(/0:(2\d|30)/);
  await page.clock.runFor(31_000);
  await expect(page.getByRole('heading', { level: 1, name: 'Time’s up' })).toBeVisible();
  const list = page.locator('ol.typed-list > li');
  await expect(list).toHaveCount(2);
  await expect(list.nth(0).locator('.sentence')).toHaveText(first);
  await expect(list.nth(1).locator('.sentence')).toHaveText(second);
  await expect(page.locator('main')).not.toContainText(/wpm|accuracy|score/i);
  await checkScreen(page, 'time up');
});
