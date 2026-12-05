# Decisions

Newest at the bottom. "W-1" marks choices made while building round W-1 that PRD.md does not state; the reviewer may overturn any of them.

## The ground rules

- 2026-12-05 — **Rebuild.** v2 replaces v1 as described in `PRD.md` (owner's decision). v1 is history in `legacy/` and `docs/history/`.
- 2026-12-05 — **Stack.** Vite + TypeScript, no UI framework, static output; Vitest, Playwright with axe, ESLint; exact versions.
- 2026-12-05 — **Licensing** (PRD §6). The glossary file stays on the owner's computer. Only the syllabus and grammar facts are used; sentences and English are our own; the site says it is not affiliated with Klett. The owner decided to follow the book. Not legal advice.
- 2026-12-05 — **A1 first, A2 later**, because the A2 glossary's layout breaks the extractor.
- 2026-12-05 — **Live AI** (owner's decision in chat). A model on Groq judges what the learner types and writes fresh sentences for later tests; checked bank sentences for every first meeting, code checks plus an AI grammar check, a label, daily limits and a fallback. PRD §2–§4, §6. W-2 builds only the test.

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

## W-2: Groq limits and models (read 2026-12-05)

- Pages: `console.groq.com/docs/rate-limits`, `/docs/models`, `/docs/deprecations`, `/docs/reasoning`, `/docs/structured-outputs`.
- Rate-limits page, per model, as requests a minute / requests a day / tokens a minute / tokens a day: `openai/gpt-oss-120b` 30 / 1,000 / 8,000 / 200,000; `openai/gpt-oss-20b` the same; `qwen/qwen3.8-27b` the same; `openai/gpt-oss-safeguard-20b` 3 / 1,000 / 2,000 / 200,000. Limits count per organisation; cached tokens do not count; a 429 carries `retry-after` in seconds.
- **Not certain:** the page's text calls this table the base limits of the Developer plan, and shows no readable Free table. The models page shows 250,000 tokens and 1,000 requests a minute (Developer) for the gpt-oss models. We pace by the lower numbers (`server/ai/pace.ts`). The owner's real limits are on `console.groq.com/settings/limits`.
- Models page, text models: production `openai/gpt-oss-120b`, `openai/gpt-oss-20b` (also still lists `llama-3.1-8b-instant` and `llama-3.3-70b-versatile`, "contact sales"); preview `qwen/qwen3.8-27b`, `openai/gpt-oss-safeguard-20b`, `minimaxai/minimax-m2.7`, `meta-models/muse-spark-open`. The deprecations page: the two Llama models were shut down for free and developer use on 2026-08-16.
- **Second judge model: `openai/gpt-oss-20b`.** The round asked for one with a larger daily limit; the rate-limits page lists no chat model with a larger one than `gpt-oss-120b` (the Llama 8B that had one is gone). `gpt-oss-20b` is a production model (Qwen is a preview), has its own daily allowance beside the 120b's, costs about half per token on a paid plan, and takes the same strict JSON answers.

## W-2: the AI layer and the test

- Answers are asked for with a strict JSON schema, reasoning left out of the reply. Reasoning effort: judge low (a learner waits for it), writer and checker medium.
- A 429 is waited out as told, at most twice. A wait over 120 s, or a message naming the daily limit, stops that model for the run.
- Code decides an empty answer (wrong) and the bank sentence itself, ignoring case, spaces and all punctuation, umlauts spelled out included (correct). This settles 5 of the 20 correct cases; the test runs the judge as the site would, so the model is asked 37 cases.
- A broken answer from the model counts against it in the test, whichever verdict was expected. On the site it would mean the normal check.
- The sentence count of an explanation is judged by code; a quoted German sentence inside it does not count. Over 25 words is reported but is not part of the bar.
- Fresh sentences: writer and checker share one version and one hash. The writer gets a fixed list of invented names, the grammar facts (verb forms from `conjugate`) and the two bank sentences not to repeat. The frame rule (a sentence shape for at most 2 words) is not applied to them.
- New content rule, for the bank too: a separable verb whose prefix stands apart must mark it (`targetPrefix`). The bank already did.
- Test sample: seed 20261205, 8 nouns, 5 verbs (one at least separable), 4 adjectives/adverbs, 3 phrases.
- A finished call is saved in `eval-runs/answers.jsonl` under a hash of the whole request, so a change of instructions, model or input asks again. For a completely new run, move `eval-runs/` away.
- Part 2 is never reported as PASS by the script: at best "COUNT MET", until the reviewer has read the sentences.
- The switches are read from the terminal only; `.env.local` is read for `GROQ_API_KEY` alone, and only when both switches are set.

