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


## W-3: what the Day-0 test decided (owner, in chat, 2026-12-05)

- The judge passed on `openai/gpt-oss-120b` and failed on `openai/gpt-oss-20b`. Fresh sentences failed. Results: `docs/ai-eval/day0-results.md`.
- **The judge goes live. Fresh sentences get one retry with stricter rules; if they fail again, they are dropped.**

## W-3: the live judge

- Choices the round did not state: `en` and `ref` are held to 200 characters like the answer, an empty text is refused, and the request must be `application/json` (so another site's page cannot send it without being asked first). Every refusal is 400.
- The function does not check that `en` and `ref` come from the bank. Anyone can therefore ask it to judge their own sentences, inside the limits. (Changed in W-4.)
- A visitor is the SHA-256 of a random daily salt and the address in `x-forwarded-for`, which Vercel writes itself (vercel.com/docs/headers/request-headers, read 2026-12-05). The day is the UTC day. A judgement counts when the model is asked, also if it then fails.
- The model's answer is shown only if the explanation is one sentence of at most 25 words on one line, and the better sentence is one line of at most 200 characters.
- Groq is asked once: no waiting out a 429. A failure writes one line to the function's log with the status only, never the key, the address or the answer.
- The browser stops at 30 checks a day (UTC), counted in `localStorage`. This one number is the only thing kept; the privacy page says so.
- While the judge is asked, the card shows "Checking your answer…" and its buttons are off.
- The privacy page is `#/privacy`. The link on the Write card opens it in a new tab, so the session is not lost. The home footer links to it too.
- The privacy page names Groq's page by title and date without its address, so that the built site holds no "groq.com" (a test). The address: `console.groq.com/docs/your-data`.
- `tsconfig.json` has `rewriteRelativeImportExtensions`. Without it Vercel's build succeeds and the function fails to start, because the compiled files still import `.ts` files (seen with `vercel build`, CLI 68.6.0, on 2026-12-05; with it the built function loaded and answered). `tests/unit/function.test.ts` holds this.
- `package.json` asks for Node `24.x` instead of `>=24`: Vercel reads this field, and an open range would likely give a newer major than the one the project uses.

## W-3: the retry of fresh sentences (instructions version 2, hash `664f74fdd951`)

- Code checks added for fresh sentences only (the bank is reviewed by people): "(female)" in the English or in a gloss only if the word's own English has it; no comma before dass, weil, wenn, ob, welche, welcher, welches, wie, was or wo, also welchen and welchem. The second check also refuses a main clause such as "Hallo, wie geht es dir?".
- Name agreement and negation are left to the instructions of writer and checker; the writer is now told which names are women's and which men's.
- The new sample: seed 20261206, from the words of Kapitel 1 that the first test did not use, spread as before.
- `npm run eval:ai -- --fresh-only` runs the retry alone. Without it the run has both parts, now with the new sample.

## W-4: the judge only judges the bank's own sentences (reviewer, 2026-12-05)

- Before the key goes in: `/api/judge` takes a request only if `en` and `ref` are exactly the English and German of one sentence of the content bank. Anything else gets 400, Groq is not called and no limit is used up. So nobody can use the owner's Groq allowance as a free German checker for their own sentences. The answer stays limited to 200 characters.
- `server/ai/bank.ts` imports the chapter files themselves, so they are part of the function when it is built; nothing is read from the request or fetched. It names each file: a unit test fails if a chapter is missing. (Reading the folder at start was not chosen: Vercel would have to be told to ship the files.)
- A page opened before a sentence was changed gets 400 for it, and the card falls back to the course's sentence.

## W-4: words approved (owner, in chat)

- 2026-12-05: the owner approved the W-3 words as written: the five Write-card lines, the privacy page and README.md (with the clause on the guard).

## W-5: records (2026-12-05)

- Pull request #2 (W-2 to W-4) was merged by the reviewer on the owner's go (about 05:29 Berlin time, merge `6583968`). The owner set a Groq key made only for Wortfluss in Vercel. The reviewer's live check of the judge passed (about 05:31; `docs/ai-eval/day0-results.md`, "Live").

## W-5: what the fresh-sentence test taught, now bank rules

- 2026-12-05 — The lessons hold for every sentence of the bank too (CLAUDE.md, "Content rules"). The "(female)" check and the main-clause check moved from the fresh-sentence rules to the rules of every sentence.
- 2026-12-05 — Code cannot know that a noun is a person: it holds "(female)" in a word's English to *die* nouns, and the review does the rest.
- 2026-12-05 — The main-clause check also refuses a main question after a comma. In Kapitel 1, *Entschuldigung, wo ist der Bahnhof?* became *Entschuldigung, ist das der Bahnhof?*; seven sentences that put "(female)" on another word were rewritten.

## W-5: Kapitel 2 and 3

- 2026-12-05 — ***Café* is left out for now**: é cannot be typed from the on-screen keys, and the answer check does not take e for é. Teaching it needs a decision (a key, or one more leniency).
- 2026-12-05 — *Zumba* is left out: it is a brand name.
- 2026-12-05 — Left out as classroom material, like *Kursplakat*: *Lernwortschatz, Übungsbuch, Lernkarte, Artikelbild, Bildgeschichte*. As grammar terms: among others *Endung, Form, Artikel, bestimmt*. *weitere* is left out as a determiner, like *andere*.
- 2026-12-05 — Kept, though they also serve exercises: *ankreuzen, markieren, Kapitel, Seite, passend, gegenseitig*.
- 2026-12-05 — *ja, nein, grüezi, grüß Gott, moin, zu dritt, zu Fuß* are phrases; numbers are `adjective-adverb`, *Million* and *Milliarde* nouns. *dritt* is taught as *zu dritt*. Sports used without an article (*Fußball, Tennis…*) are nouns with `article: null`.
- 2026-12-05 — The row "es gibt" is the verb *geben*, with one sentence for each use. Plural-only nouns carry `plural: null`, as *die USA* does.
- 2026-12-05 — A female noun whose English hides it says "(female)" (*Ärztin*); one with an English word of its own does not (*Kellnerin* waitress, *Schauspielerin* actress, *Handwerkerin* craftswoman).
- 2026-12-05 — The compact format used to write the chapters stayed a temporary script again: the JSON is the only source.
- 2026-12-05 — Against the review's suggestion, *Theater-Festival* keeps its hyphen and *Bauzeit, Frühling, Herbst* keep no plural: the course word list has it so.
- 2026-12-05 — The browser tests read every chapter file, in the order the app loads them.

## W-6: records (2026-12-05)

- Pull request #3 (W-5) was merged by the reviewer on the owner's go (merge `b3d6455`). The reviewer read all 676 new Kapitel 2 and 3 sentences and the 8 rewritten Kapitel 1 sentences: no German error found. One note of style (*Die meisten Lehrer hier sind weiblich*; *Lehrkräfte* would be more natural) was left.

## W-6: a fairer comma rule (reviewer)

- 2026-12-05 — A comma before a W-word is allowed in a direct question after a short opener. Chosen while building it: the opener is one or two words before the first such comma, each one of *Entschuldigung, Hallo, Ja, Nein, Bitte, Okay, Tschüs, Danke* or a token glossed "(name)"; the W-words are *wie, was, wo* and *welche…* (*dass, weil, wenn, ob* never pass); the next token is a present-tense form of a verb of the bank, or of one that follows no rule (*sein, haben*, the modals…); no comma follows.
- 2026-12-05 — It stays strict where it cannot know: other openers (*Hi, Hey, Guten Morgen*), a verb that is neither in the bank nor irregular, and *wie viel …* or *welche Farbe …* (no verb right after the W-word) are still refused.
- 2026-12-05 — The check is the one fresh sentences go through too, so they are loosened in the same way; their instructions and hash are unchanged. For a fresh sentence only the word itself and the irregular verbs count as known.
- 2026-12-05 — *Entschuldigung, wo ist der Bahnhof?* is back in Kapitel 1.

## W-6: é typed as e (reviewer)

- 2026-12-05 — "e" where the sentence has é counts as correct, and the exact spelling is shown, in Fill, Write and typing. Not the other way round, and no other accent. The reason is keyboard access, not German knowledge, as for ß and ss. No é key was added. é is allowed in a sentence (the only accented letter beside the umlauts).
- 2026-12-05 — *Café* is now taught in Kapitel 2. Because the judge's code check is the same one, "Cafe" also settles a Write answer there without a call. The judge's text, shape and settings are unchanged.

## W-6: Kapitel 4, 5 and 6

- 2026-12-05 — Where the course gives a noun two articles (*Cola, Joghurt, Keks, Sandwich*), the noun carries both (`die/das`, `der/das`); a sentence uses one of them.
- 2026-12-05 — Left out as before: grammar terms, function words and classroom material; here also *Mindmap, Assoziation, thematisch, Wortgruppe, Pantomime, Ratebild*, the particle *denn*, *Co* and *Extra-*. *gerne* and *länger* count as forms of *gern* and *lang*. The reason for every row is in `docs/content/K04-left-out.md` to `K06-left-out.md`.
- 2026-12-05 — The row *zu Mittag essen* is taught as the phrase *zu Mittag*; *da sein* is a phrase, met with a modal verb; *los sein* is a phrase whose gap is *los*. *Uhr* is a noun (clock; o’clock). *Achtung* is a noun without an article.
- 2026-12-05 — Only derived pairs are partners (*Chef/Chefin, Techniker/Technikerin, Kunde/Kundin*), not *Mutter/Vater* and the like.
- 2026-12-05 — *halbe Stunde* has the plural *halben Stunden*, because the card shows it after *die*.
- 2026-12-05 — Against the review, the perfect of *möchten* stays *hat gemocht* and *Beisl* stays its own plural: the course word list has both. The reviewer may overturn either.
- 2026-12-05 — Formal *Sie* has the lemma *Sie*, and a city is glossed by its English name, as in Kapitel 1 to 3.

## W-7: records and the reviewer's calls on W-6 (2026-12-05)

- 2026-12-05 — Pull request #4 (W-6) was merged by the reviewer on the owner's go (merge `8ef4fd5`). The reviewer read all 846 new sentences of Kapitel 4 to 6 and the 3 others: no German error found. Three changes: *I do not eat meat.*, *I sleep well at night.*, and *Die Einkäufe sind im Auto.* (“The shopping is in the car.”).
- 2026-12-05 — ***möchten* has no perfect of its own** (*hat gemocht* belongs to *mögen*). The data says so: `auxiliary` and `participle` are `null`, and `pastInstead` names the form said instead (*wollte*, from *wollen*), so the screen has no special case for one word. Only *möchten* uses it.
- 2026-12-05 — The plural of *Beisl* stays *Beisl*, and the nouns with two articles keep both (reviewer).
- 2026-12-05 — The Write card has the whole sentence typed, so there an article is typed. A sentence therefore may list `also`: the same sentence with the other article. Write counts it as correct and shows that spelling. It is for an article only, never for another word. `content:check` requires it (or `[]`, where both read alike) on a word's first sentence when it gives such a noun an article. In *Im Kurs bin ich immer die Erste* the English hides the sex, so *der Erste* is listed too. Fill asks for the noun alone, and typing copies the sentence shown: neither changed.

## W-7: the main-clause check

- 2026-12-05 — Openers now also *Hi, Hey, Guten Morgen, Guten Tag, Guten Abend* (a two-word greeting counts as one of the two allowed). After the comma, *wie viel, wie viele* and *welche…* may carry one noun before the verb.
- 2026-12-05 — The verb after the W-word may be any present form of a bank verb or an irregular one, or the form the rule makes of a lemma ending in -n when that form differs from the lemma (*liegt*). A form equal to the lemma counts only if the lemma is met conjugated somewhere, so that *gestern* or *morgen* never pass as verbs.
- 2026-12-05 — Left strict: other greetings, *wie* with another word (*wie alt*), and a second comma. Fresh sentences go through the same check and are loosened with it; their instructions and hash are unchanged.

## W-7: a lighter first page

- 2026-12-05 — Each chapter is its own file, found by the build, fetched when a session starts or a typing time is chosen, and then kept. The session code did not need changing: it still gets the whole bank. The judge's guard on the server still imports every chapter.
- 2026-12-05 — While the chapters are being fetched the Start button is disabled; the typing field takes the focus at once (so a phone shows its keyboard) and ignores input until the sentence is there. If the fetch fails, the screen says so (new DRAFT text, `loadFailed`) and the next try asks again.
- 2026-12-05 — A test holds every built file under 500 kB and keeps sentence data out of the page's first files.
- 2026-12-05 — The browser test for é was added: *Cafe* gets “Correct. Written: Café.”

## W-7: Kapitel 7, 8 and 9

- 2026-12-05 — Phrases: *einkaufen gehen, sauber machen, erlaubt sein, die meisten, doch, bis dann, nach Hause, schon wieder, gute Besserung, ein paar, nicht mehr, hurra*; *gar* is `adjective-adverb`. *Südamerika* is a noun without article.
- 2026-12-05 — Not words of their own: *die Bank* (money), because the lemma is the bench of Kapitel 6 (it appears glossed); *ziehen* “to move house”, covered by *umziehen*; *qm* (an abbreviation); *Gefallen, Missfallen* (headings of the course); the terms for places in a word (pronunciation). The reason for every row is in `docs/content/K07-left-out.md` to `K09-left-out.md`.
- 2026-12-05 — Derived pairs of these chapters are partners (such as *Nachbar/Nachbarin, Zahnarzt/Zahnärztin, Vermieter/Vermieterin*).
- 2026-12-05 — Two deviations from the course word list: the plural of *der Stock* (floor) is *Stock*, since *Stöcke* are sticks in ordinary German; and *Wohnsituation* is written without a hyphen, as people write it, so a learner who types it is right. The reviewer may overturn either.
- 2026-12-05 — Kept as the course word list has them, against or beside the review: *das Loft*; no plural for *WLAN, Netz, Gewicht*. *freuen* is shown without *sich* in its forms, as the data has no field for it.

## W-8: records (2026-12-05)

- 2026-12-05 — Pull request #5 (W-7) was merged by the reviewer on the owner's go (merge `0994085`).
- 2026-12-05 — **The owner's standing go** (reviewer's decisions in chat; the owner leaves these calls to the reviewer): the reviewer merges each Wortfluss round after reading every new sentence, once all checks are green. Claude Code still does not merge.
- 2026-12-05 — The reviewer read all 802 new sentences of Kapitel 7 to 9 and the 3 changed ones: no German error found. Three English changes: *The request is written on the slip of paper. / That is a polite request.*; *Breaks are part of sport. / Mistakes are part of learning.*; *I do not take sleeping pills.*
- 2026-12-05 — The reviewer accepted: the plural *Stock* of *der Stock* (floor); *Wohnsituation* without a hyphen; *das Loft*; no plural for *WLAN, Netz, Gewicht*; English that allows a second right answer stays, since the judge decides.

