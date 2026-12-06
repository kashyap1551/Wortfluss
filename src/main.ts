import { loadBank, loadChapters, loadIndex, hasWord } from './content/load.ts';
import { chapterOf } from './content/path.ts';
import { progress } from './device.ts';
import { drawFromChapter, drawWords } from './engine/draw.ts';
import { rng } from './engine/random.ts';
import { Session } from './engine/session.ts';
import { REVIEW_AT_MOST } from './progress/progress.ts';
import './tokens.css';
import './styles.css';
import { choose, type Choice } from './ui/choose.ts';
import { h } from './ui/dom.ts';
import { header } from './ui/header.ts';
import { home } from './ui/home.ts';
import { privacy } from './ui/privacy.ts';
import { sessionScreen } from './ui/session.ts';
import { summary } from './ui/summary.ts';
import { TEXT } from './ui/text.ts';
import { typing } from './ui/typing.ts';

const app = document.querySelector<HTMLElement>('#app')!;

/** ?seed=7 replays the same words in the same order (used by the browser tests). */
const given = Number(new URLSearchParams(location.search).get('seed'));
const seeds = rng(given || Date.now());
const newSeed = () => Math.floor(seeds() * 2 ** 31);
/** The home page's sentence has a stream of its own, so that looking at the home page changes no session. */
const heroes = rng((given || Date.now()) + 1);

let session: Session | null = null;
let leave: (() => void) | null = null;
let first = true;
let screens = 0;

/** A session of these words. Those met before count as reviewed when finished; the others were kept when the learner met them. */
function begin(ids: readonly string[], seed: number, skipMeet = false): void {
  const before = new Set(ids.filter((id) => progress.has(id)));
  session = new Session(ids, seed, { skipMeet, onDone: (id, outcome) => before.has(id) && progress.review(id, outcome) });
  location.hash = '#/session';
}

async function start({ count, from }: Choice): Promise<void> {
  const seed = newSeed();
  const asked = screens;
  // A chapter fetches its own file; all together, every one.
  const { words } = from === 'mixed' ? await loadBank() : await loadChapters([from]);
  // A chapter's new words come the most used first; where the index cannot be had, in the chapter's own order.
  const order = from === 'mixed' ? [] : await loadIndex().then((index) => index[String(from)] ?? [], () => []);
  // The learner may have gone elsewhere while the words were on their way.
  if (screens !== asked) return;
  begin(from === 'mixed' ? drawWords(words, count, rng(seed)) : drawFromChapter(words, progress.met, count, rng(seed), order), seed);
}

/** The words that are due: only their chapters are fetched. */
async function review(): Promise<void> {
  const asked = screens;
  const index = await loadIndex();
  const due = progress.due().slice(0, REVIEW_AT_MOST);
  await loadChapters(due.flatMap((id) => chapterOf(index, id) ?? []));
  if (screens !== asked) return;
  const ids = due.filter(hasWord);
  if (!ids.length) return location.replace('#/');
  begin(ids, newSeed(), true);
}

function render(): void {
  screens++;
  leave?.();
  leave = null;
  const route = location.hash.replace(/^#\/?/, '');
  let nodes: HTMLElement[];
  let title = '';
  if (route === 'learn') {
    nodes = choose(start);
    title = TEXT.chooseTitle;
  } else if (route === 'session') {
    if (!session?.current) return location.replace('#/learn');
    nodes = sessionScreen(session, () => location.replace('#/summary'));
    title = TEXT.startLearning;
  } else if (route === 'summary') {
    if (!session || session.current) return location.replace('#/');
    nodes = summary(session);
    title = TEXT.summaryTitle;
  } else if (route === 'review') {
    const failed = h('p', { class: 'note', role: 'alert' });
    review().catch(() => (failed.textContent = TEXT.loadFailed));
    nodes = [header(), h('main', {}, failed)];
  } else if (route === 'privacy') {
    nodes = privacy();
    title = TEXT.privacyTitle;
  } else if (route === 'typing') {
    const screen = typing(rng(newSeed()));
    nodes = screen.nodes;
    leave = screen.leave;
    title = TEXT.typingTitle;
  } else {
    nodes = home(heroes);
  }
  document.title = title ? `${title} – ${TEXT.appName}` : TEXT.appName;
  app.replaceChildren(...nodes);
  window.scrollTo(0, 0);
  // A new screen starts at its heading; the session focuses its own card.
  if (!first) app.querySelector<HTMLElement>('h1[tabindex]')?.focus();
  first = false;
}

window.addEventListener('hashchange', render);
render();
