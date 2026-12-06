# W-17 report: W-16's answers

Written for the reviewer. Branch `w-17-answers`, not merged. No AI call, no paid service, no account. `npm run verify` and `npm run e2e` are green.

## What changed

| Part | Done | Notes |
| --- | --- | --- |
| A Records | yes | Merge hash of pull request #13 (`bc12fcede643635acbde965e56a069a869af6965`) in DECISIONS and HANDOFF. The 26 rows of the W-16 table are APPROVED in WORDING.md. Each answer of part B is one dated line in DECISIONS. |
| B1 *Almost* keeps the box | yes | An *Almost!* answer keeps the word in its box: not up, not back to box 1. The word still comes back once more. A wrong answer still sends it to box 1; a clean session moves it up one; an almost and a wrong answer in the same session give box 1, in either order. The word still counts for the day. |
| B2 to B10 | yes | As answered. B9 is one line at the top of HANDOFF's open points. |
| C Useful order | yes | A chapter's new words come the most used first. The count is made by `npm run content:index` and kept in `content/a1-index.json`. Mixed is unchanged. |

How *Almost* is built: `Session.answer(passed, slip)` and `onDone(id, 'clean' | 'almost' | 'wrong')`; `Progress.review(id, outcome)`. The card passes `slip` only when the answer failed by one letter. The old W-16 lines in DECISIONS that said an *Almost* sends the box back to 1 now say they were changed.

How the count is made (`uses` in `scripts/index-content.ts`): over all 3,384 sentences (both sentences of every word, every chapter), the tokens whose lemma or text is the word's lemma or one of its own forms (plural, infinitive, participle, er-form). A token counts once for a word. Words used as often keep the chapter's order. The index file lists each chapter's ids in this order; a session reads its chapter's order from it (the file is already fetched on the choice page), and falls back to the chapter's own order if it cannot be had. The file is the same size.

## Kapitel 1: the first 10 new words

| | Before (the chapter's list) | After (most used first) |
| --- | --- | --- |
| 1 | Bulgarisch | sein |
| 2 | Deutsch (the language) | sehr |
| 3 | Englisch | bitte |
| 4 | Indonesisch | gut |
| 5 | international | nicht |
| 6 | Italienisch | kommen |
| 7 | Japanisch | gehen |
| 8 | Russisch | machen |
| 9 | Serbisch | ganz |
| 10 | Türkisch | lesen |

The next five are *wie*, *wohnen*, *schreiben*, *sprechen*, *zehn*. *Bulgarisch* is used twice in the whole bank (its own two sentences) and now comes 100th of 153.

## The tests

Unit (490 passed, from 480):
- `content-index.test.ts`: the count on a small made-up chapter (a word, a verb found by its er-form, a noun found by its plural); the count of *wie* in the real bank against a plain search of the tokens; most used first and ties in the chapter's order, on made-up counts and on every chapter of the real index; Kapitel 1's first 5 are among its 15 most used and *Bulgarisch* is not in the first 15; the index file is up to date.
- `progress.test.ts`: an almost keeps box 3 (and box 1 and box 5), due after the days of that box, and counts for the day.
- `session.test.ts`: only slips gives *almost*, and the word is asked once more (four times, not three); an almost and a wrong answer give *wrong* whichever comes first; the existing ones now read `'clean'` and `'wrong'`.
- `draw.test.ts`: new words in a given order, those met left out, partners as before, words the order does not name last.

Browser (98 passed, from 96, each on desktop and phone): two chapter tests changed (Kapitel 1 begins with its five most used words, not with *Bulgarisch*; a chapter chosen by hand begins with its most used word); new: a word in box 3 reviewed with one Fill slip is still in box 3, due in 7 days, and counted for the day.

## New sentences

None. The table of W-16 is approved as written; nothing was added or changed. Not touched: `loadFailed`, `noPerfect` and `pastFrom` are still DRAFT in WORDING.md; they were not in the W-16 table.

## Questions for the reviewer

1. **The count does not put *guten Tag* or *heißen* first.** By the rule as written, a word's use is how often it appears in the bank's sentences, and the bank gives each word only its own two sentences and a few others. *guten Tag* appears twice (its own two sentences, so 108th of 153), *heißen* 11 times (39th), *wie* 35 (11th). The first words are now useful (*sein*, *sehr*, *bitte*, *gut*, *nicht*), but a beginner's greeting still comes late in Kapitel 1. If you want *guten Tag* and *heißen* early, that needs a hand-made order for the chapter (our own, a few lines in `scripts/index-content.ts`) or a bonus for words of the chapter's own title. I did not add either.
2. **The count looks at the token's lemma as well as its text**, so *geht* counts for *gehen*. Two words with the same lemma (*Deutsch*, the language and the adjective) get the same count and keep the chapter's order after it. I chose this where the round was silent; it is in DECISIONS.
3. The README pictures were not taken again: none of them shows a chapter's first words.
