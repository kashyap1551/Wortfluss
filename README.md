# Wortfluss

German words in real sentences, for complete beginners, with no account. **Live: <https://wortfluss-roan.vercel.app>**

The word list follows the A1 textbook *Netzwerk neu* (Klett) chapter by chapter; every sentence and all English are our own. Not affiliated with Klett. The A1 word list is complete: all 12 chapters, 1692 words, 3384 sentences.

How it was built, what went wrong and what is left: [a short case study](docs/CASE-STUDY.md).

![The home page, with a sample German sentence](docs/img/home.png)

## How a session works

Pick 5, 10 or 20 new words. You meet each word in a sentence, later fill it into that sentence and into a second one, and finally write a whole sentence from its English. Words come back at growing gaps; a wrong answer shows the right one and comes back sooner. Every word of a sentence can be tapped for its meaning, and nothing moves on by itself. At the end you see what you learned, with plurals and verb forms. A Listen button says a sentence or a word in your device's own German voice, if it has one. The site remembers which words you met and brings them back after 1, 3, 7, 14 and 30 days, with a goal of 10 words a day; this stays in your browser. You can learn chapter by chapter or mixed. A second page, "Learn German by typing", is a minute or two of calm typing.

![A gap filled correctly: the word under a green highlighter](docs/img/fill-correct.png)

![The words learned, as tiles with their articles in colour](docs/img/summary.png)

## Where AI comes in

- **The sentence bank** is written by AI (Claude Code) while the site is built. Code checks every sentence, a separate review pass reads each chapter, and the reviewer (Claude, in chat) reads it before it ships. Verb tables come from code.
- **A live judge** on the "Write the sentence" card, for the course's own sentences only: the server refuses any other. If your answer is not the course's sentence, a model on Groq says whether it is another right way to say it; if not, it explains the mistake in one sentence and suggests a correction. It passed a [test](docs/ai-eval/day0-results.md) first.
- **Its limits:** 30 checks a day and 6 a minute per visitor, 200 a day per running instance of the server function, and Groq's own limits. At a limit, after 8 seconds or on any failure, the card says so and only the course's sentence counts.
- AI sentences made live are **not** on the site: they failed their test once.

## Privacy

A "Write the sentence" answer that differs from the course's sentence is sent, with that sentence and its English, to Groq to be judged, and Wortfluss stores nothing you type (your progress is kept only in your browser): [privacy](https://wortfluss-roan.vercel.app/#/privacy).

## Run it

Node 24. `npm ci`, then `npm run dev`. The judge's function does not run in this local server, so Write cards fall back to the course's sentence.

## Tests

`npm run verify` (types, lint, unit tests, content rules, build). `npm run e2e` (browser tests with accessibility checks, desktop and phone; once: `npx playwright install chromium`). Neither calls an AI.

## Documents

[Product](PRD.md) · [Project primer](CLAUDE.md) · [State](docs/HANDOFF.md) · [Decisions](docs/DECISIONS.md) · [Wording](docs/WORDING.md) · [Content reviews](docs/content/) · [AI tests](docs/ai-eval/) · [Rounds](docs/rounds/) · [v1 history](docs/history/)

## Built with

Vite and TypeScript without a UI framework, one Vercel function, Groq, Vitest, Playwright with axe, ESLint. Fonts: Bricolage Grotesque and Atkinson Hyperlegible (OFL), served by the site itself.

Directed by a product management student, built with Claude Code.
