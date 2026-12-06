# Wortfluss v2 — project primer

Read this first, then `PRD.md` (the product), `docs/HANDOFF.md` (state) and `docs/DECISIONS.md` (why).

## What it is

A static site for complete beginners learning German words inside short sentences, with no account, plus a calm typing page.
The look is round W-11’s (playful, clean, bold; light and dark). The word list follows the A1 textbook *Netzwerk neu* chapter by chapter; every sentence and all English are our own.
Since W-3 one thing leaves the browser: a Write answer that is not the bank sentence goes to our function `/api/judge`, which asks a model on Groq (owner's decision, 2026-12-05).
Wortfluss stores nothing the learner types. It keeps progress only (which words were met and when each is due, the day's count, the streak, one switch), in this browser (`localStorage`), and the browser also keeps one count of the day's checks. The browser calls no other host. Fresh AI sentences are not on the site.

## Stack

Vite + TypeScript, no UI framework, static output in `dist/`, and one Vercel function (`api/judge.ts`). Vitest (logic), Playwright with axe (browser), ESLint.
Versions are pinned exactly. All dependencies are dev-only. Fonts are self-hosted in `src/fonts/` (OFL, licences beside them).
Node 24 (it runs the `.ts` scripts directly, so use only erasable TypeScript and write `.ts` in relative imports).

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | local server |
| `npm run verify` | tsc, lint, unit tests, content:check, build; one OK line each |
| `npm run content:check` | the content rules over every chapter file |
| `npm run eval:ai` | the Day-0 test of the live AI (PRD §4). Without the owner's two switches it only prints its plan. `-- --fresh-only` runs the retry of the fresh sentences alone. The owner runs it; Claude Code is denied the switch |
| `npm run e2e` | browser tests, desktop and 375 px phone (once: `npx playwright install chromium`) |
| `npm run readme:shots` | takes the README's three pictures from a fresh build into `docs/img/` (same one-time install) |
| `npm run content:index` | writes `content/a1-index.json` and `content/a1-forms.json` from the chapter files; run it after changing a chapter (a unit test fails when they are old) |

GitHub Actions runs `verify` and `e2e` on every push and pull request.

## Where things are

- `src/engine/` session engine, word draw, answer check, seeded random. No DOM. `src/grammar/verbs.ts` verb tables. `src/typing/match.ts` (letters against the input) and `src/typing/run.ts` (a typing run: lines, clock, words at the end). `src/engine/almost.ts` (one letter off). `src/progress/` what the browser keeps (`progress.ts`: boxes, goal, streak; `days.ts`). `src/speech/speaker.ts` the device's own German voice. `src/device.ts` the one of each for the visit.
- `src/content/` types, loader (each chapter is its own file, fetched when a session or the typing needs the words), content rules (`check.ts`). `src/ui/` screens; all visible English is in `src/ui/text.ts`. Colours, type and shapes are in `src/tokens.css`, the only place a colour is written; `src/styles.css` uses them, and `tests/colours.ts` lists the pairs the contrast test holds against WCAG AA.
- `content/a1/kNN.json` one file per chapter (the source of truth; one token per line). `content/spelling-allow.json` names and words the dictionary lacks.
- `tests/unit/`, `e2e/`. `legacy/` is v1, kept as history, not built or tested. `docs/history/` v1's documents.
- `server/ai/` Groq client, judge, the site's rules for it (`site.ts`, served by `api/judge.ts`), the bank sentences it may be asked about (`bank.ts`: one import for each chapter file), fresh sentences, pacing; never imported by `src/`. `src/judge/client.ts` asks `/api/judge`. `scripts/eval/` the test run; its output goes to `eval-runs/` (ignored).
- `local/` (ignored by git) the Klett glossary extract. `scripts/glossary/` the extractor that makes it.

## Never break

1. `local/` is never committed, never quoted in a document, and none of the glossary's English or example sentences goes into the site.
   Use it only for which word belongs to which chapter, and for grammar facts (article, plural, verb forms).
2. Nothing moves on by itself. Every card waits for the learner. (The typing page has no cards: since W-15, the owner’s idea, its next line comes by itself once typed.)
3. Answer checking is lenient on case, spaces and final punctuation, and accepts ae/oe/ue/ss for ä/ö/ü/ß and e for é (that direction only, then shows the exact spelling), in Fill, Write and typing alike. Fill and Write also take *k. o.* for *k.o.* The reason is keyboard access, not German knowledge: many keyboards lack these letters. Typing asks for no punctuation at all (W-15). Never lenient on the word itself.
4. Verb tables come from code (`conjugate`), never typed per word and never from AI.
5. No accounts, tracking, analytics or ads. No paid service. Progress stays in the browser: it is never sent anywhere, and the voice is only one that is on the device. The only run-time call is the Write card's `/api/judge`; no key ever reaches the browser. The judge's text, shape and settings are pinned by hash: change them only on purpose, with a new test.
6. A word is learned in a sentence. A verb is met in a sentence with its form in use.

## Content rules

**Data** (`src/content/types.ts`): id, chapter, type (`noun`, `verb`, `adjective-adverb`, `phrase`), lemma, our own English;
nouns: article (`null` for names used without one; two, such as `der/das`, where both are said) and plural form (`null` if none, `pluralOnly` for die USA);
verbs: infinitive, separable prefix, auxiliary, participle, er-form (a verb with no perfect of its own, *möchten*, has `null` for both and `pastInstead`, the form said instead); `reflexive: true` for a verb the course lists with *sich*, whose forms then carry the pronoun; `simplePast` (*war*, *hatte*: *sein* and *haben* only), from which code builds the past table; optional gendered `partner`;
two sentences, each with `de`, `en`, `tokens` (text with punctuation, lemma, English gloss), `target`, `targetPrefix` for a separated prefix, and `also`:
the same sentence with the other article of a noun said with either (*der/das*, *die/das*), which Write accepts too.
A phrase learned as a unit is one token ("auf Wiedersehen").

**Which glossary rows become words:** nouns, verbs, adjectives, adverbs, useful phrases. Left out: article drills, grammar and classroom terms,
and pure function words as targets (pronouns, articles, bare prepositions, conjunctions; they appear in sentences, glossed).
A lemma already in an earlier chapter is not repeated. Masculine/feminine pairs name each other as partners.
List every left-out row with its reason in `docs/content/KNN-left-out.md`, German word only.

**Sentences:** two per word, written by us, never the book's. At most 8 words, present tense, main clauses, everyday topics,
natural German a native speaker would say, invented people with common names, no brands, no real people.
Prefer words of the chapter; keep each sentence simple. Natural, faithful English. Every token glossed in its context.

**The English must lead to the German.** The learner writes the sentence from it. Say "(formal)" where Sie is meant, "(female)" where
the noun is a female person and English hides it, and do not write "this" for *der/die/das*.

**Learned from the fresh-sentence test (W-5), for every sentence, bank sentences too:**
1. The English gets "(female)" only when the word itself is a female person noun (*Partnerin*, *Lehrerin*), never for things, places or languages. (Code.)
2. A person's name agrees with the nouns about them: *Anna ist meine Partnerin*, never *mein Partner*. (Review.)
3. Negation says exactly what the English says: *kein Brot mehr* for "no longer … bread". (Review.)
4. Main clauses only in A1, no exception. (Code: no comma followed by dass, weil, wenn, ob, welche, welcher, welches, wie, was or wo.
   One thing passes, a direct question after a short opener, as in *Ja, wo bist du?*: before the comma only one or two of Entschuldigung, Hallo, Hi, Hey, Guten Morgen, Guten Tag, Guten Abend, Ja, Nein, Bitte, Okay, Tschüs, Danke or a name
   (a token glossed "(name)"), after it wie, was, wo or welche… (also *wie viel*/*wie viele*, and *welche…* or *wie viel…* with one noun), at once a present-tense verb (any form the verb tables or the rule make), and no further comma.
   Code cannot see a subordinate clause without these words, such as *Ich glaube, das ist richtig*: the review must.)
5. The tokens join to the sentence. (Code.)

**`content:check` enforces:** the schema; a lemma and gloss on every token; the target token's lemma is the word's; joined tokens give `de`;
at most 8 words; a separated verb prefix is marked; only the letters A to Z, ä, ö, ü, ß and é, space, `, . ! ? -`; "(female)" in a sentence's English or glosses only if the word's English has it, and only a *die* noun's English may have it; no comma before a subordinating word, save the opener question (rule 4 above); `also` on a word's first sentence where it gives an article to a noun said with either (`[]` if both read alike), each entry spelled, as long as `de` and not `de` itself; no two identical sentences; no sentence frame (sentence minus the target) used by more than 2 words;
every token, plural and participle spelled as in `dictionary-de` or listed in `spelling-allow.json` (check each addition by hand); English not empty;
unique ids and lemmas; partners that name each other.

## Review process for every new chapter

1. Check grammar facts and chapter membership against `local/glossary-a1.json`, and that no sentence copies a book example.
2. `npm run content:check`.
3. A separate review in a fresh context (a subagent that did not write them) over every sentence: grammar, word order, articles and endings,
   level, faithful English, glosses. Changed German sentences go back to it. Log each finding and fix in `docs/content/KNN-review.md`.
4. The reviewer (Claude in chat) reads the sentences before they ship. PRD §4 sets the pass mark.

## How we work

- The owner gives rounds in `docs/rounds/`. The reviewer makes product calls; the owner does only the steps that need him.
- Test first for logic: red, then green. Run `npm run verify` and `npm run e2e` before calling anything done.
- Anything chosen that PRD.md does not say goes in `docs/DECISIONS.md`. New visible English goes in `src/ui/text.ts` and `docs/WORDING.md` as DRAFT.
- Branch per round, commits by named files with the noreply address `257561071+kashyap1551@users.noreply.github.com`, message starting with the round ("W-2 ...").
- Never read `.env` files. Never merge unless the owner says so.

## Where to pick up

Round W-16 added Listen buttons, progress kept in this browser (reviews, a daily goal, a streak), a chapter path, *Almost!* for one wrong letter, and typing with *My words*. The A1 bank is complete (1692 words, 3384 sentences); pull requests up to #13 (W-16) are merged. Round W-17 (branch `w-17-answers`) made *Almost!* keep the word's box and put a chapter's new words in the order of how often they are used in the bank.
**No screen or deploy work for fresh sentences before their retry (`npm run eval:ai -- --fresh-only`, run by the owner) has passed; if it fails, they are dropped.** Next steps and open points: `docs/HANDOFF.md`.
