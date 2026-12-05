# Handoff

## State (2026-12-05, round W-5, branch `w-5-k02-k03`, not merged)

- **`main` and the live site** (<https://wortfluss-roan.vercel.app>) hold v2, Kapitel 1 and the live judge. Pull request #2 (W-2 to W-4) was merged by the reviewer on the owner's go at about 05:29 Berlin time (merge `6583968`).
- **The judge is live and checked.** The owner set a Groq key made only for Wortfluss in Vercel (Production and Preview). The reviewer's three requests at about 05:31 passed: a right other answer, a wrong one with an explanation, and a pair outside the bank refused (`docs/ai-eval/day0-results.md`, "Live").
- **This branch:** Kapitel 2 (203 words) and Kapitel 3 (135 words); with Kapitel 1 the bank holds 491 words and 982 sentences. `server/ai/bank.ts` imports all three, so their pairs can be judged once this is deployed.
- **New bank rules** (CLAUDE.md, "Content rules"): two are code checks. They changed 8 sentences of Kapitel 1.
- **Reviews:** `docs/content/K02-review.md`, `K03-review.md`, and the W-5 part of `K01-review.md`.
- **Judge text** unchanged: version 1, hash `a3f3cbffb8bd`. **Fresh sentences:** version 2, hash `664f74fdd951`; nothing of them is on the site.

## Next

1. The reviewer reads `docs/content/K02-K03-for-review.md` (every new sentence, and the 8 rewritten ones).
2. Then merge, on the owner's go. Vercel builds the live site from `main`. A check after that: on a Write card with a Kapitel 2 or 3 sentence, type another right answer; "not available" would mean the function does not know the new chapters.
3. The retry of fresh sentences, by the owner in his own terminal: the command that `npm run eval:ai -- --fresh-only` prints (60 calls, about 11 minutes by the script's estimate), on a day with little other use of the Groq account. Then the reviewer reads every usable sentence. A fail: record in PRD.md and DECISIONS that fresh sentences are dropped. Its sample is drawn from Kapitel 1 as before.

## Open points

- **For the reviewer to decide: *Café*** (Kapitel 2) is not taught, because é is not among the on-screen keys and the answer check does not take e for é. Either an é key, or e accepted for é with the exact spelling shown (a change to a "never break" rule).
- A Write card of a longer bank means more judgements are possible, but the limits are unchanged: 30 a day and 6 a minute per visitor, 200 a day per running instance, and Groq's own.
- **How many judgements a day there really are.** About 200,000 tokens a day for `openai/gpt-oss-120b`. At about 800 tokens a judgement, roughly 250 a day; if Groq counts the 1,000 tokens a judgement may answer with, roughly 130 (figures in `docs/ai-eval/day0-results.md`). The owner's limits page shows the real use. Lowering the judge's `maxTokens` would change its pinned hash and needs a decision.
- Limits count per Groq organisation, not per key. Limits in the function are per running instance and start again when an instance does.
- Anyone can still send other answers to bank sentences and spend the day's allowance, inside the limits; the site then falls back.
- A new chapter file needs its import in `server/ai/bank.ts`; a unit test fails without it.
- The main-clause check refuses any comma before wie, wo or was, also in a main question ("Hallo, wie geht es dir?").
- PRD §3 item 8 also names "a learner's own sentence"; only the Write card asks the judge.
- If fresh sentences pass: their live step is still to be designed (the judge refuses a sentence that is not in the bank; also the shared limits, and spelling on the server, as `dictionary-de` is GPL and a dev tool only). Their glosses are checked by code for presence only.

## Older open points

- Fill 2 uses a sentence the learner has not seen, so a verb may be asked in a form not yet met (a miss shows the form and brings it back).
- *Kranke* declines like an adjective; the model has no field for such a note.
- A session of 5 words has only 3 in progress at most, so the longest gap (6) is rarely reached near the end.
- Some words are close in English (*Ticket, Fahrkarte, Konzertkarte*; *Ort, Platz*; *Leute, Menschen*). In Fill the learner must find the course's word.
- The script used to write the chapters is temporary and not committed; edit the JSON files directly.
- The spelling check cannot judge grammar, and each entry in `content/spelling-allow.json` is trusted: add with care.
- Chapters 4–12.
