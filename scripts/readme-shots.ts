// The README's three pictures, from a fresh build: npm run readme:shots (once: npx playwright install chromium).
// Light, 1280 wide, kept in git under docs/img/. A fixed seed gives the same words each time. No AI call.
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium, type Page } from '@playwright/test';
import { build, preview } from 'vite';
import { answerOf } from '../src/content/text.ts';
import type { ChapterFile } from '../src/content/types.ts';

/** Its five words are nouns with der, die and das among them and no verb, so the summary's tiles stay on one screen. */
const SEED = 2001;
const WIDTH = 1280;
const root = new URL('../', import.meta.url);
const out = fileURLToPath(new URL('docs/img/', root));

const chapters = new URL('content/a1/', root);
const bank = new Map(
  readdirSync(chapters)
    .filter((name) => name.endsWith('.json'))
    .flatMap((name) => (JSON.parse(readFileSync(new URL(name, chapters), 'utf8')) as ChapterFile).words)
    .map((word) => [word.id, word]),
);

async function shoot(page: Page, name: string, below?: string): Promise<void> {
  // No focus ring and no hover in a still picture, and every font in place.
  await page.mouse.move(0, 0);
  await page.evaluate(async () => {
    (document.activeElement as HTMLElement | null)?.blur();
    await document.fonts.ready;
  });
  const end = below ? await page.locator(below).boundingBox() : null;
  const height = end ? Math.ceil(end.y + end.height + 40) : await page.evaluate(() => document.documentElement.scrollHeight);
  await page.screenshot({ path: `${out}${name}.png`, fullPage: true, clip: { x: 0, y: 0, width: WIDTH, height } });
  console.log(`docs/img/${name}.png`);
}

async function answer(page: Page): Promise<string> {
  const card = page.locator('article.card');
  const [kind, id, n] = await Promise.all(['data-kind', 'data-word', 'data-sentence'].map((a) => card.getAttribute(a)));
  const sentence = bank.get(id!)!.sentences[Number(n)]!;
  if (kind === 'meet') {
    await page.getByRole('button', { name: 'Got it' }).click();
    return kind;
  }
  const gaps = [sentence.target, sentence.targetPrefix].filter((i) => i !== undefined);
  const answers = kind === 'write' ? [sentence.de] : gaps.map((i) => answerOf(sentence.tokens[i]!));
  for (const [i, text] of answers.entries()) await card.locator('input').nth(i).fill(text);
  await card.locator('input').last().press('Enter');
  await card.locator('.verdict.is-right').waitFor();
  return kind!;
}

await build({ logLevel: 'warn' });
const server = await preview({ preview: { port: 4319, strictPort: true }, logLevel: 'warn' });
const browser = await chromium.launch();
try {
  mkdirSync(out, { recursive: true });
  const page = await browser.newPage({ viewport: { width: WIDTH, height: 800 }, colorScheme: 'light', reducedMotion: 'reduce' });
  const base = `${server.resolvedUrls!.local[0]!}?seed=${SEED}`;

  await page.goto(base);
  await page.locator('.hero .sentence').waitFor();
  await shoot(page, 'home');

  await page.getByRole('link', { name: 'Start learning' }).click();
  await page.getByRole('radio', { name: '5' }).check();
  // The seed's words are a random draw from all chapters: the pictures keep to them.
  await page.getByLabel('From', { exact: true }).selectOption('mixed');
  await page.getByRole('button', { name: 'Start' }).click();
  let filled = false;
  for (let turn = 0; turn < 60; turn++) {
    await page.locator('article.card, ul.words').first().waitFor();
    if (await page.locator('ul.words').isVisible()) break;
    const kind = await answer(page);
    if (kind === 'meet') continue;
    if (kind === 'fill' && !filled) {
      filled = true;
      await shoot(page, 'fill-correct', '.result');
    }
    await page.getByRole('button', { name: 'Next' }).click();
  }
  await page.locator('ul.words').waitFor();
  await shoot(page, 'summary', '.summary .actions');
} finally {
  await browser.close();
  await server.close();
}
