# Handoff

## State (2026-12-05, round W-8, branch `w-8-k10-k12`, not merged)

- **`main`**, from which Vercel builds the live site (<https://wortfluss-roan.vercel.app>), holds v2, Kapitel 1 to 9 and the live judge. Pull request #5 (W-7) was merged by the reviewer on the owner's go on 2026-12-05 (merge `0994085`).
- **The reviewer's read of W-7:** all 802 new sentences of Kapitel 7 to 9 and the 3 changed ones: no German error found. Three English changes (five sentences), applied on this branch.
- **The owner's standing go:** the reviewer merges each Wortfluss round after reading every new sentence, once all checks are green. Claude Code does not merge.
- **This branch:** Kapitel 10 (96 words), Kapitel 11 (144), Kapitel 12 (136). **The A1 bank is complete:** 12 chapters, 1692 words, 3384 sentences. `server/ai/bank.ts` imports all twelve.
- **Verbs with *sich*** are marked in the data (`reflexive: true`) and carry the pronoun in their forms and perfect: *sich verabreden, sich hinlegen, sich freuen, sich melden, sich orientieren*.
- **Loading:** the first page's script is 26.9 kB (10.7 kB compressed) and carries no sentence data. Starting a session or the typing fetches the twelve chapter files together (about 1,316 kB, 252 kB compressed); the largest is 156 kB (Kapitel 2).
- **Reviews:** `docs/content/K10-review.md`, `K11-review.md`, `K12-review.md`. One wrong German sentence was found in the first passes (*Am Schluss singen der Chor*, Kapitel 12) and fixed. Every chapter had passes until one changed nothing.
- **Judge text** unchanged: version 1, hash `a3f3cbffb8bd`. **Fresh sentences:** version 2, hash `664f74fdd951`; nothing of them is on the site.

## Next

1. The reviewer reads `docs/content/K10-K12-for-review.md` (every new sentence), and merges if all checks are green (the standing go).
2. A check after the merge: on a Write card with a Kapitel 10, 11 or 12 sentence, type another right answer; "not available" would mean the function does not know the new chapters.
3. The retry of fresh sentences, by the owner in his own terminal: the command that `npm run eval:ai -- --fresh-only` prints (60 calls, about 11 minutes by the script's estimate), on a day with little other use of the Groq account. Then the reviewer reads every usable sentence. A fail: record in PRD.md and DECISIONS that fresh sentences are dropped. Its sample is drawn from Kapitel 1 as before.

## Open points

- **For the reviewer to decide:**
  - *die Kosmetik* has no plural, and *Skiurlaub, Snowboardurlaub* are one word, unlike the course word list.
  - No plural for *Art, Kultur, Weise*, and *k.o.* without a space, as the course word list has them. A typed *k. o.* is not counted right.
  - Past tense: the course list of Kapitel 10 to 12 has no past-tense forms as entries, so the summary card shows none. If the book teaches *war* and *hatte* in its grammar pages, that is a small round of its own.
  - The English cannot lead only to the course's sentence for *Doktorin* (also *Ärztin*), *das Deutsche* (also *die deutsche Sprache*) and *Wir haben noch Kontakt*. Such answers go to the judge.
- The main-clause check still refuses a main question after another greeting (*Gute Nacht, Also*), after *wie* plus another word (*wie alt, wie lange*), and with a second comma (*Hallo, wie geht es dir, Anna?*). A verb that is neither a bank verb nor irregular is known only in the forms the rule makes. The check cannot see a subordinate clause without one of its words (*Ich glaube, das ist richtig*).
- The course's list gives close words that the English can only partly keep apart: *Lokal, Restaurant, Kneipe, Beisl, Beiz*; *Morgen, Vormittag*; *gern, mögen*; *Apfelschorle, Apfelsaftschorle*; *billig, günstig*; *leise, ruhig*; *öffnen, aufmachen*; *schließen, zumachen*; *zu, zu sein, zuhaben, geschlossen*.
- A longer bank means more judgements are possible, but the limits are unchanged: 30 a day and 6 a minute per visitor, 200 a day per running instance, and Groq's own.
- **How many judgements a day there really are.** About 200,000 tokens a day for `openai/gpt-oss-120b`. At about 800 tokens a judgement, roughly 250 a day; if Groq counts the 1,000 tokens a judgement may answer with, roughly 130 (figures in `docs/ai-eval/day0-results.md`). The owner's limits page shows the real use. Lowering the judge's `maxTokens` would change its pinned hash and needs a decision.
- Limits count per Groq organisation, not per key. Limits in the function are per running instance and start again when an instance does.
- Anyone can still send other answers to bank sentences and spend the day's allowance, inside the limits; the site then falls back.
- A new chapter file needs its import in `server/ai/bank.ts`; a unit test fails without it. The site finds it by itself.
- A session draws from the whole bank, so it fetches every chapter. Fetching only some would need the learner to choose chapters, or an index of words.
- PRD §3 item 8 also names "a learner's own sentence"; only the Write card asks the judge.
- If fresh sentences pass: their live step is still to be designed (the judge refuses a sentence that is not in the bank; also the shared limits, and spelling on the server, as `dictionary-de` is GPL and a dev tool only). Their glosses are checked by code for presence only.

## Older open points

- Fill 2 uses a sentence the learner has not seen, so a verb may be asked in a form not yet met (a miss shows the form and brings it back).
- *Kranke* declines like an adjective; the model has no field for such a note.
- A session of 5 words has only 3 in progress at most, so the longest gap (6) is rarely reached near the end.
- Some words are close in English (*Ticket, Fahrkarte, Konzertkarte*; *Ort, Platz*; *Leute, Menschen*). In Fill the learner must find the course's word.
- The script used to write the chapters is temporary and not committed; edit the JSON files directly.
- The spelling check cannot judge grammar, and each entry in `content/spelling-allow.json` is trusted: add with care.
