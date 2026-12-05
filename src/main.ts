import { loadBank } from './content/load.ts';
import { drawWords } from './engine/draw.ts';
import { rng } from './engine/random.ts';
import { Session } from './engine/session.ts';
import './tokens.css';
import './styles.css';
import { choose } from './ui/choose.ts';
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

async function start(count: number): Promise<void> {
  const seed = newSeed();
  const asked = screens;
  const { words } = await loadBank();
  // The learner may have gone elsewhere while the words were on their way.
  if (screens !== asked) return;
  session = new Session(drawWords(words, count, rng(seed)), seed);
  location.hash = '#/session';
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
