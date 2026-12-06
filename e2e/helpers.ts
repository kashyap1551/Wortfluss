import { readdirSync, readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, type TestType } from '@playwright/test';
import { bare } from '../src/content/text.ts';
import type { ChapterFile, Word } from '../src/content/types.ts';
import { drawWords } from '../src/engine/draw.ts';
import { rng } from '../src/engine/random.ts';

/** Every chapter file, in the order the app loads them (src/content/load.ts). */
export const chapters = new URL('../content/a1/', import.meta.url);
export const bank: Word[] = readdirSync(chapters)
  .filter((name) => name.endsWith('.json'))
  .sort()
  .flatMap((name) => (JSON.parse(readFileSync(new URL(name, chapters), 'utf8')) as ChapterFile).words);
export const wordById = (id: string) => bank.find((w) => w.id === id)!;

/** The words the app draws for ?seed=, computed the same way as src/main.ts. */
export const drawnFor = (seed: number) => drawWords(bank, 5, rng(Math.floor(rng(seed)() * 2 ** 31))).map(wordById);
/** A seed whose five words hold a verb, so the summary has a table. */
export const SEED = Array.from({ length: 500 }, (_, i) => i + 1).find((s) => drawnFor(s).some((w) => w.type === 'verb'))!;

/** Serious and critical accessibility problems, and sideways scrolling: both must be absent on every screen. */
export async function checkScreen(page: Page, name: string) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  const bad = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`), `axe on ${name}`).toEqual([]);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, `sideways scroll on ${name}`).toBeLessThanOrEqual(0);
}

export async function currentCard(page: Page) {
  const card = page.locator('article.card');
  const [kind, id, n] = await Promise.all(['data-kind', 'data-word', 'data-sentence'].map((a) => card.getAttribute(a)));
  const word = wordById(id!);
  const sentence = word.sentences[Number(n)]!;
  const answers = kind === 'write' ? [sentence.de] : [sentence.target, sentence.targetPrefix].filter((i) => i !== undefined).map((i) => bare(sentence.tokens[i]!.text));
  return { card, kind: kind!, word, sentence, answers };
}

export async function fillIn(page: Page, answers: string[]) {
  const fields = page.locator('article.card input');
  for (const [i, answer] of answers.entries()) await fields.nth(i).fill(answer);
  await fields.nth(answers.length - 1).press('Enter');
}

/** For every spec: nothing may be asked of another host. */
export function guardForeign(test: TestType<{ page: Page }, object>): void {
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
}
