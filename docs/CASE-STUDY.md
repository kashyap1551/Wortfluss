# Wortfluss: a short case study

Sources are in brackets. Live: <https://wortfluss-roan.vercel.app>

## 1. What it is

German words in real sentences, for complete beginners, with no account. A learner meets each new word in a sentence, fills it back in, and later writes a whole sentence from its English ([README](../README.md)).

The word list follows the A1 textbook *Netzwerk neu* chapter by chapter. The sentences and English are the project's own, not the book's, and Wortfluss is not affiliated with its publisher, Klett ([PRD §2, §5, §6](../PRD.md)).

## 2. Why

In the owner's own words:

> I'm learning German myself and remember words best in sentences, not lists. I wanted a place to learn ten words that way, with no account, no ads and nothing to pay.

## 3. How it was built

A product management student directed it, building with Claude Code ([README](../README.md)). A reviewer (Claude, in a chat) makes the product calls and writes one file for each round of work. A builder (Claude Code) carries it out on a separate branch, notes its own choices, and never merges. The owner does the steps that need a person ([PRD](../PRD.md); [how we work](../CLAUDE.md); [decisions, W-8](DECISIONS.md)). This second version of Wortfluss took 13 rounds, W-1 to W-13 ([rounds](rounds/)).

The sentence bank grew a few chapters at a time:

1. The builder wrote two sentences for every word, and code checked spelling, length, word meanings and more ([rules](../CLAUDE.md)).
2. An AI that had not written them reviewed each chapter and logged findings and fixes ([content reviews](content/)).
3. The reviewer then read the sentences, all 3,384 of them across the rounds. These reads found no German error and changed some English ([PRD §4](../PRD.md); [decisions, W-6 to W-9](DECISIONS.md)).

All these checks are by code or AI. The repository records no reading by a native speaker.

## 4. How AI is used, and kept honest

On the live site AI has one job. When an answer on a "Write the sentence" card differs from the course's sentence, a model on Groq says whether it is another right way to say it. If not, it explains the mistake in one sentence and suggests a correction. Wortfluss stores nothing the learner types ([README](../README.md)).

**A test came first.** The reviewer wrote 42 cases: 22 beginner mistakes, all of which had to be judged wrong, and 20 different but right answers, of which at most 2 could be refused. The model `openai/gpt-oss-120b` caught all 22 and refused none of the right ones. The smaller `openai/gpt-oss-20b` failed: it refused 2 right answers, and some explanations were in German or too long ([cases](ai-eval/judge-cases.json); [results](ai-eval/day0-results.md)).

**Only the course's sentences.** Unless the English and German sent are exactly one sentence of the bank, the server refuses (error 400) without calling a model ([server rules](../server/ai/site.ts); [live check](ai-eval/day0-results.md)).

**Limits and a fallback.** Each visitor gets 30 checks a day and 6 a minute; each running copy of the server function allows 200 a day; Groq has its own limits. At a limit, after 8 seconds, or on a failure, the card says so and only the course's sentence counts ([README](../README.md)).

**Tried, not used.** AI sentences written live were also tested. Only 28 of a planned 40 were usable, below the bar of 30; the run also hit the day's AI allowance after 18 of 20 words. Among the 28, the reviewer found two German errors that the automatic checks had passed, such as *Anna ist mein Partner* about a woman. None are on the site. One stricter retry remains; if it fails, the feature is dropped ([PRD §4](../PRD.md); [results](ai-eval/day0-results.md)).

## 5. What went wrong on the way

- **A rule rewrote a correct sentence.** A code check meant to keep sentences simple also refused a plain question after a comma, so in round W-5 *Entschuldigung, wo ist der Bahnhof?* was changed to get past it. W-6 made the rule fairer and restored the sentence ([decisions](DECISIONS.md)).
- **The judge first accepted any text.** Strangers could have used the owner's AI allowance as a free German checker. W-4 closed this before the key was set ([decisions, W-3 and W-4](DECISIONS.md)).
- **A wrong past form.** The card for *möchten* showed *hat gemocht*, which belongs to another verb, *mögen*. A review flagged it, the builder kept it because the course's word list has it, and the reviewer overruled that in W-7 ([decisions, W-6 and W-7](DECISIONS.md)).
- **Dictionary forms copied by spelling.** In *Fragen Sie bitte den Hausmeister*, the verb was filed under the noun *Frage*, so tapping it named the wrong word. A review caught this before the chapter shipped. In W-8 the method changed, and a wider automatic check found one more slip ([chapter 7 review](content/K07-review.md); [round W-8](rounds/W-8.md); [decisions](DECISIONS.md)).
- **Tests passed, but it looked wrong.** After the redesign, a walk through the preview showed a gap that looked grey in dark mode, and a card that emptied after "Check" while its sentence reappeared below. W-12 fixed both ([round W-12](rounds/W-12.md)).

## 6. Numbers

On 5 December 2026:

| What | Number | Source |
| --- | --- | --- |
| Chapters, words, sentences | 12, 1,692, 3,384 | `npm run content:check` |
| Unit tests | 396 | `npm run verify` |
| Browser tests, with accessibility checks | 48 (24 each on desktop and phone size) | `npm run e2e` |
| Script on the first page | 30 kB, 12 kB compressed; 26 to 30 kB since W-7 | build; [state](HANDOFF.md) and its history |
| The home page also loads | chapter 1 for its sample sentence (118 kB, 23 kB compressed) and four fonts (79 kB) | [state](HANDOFF.md) |

## 7. What is left

- **The next level, A2.** The current tool cannot yet extract its word list ([state](HANDOFF.md); [decisions](DECISIONS.md)).
- **The retry of live sentences**, which the owner runs ([state](HANDOFF.md)).
- **Safari and real phones.** Browser tests use Chrome's engine, with an imitated phone; no check in Safari or on a real phone is recorded ([state](HANDOFF.md); [test setup](../playwright.config.ts)).