## W-8: verbs with "sich"

- 2026-12-05 — A verb whose course row has *sich* is marked in the data (`reflexive: true`). The summary card names it with *sich*, `conjugate` puts the pronoun in every present form (*freue mich*; before a separable prefix, *lege mich hin*), and the perfect is *hat sich gefreut*. This replaces the W-7 note that *freuen* is shown without *sich*.
- 2026-12-05 — Marked, after checking every verb of Kapitel 1 to 12 against its row: *verabreden* (K2), *hinlegen* (K8), *freuen* (K9), *melden* (K10), *orientieren* (K11). A verb listed without *sich* stays as it is, even where a sentence uses it so (*merken, treffen, entschuldigen, interessieren, anziehen, abwechseln, bewegen, ausdrücken*).
- 2026-12-05 — The pronoun is the accusative one; no verb marked needs the dative. The English of the three older verbs became *to arrange to meet*, *to lie down* and *to be glad; sich freuen auf: to look forward to*.

## W-8: Kapitel 10, 11 and 12

- 2026-12-05 — Left out as before; the reason for every row is in `docs/content/K10-left-out.md` to `K12-left-out.md`. *das Deutsche* (the person) is not a second word, because the lemma is the language in Kapitel 8; *Nachrichten* and *Papiere* are plurals of earlier words.
- 2026-12-05 — Phrases: *vorbei sein, wie bitte, nur noch, viel zu, auf sein, zu sein, auf jeden Fall, nicht nur, spazieren gehen, shoppen gehen, da vorne, zum Schluss, zum Glück*.
- 2026-12-05 — Where the course list offers two plurals, one is shown: *Parfüms* (also *Parfüme*), *Saisons* (also *Saisonen*). *Karusselle* and *Kosmetika* are as the data has them. *segeln* takes *ist*.
- 2026-12-05 — Only derived pairs are partners (such as *Künstler/Künstlerin, Schaffner/Schaffnerin*), not *Ehemann/Ehefrau*.
- 2026-12-05 — Präteritum: the course list of Kapitel 10 to 12 has no past-tense forms as entries, so nothing was added to the summary card. The grammar pages of the book cannot be seen from the list; the reviewer may ask for it.
- 2026-12-05 — The word *k.o.* is only used at the end of a sentence, where its last point closes the sentence too.
- 2026-12-05 — Three deviations from the course word list, after the review: *die Kosmetik* has no plural (*Kosmetika* belongs to *das Kosmetikum*); *Skiurlaub* and *Snowboardurlaub* are written as one word, as people write them (as for *Wohnsituation*). The reviewer may overturn any of them.
- 2026-12-05 — Kept as the course word list has them, against the review: no plural for *Art, Kultur, Weise*; *k.o.* without a space (a learner who types *k. o.* is not counted right).
- 2026-12-05 — The token audit after the review passes now also looks for a lemma written as an inflected form; it found one (*komme*), which went back to the reviewer.

