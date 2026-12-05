# Decisions

Newest at the bottom. "W-1" marks choices made while building round W-1 that PRD.md does not state; the reviewer may overturn any of them.

## The ground rules

- 2026-12-05 — **Rebuild.** v2 replaces v1 as described in `PRD.md` (owner's decision). v1 is history in `legacy/` and `docs/history/`.
- 2026-12-05 — **Stack.** Vite + TypeScript, no UI framework, static output; Vitest, Playwright with axe, ESLint; exact versions.
- 2026-12-05 — **Licensing** (PRD §6). The glossary file stays on the owner's computer. Only the syllabus and grammar facts are used; sentences and English are our own; the site says it is not affiliated with Klett. The owner decided to follow the book. Not legal advice.
- 2026-12-05 — **A1 first, A2 later**, because the A2 glossary's layout breaks the extractor.

## W-1: session

- Gaps are counted as other cards in between: 1, 3, 6. A failed test returns after 2. When three words are in progress and nothing is due, the earliest is pulled forward, so gaps shrink, mostly at the end.
- Fill 1 uses the sentence that was met, Fill 2 the other sentence, Write the first one again.
- "No card twice in a row" also means no word twice in a row. When only one word is left, a passed word is slipped in as a "Review" card that counts for nothing. A one-word session (not offered on screen) shows the Meet card again instead.
- An empty answer is not judged; "Show answer" is the way to give up, and counts as wrong.

## W-1: screens

- Tap-to-gloss is on session cards and on the list after typing, not on the sentence while it is being typed.
- Typing ignores case. A sentence is finished when every character, final punctuation included, has been typed, right or wrong. The list shows finished sentences only.
- Typing draws sentences from all chapters at random.
- `?seed=N` replays the same words in the same order (for tests).
- Fonts: Libre Baskerville and Source Sans 3, Latin subset, from the Fontsource packages.

## W-1: content

- A phrase learned as a unit is one token. A separated prefix is marked with `targetPrefix` and Fill shows two gaps.
- Countries and languages are nouns with `article: null`; only die Schweiz, die Türkei, die Ukraine and die USA carry an article. Numbers are `adjective-adverb`.
- Question adverbs (wie, wo, woher) are words; question pronouns (was, wer) are not. *nicht* is a word (an adverb). *andere*, *minus*, *darauf*, *Befinden* are left out; *Würstel* is left out because English cannot tell it from *Würstchen*.
- *zweit* is taught as the phrase *zu zweit*.
- The note "changes like an adjective: ein Kranker" sits in the English of *Kranke*, as the model has no note field.
- nspell mishandles `dictionary-de`: a compound-only second entry hides everyday words (*gut*, *lernen*). `content:check` drops those entries. Compounds nspell cannot build are in `content/spelling-allow.json`.
- `dictionary-de` is GPL; it is a dev tool only and nothing of it ships.

## W-1: project

- v1's `package.json` and lock file were removed, not moved to `legacy/`, so jsdom and its `ws` warning are gone. v1's tests are not runnable; git history has the setup.
- "No edits outside this folder" cannot be one deny rule (a deny would cover this folder too). The committed rules name home folders; `.claude/settings.local.json` (not committed, so no private folder names are published) names the owner's other Desktop folders. Claude Code also asks before any other edit outside the project.