## W-9: records (2026-12-05)

- 2026-12-05 — Pull request #6 (W-8) was merged by the reviewer after all 6 checks passed (merge `c3432c4`).
- 2026-12-05 — The reviewer read all 752 new sentences of Kapitel 10 to 12 and the 5 changed ones: no German error found. Two English changes: *I do not understand the statistics.* and *Can you find your way back on your own?*
- 2026-12-05 — Live check by the reviewer (about 09:00 Berlin time, the owner’s Chrome, <https://wortfluss-roan.vercel.app>, no Groq call): `POST /api/judge` with a bank sentence of Kapitel 12 (*Ab ins Bett!*) and of Kapitel 10 (*Mein Studium dauert vier Jahre.*), each with the exact answer: 200, verdict correct (settled by code); a sentence not in the bank (*Ich bin Pilot.*): 400. The live guard knows the new chapters.

## W-9: the reviewer’s calls on W-8 (2026-12-05)

- 2026-12-05 — Accepted: *die Kosmetik* without a plural; *Skiurlaub* and *Snowboardurlaub* as one word; *Parfüms* and *Saisons*; *Weise* without a plural.
- 2026-12-05 — *die Art* and *die Kultur* get their plurals, *Arten* and *Kulturen*, against the course word list.
- 2026-12-05 — The card keeps the course’s spelling *k.o.*; *k. o.*, with the dictionary’s space, counts too in Fill and Write, and the card then shows *Written: k.o.* It is a rule of the answer check, not of one word: after the point of a single letter, a space before another single letter may be typed. One direction only. The judge’s text, shape and settings are unchanged; its code check already read both alike.
- 2026-12-05 — A gap whose word is an abbreviation now shows the answer with its last point (*k.o.*, not *k.o*). It is known by the token’s lemma ending in that point.
- 2026-12-05 — The typing page was not named and is unchanged: there the sentence shown is copied, *k.o.* without a space.
- 2026-12-05 — The summary cards of *sein* and *haben* show the simple past, under the new heading *Simple past* (DRAFT in `docs/WORDING.md`). The data gives one form (`simplePast`: *war*, *hatte*) and code builds the table (`pastTable`), as for the present: verb tables are never typed out by hand. `content:check` allows the field on a verb with no prefix and no *sich*; `pastTable` refuses a form that would need another ending (such as *stand*). Only these two verbs carry it.

## W-10: two small finishes

- 2026-12-05 — Pull request #7 (W-9) was merged by the reviewer after all 6 checks passed (merge `acbb855`). The reviewer approved the heading *Simple past* (the owner leaves Wortfluss wording to the reviewer). The *Written:* line now shows what is meant exactly as it is written, with its own last mark (*?*, *!*, the point of *k.o.*) and nothing added; so in Fill, where it shows the word of the gap, no full stop follows it either (*Written: Café*). The typing page has no such line.


## W-11: a new look

- 2026-12-05 — The reviewer’s design replaces the chalkboard, at the owner’s wish (playful and bright, clean and premium, bold and editorial): one memorable thing, the German sentence set big with the learned word under a yellow highlighter, and a wavy river that fills as a session goes on; cool white or deep navy, following the system setting (until now the site was dark only); tactile buttons; the article in its colour. The fonts, Bricolage Grotesque and Atkinson Hyperlegible (OFL, Latin subset from the Fontsource packages 5.3.0), are served by the site itself, never by Google, so no visitor’s address goes to a font host; they replace Libre Baskerville and Source Sans 3.
- 2026-12-05 — Chosen where the design fell short of contrast or did not say: in light, the *das* chip is `#157A52` (white on moss read 3.45:1); in dark, text on river and on the article chips is navy (white read 2.0 to 2.6:1); text and lines in moss and ember use darker shades (`--moss-ink`, `--ember-ink`); fields and gaps have a border of their own (`--edge`), as `--line` reads 1.3:1, while cards and secondary buttons keep `--line`; the yellow focus ring has a dark line outside it in light (yolk on white reads 1.4:1). The tapped word’s meaning stays in the page under the sentence, drawn as a small card that points at the word, so it covers nothing; the chip shows for any noun the loaded chapters teach. The home sentence is drawn from its own random stream, so it changes no session; the home page fetches Kapitel 1 for it (118 kB, 23 kB compressed). A Fill card shows the sentence above its English, as the other cards do. The browser tab’s title has a dash where it had a middle dot, and the icon is redrawn.

## W-12: polish of the new look

- 2026-12-05 — Pull request #9 (W-11) was merged by the reviewer after all checks passed (merge `4e2dce0`). The reviewer walked the preview and accepted the calls of W-11 (the tapped word’s card in the page, the darker colours in light, the outer line of the focus ring, `--edge`). Their three fixes: the gap’s `--slot` is a tint of the river, pale in light and navy in dark (the dark one read as grey); the dark panels are a clear amber and a clear green; after Check the card keeps the whole sentence over its English, its word under the highlighter, moss and staying so after a right answer (in W-11 it turned moss for a moment), and the panel no longer repeats the sentence. Chosen where the round did not say: on a Write card the field and the line about Groq go once the answer is in, except that an answer the judge accepts as another way stays in its field, as it is shown nowhere else; the judge’s explanation, *Suggested by AI*, *The answer* and the note that the AI check is not available stay in the panel, as they are what says why.

## W-13: pictures and a case study for the portfolio

- 2026-12-05 — Pull request #10 (W-12) was merged by the reviewer after all checks passed (merge `5dd9c44`). Live check by the reviewer (about 10:30 Berlin time, the owner’s Chrome, dark, <https://wortfluss-roan.vercel.app>): 5 words, two Meet cards, a Fill card *Marco singt gern auf …*: the gap is the river tint; after *Italienisch* and Check the card kept the whole sentence with the word under a moss highlighter, and the panel showed only “Correct.” and “Next”. Passed.
- 2026-12-05 — The README has three pictures of the new look (`docs/img/`, light, 1280 wide), made by `npm run readme:shots` from a fresh build with a fixed seed (2001, chosen for nouns with *der*, *die* and *das* and no verb, so the summary stays on one screen). `docs/CASE-STUDY.md` is a draft: its words wait for the owner’s own look, and the two sentences of *Why* are left for the owner. Chosen while writing it: it says that the reviews are by code and by AI and that no reading by a native speaker is recorded; it adds the judge that first accepted any sentence (W-3) to what went wrong; and it names what the home page loads beside its script.

## W-14: the owner’s why, and the case study approved

- 2026-12-05 — The owner gave the two sentences of *Why* in the case study and approved them, then approved the whole case study as written in W-13, with its two additions (that no reading by a native speaker is recorded, and that the judge first accepted any text) (owner, in chat). The *DRAFT* note at its top and “(draft)” beside its link in the README are gone.

## W-15: typing without punctuation, lines that come by themselves, single words at the end

- 2026-12-05 — Pull request #11 (W-13 and W-14) was merged by the reviewer after all 6 checks passed (merge `bf9a0885a212cdc954ea535ba89a12c535723d78`). The repository page shows the three pictures and the link to the case study.
- 2026-12-05 — A typed sentence is finished when every letter, digit, space and in-word hyphen has been typed, right or wrong; punctuation is not asked for. This replaces “final punctuation included” above, which stays as the record of the earlier rule.
- 2026-12-05 — The owner’s three ideas, with the reviewer’s decisions: punctuation is shown but not typed on the typing page (Fill and Write unchanged); the next sentence comes by itself; and in the last 15% of the time, after the sentence on screen, single words follow, none twice in a run, with *Last seconds: single words.* and a second list, *Words you typed*, at the end (new words DRAFT, as is the longer typing line on the home page and in PRD §1 and §3 item 4).
- 2026-12-05 — Chosen where the round did not say, on marks: a mark typed all the same counts only as the mark that stands there (a keyboard’s straight quotes count for the printed ones, three points for *…*); another mark in its place is a wrong letter. Of the two spaces around a dash between words, one is asked for. Marks are drawn in `--edge`, quieter than the letters still to come; the sentence is large type, for which its contrast is enough.
- 2026-12-05 — Chosen, on the next line: every space, mark or dash typed before its first letter is ignored, not only the very first key, so that the habit “point, space” leaves the line clean. This does not apply to the first line of a run. Enter does nothing now; the phone key is the plain one (`enterkeyhint="enter"`). The preview of the next sentence goes as soon as words are due, and there is none for words.
- 2026-12-05 — Chosen, on words: a verb listed with *sich* is typed with it, and the stroke of *der/das* is typed, as it is no punctuation mark. The end tiles show what the summary shows of a word (chip, English, plural or separable parts) without the verb tables. With no word finished, the heading *Words you typed* is left out. “PRD §4” in the round is read as item 4 of §3, the typing item; §4 itself says nothing of typing.
- 2026-12-05 — The README’s home picture was taken again (`npm run readme:shots`), as it showed the old typing line; the other two came out unchanged. The case study keeps its numbers of the day it was approved.

## W-16: hear it, keep it, come back

- 2026-12-06 — Pull request #12 (W-15) was merged by the reviewer (merge `f095fe53870cf3a8cc3a08a0ae3bd7d29629caaa`). The reviewer approved the typing line, *Last seconds: single words.* and *Words you typed* (APPROVED in `docs/WORDING.md`).
- 2026-12-06 — **The voice.** The page uses the browser’s own speech and only a German voice that is on the device (`localService`), de-DE first, rate 0.9; a voice of the network (Chrome’s “Google Deutsch”) is not used, so nothing is sent anywhere and Never-break 5 holds. With no such voice there is no Listen button and no switch; voices that arrive late or go are followed (`voiceschanged`). The privacy line about it is always there (it cannot know the device). The code is `src/speech/speaker.ts`, tested with a stand-in.
- 2026-12-06 — **Where the button is.** On a Meet card at once (the whole sentence is shown there); on a Fill or Write card only after the answer; on a tapped word (it says the article and the word: *die Wolke*); on each summary tile, named *Listen to the word: der Tisch* so that each tile has a name of its own. *Read new sentences aloud* speaks a Meet card’s sentence when it appears, never a test.
- 2026-12-06 — **What is kept** (`localStorage`, one key `wortfluss.progress`, version 1): each word met with its box and due day; the day’s count; the streak; the aloud switch. Nothing typed. A text that is broken or of another version is ignored and written over at the next save; one bad entry is dropped, not the rest. Where the browser keeps nothing it works in memory for the visit, the default “From” is Mixed (as today), and *Progress can’t be saved in this browser.* is shown once, on the first of the home and summary screens.
- 2026-12-06 — **When a word moves.** A new word is kept when the learner says *Got it*: box 1, due tomorrow. A word met before (a review, or one a Mixed draw brings again) moves once per session, when its three tests are done: up one box if no answer to it was wrong, back to box 1 if one was (not once per card, or a word would reach box 4 in one session). An *Almost* was a wrong answer for this, so the box went back to 1 (changed in W-17: it now keeps the box). Days are the browser’s own calendar days; due dates are counted on the calendar, so a clock change does not shift them.
- 2026-12-06 — **The goal and the streak.** A word counts for the day when it is met (new) or finished again (reviewed); *Today: n of 10* shows the real count, also above 10. Any counted word makes the day count for the streak; it is shown from the first day (*1 day in a row*), and not at all once a day has been missed, with no word of blame. The home page shows both only once any word was met. The end screen counts what is due by tomorrow.
- 2026-12-06 — **A review** takes the 20 words longest due, at most; the button says that number. It is the usual session without Meet cards: Fill with sentence 1, Fill with sentence 2, Write. It fetches only the chapters of those words. The button is a plain one above *Start learning*, which stays the primary one.
- 2026-12-06 — **The chapter path.** *From* is a list (*Kapitel 1* to *12*, *Mixed, all chapters*). The default is the first chapter with a word not yet met; Mixed once all are, or where nothing can be kept. A chapter’s new words are its first unmet ones in its order, a word and its partner not both in one session (the partner comes next time); fewer than asked if fewer are left; a chapter with none left gives random words of itself. A chapter fetches its own file only. To know which chapter has words left without fetching them, `content/a1-index.json` lists each chapter’s words (18 kB), and `content/a1-forms.json` (50 kB) lists every word of the bank in lower case for *almost*; both are made by `npm run content:index`, and a unit test fails when they are out of date. The first is fetched on the choice page and for a review, the second only when a slip is seen.
- 2026-12-06 — **Almost.** After the lenient rules have said no: one letter wrong, missing, added or two swapped, in a word of at least 4 letters, in a letter (not a space or a mark), and the slip is not another word of the bank (*Butler* for *Butter* stays *Not quite*). On a Fill card the gap’s word is shown with the different letter marked, and what was written with its own; with two gaps, each one is right or a slip. On a Write card the word of the course’s sentence (or of an `also` one) that has the slip is shown. A Write slip does not go to the judge: it is a slip against the course’s own sentence, and this saves a call. Where the bank’s words cannot be fetched it stays *Not quite*. It counts as wrong in every way. (Changed in W-17: it no longer moves the word's box; see W-17.)
- 2026-12-06 — **Typing with my words:** from 20 words met on, *My words* (default) or *All words*; the sentences and the single words at the end are those of the words met.
- 2026-12-06 — `privacyBrowser` was reworded (*For the AI checks, your own browser keeps one number: how many you used today.*), as the browser now keeps more; DRAFT. The primer’s line “stores nothing the learner types (the browser keeps one count of the day’s checks)” is now “nothing the learner types; progress only, kept in this browser”. PRD’s FAQ line “Wortfluss saves nothing” and the “Later” item *remembering seen words* are changed to match.

## W-17: W-16's answers: approvals, and *Almost* keeps the box

- 2026-12-06 — Pull request #13 (W-16) was merged by the reviewer (merge `bc12fcede643635acbde965e56a069a869af6965`). The reviewer approved every new and changed sentence of the W-16 report's table, exactly as written (APPROVED in `docs/WORDING.md`).
- 2026-12-06 — **Almost and the box (changed).** An *Almost!* answer keeps the word in its box: it does not move up and does not go back to box 1. The word still comes back once more in the session. A wrong answer still sends the word to box 1, a session with neither moves it up one box, and a word with an almost and a wrong answer in the same session goes to box 1 (the wrong answer decides, in either order). This replaces “An *Almost* is a wrong answer for this” in W-16: a one-letter slip is a spelling slip, and box 1 would punish it like not knowing the word. The word still counts for the day. In code, `Session.answer(passed, slip)` and `onDone(id, 'clean' | 'almost' | 'wrong')`, and `Progress.review(id, outcome)`.
- 2026-12-06 — One box move per word per session, at the end of its three tests: yes, as built.
- 2026-12-06 — A review takes at most the 20 words longest due: yes.
- 2026-12-06 — The streak shows from the first day and not after a missed day; *Today* shows the real count, so *12 of 10* is fine: yes, as built.
- 2026-12-06 — A Write slip is not sent to the judge: yes.
- 2026-12-06 — Network voices (not `localService`) stay excluded; the privacy promise comes first: yes.
- 2026-12-06 — The switch is a checkbox with the role *switch*: yes.
- 2026-12-06 — A chapter with nothing new left gives random words of itself: yes, as built.
- 2026-12-06 — Not checked on a real phone or in Safari: no change; one line in HANDOFF's known limits.
- 2026-12-06 — The typographic apostrophe in *Progress can’t be saved in this browser.*: yes, keep it.
- 2026-12-06 — **New words in a useful order.** Within a chapter, the new words come the most used first. The count is made from our own content, by `npm run content:index`: for each word, the tokens in all 3,384 sentences (both sentences of every word, every chapter) whose lemma or text is the word's lemma or one of its own forms (plural, infinitive, participle, er-form), a token once for a word. Words used as often keep the chapter's order. `content/a1-index.json` lists each chapter's ids in this order, and a session reads its chapter's order from it (where the index cannot be had, the chapter's own order). Mixed is unchanged. A unit test fails when the file is old. Chosen where the round did not say: the count looks at the token's lemma as well as its text, so that *geht* counts for *gehen*; two words with the same lemma (*Deutsch*, the language and the adjective) get the same count and then keep the chapter's order. The effect on the first words of Kapitel 1 is in `docs/rounds/W-17-report.md`: *sein*, *sehr*, *bitte*, *gut*, *nicht* come first; *guten Tag* is used twice in the whole bank (in its own two sentences) and so comes 108th of 153, *heißen* 39th, *wie* 11th.

