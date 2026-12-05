# Handoff

## State (2026-12-05, round W-6, branch `w-6-k04-k06`, not merged)

- **`main` and the live site** (<https://wortfluss-roan.vercel.app>) hold v2, Kapitel 1 to 3 and the live judge. Pull request #3 (W-5) was merged by the reviewer on the owner's go (merge `b3d6455`).
- **The reviewer's read of W-5:** all 676 new Kapitel 2 and 3 sentences and the 8 rewritten Kapitel 1 sentences, no German error found; one note of style, left as it is (`docs/content/K02-review.md`).
- **This branch:** Kapitel 4 (174 words), Kapitel 5 (127), Kapitel 6 (122), and *Café* in Kapitel 2. The bank holds 915 words and 1830 sentences. `server/ai/bank.ts` imports all six chapters.
- **Checking rules:** e is accepted for é, with the exact spelling shown. The main-clause check lets a direct question follow a short opener (CLAUDE.md, "Content rules").
- **Reviews:** `docs/content/K04-review.md`, `K05-review.md`, `K06-review.md`. The first pass found two cases of wrong German in Kapitel 4 (fixed) and none in 5 and 6; the second pass found no wrong German.
- **Judge text** unchanged: version 1, hash `a3f3cbffb8bd`. **Fresh sentences:** version 2, hash `664f74fdd951`; nothing of them is on the site.

## Next

1. The reviewer reads `docs/content/K04-K06-for-review.md` (every new sentence).
2. Then merge, on the owner's go. Vercel builds the live site from `main`. A check after that: on a Write card with a Kapitel 4, 5 or 6 sentence, type another right answer; "not available" would mean the function does not know the new chapters.
3. The retry of fresh sentences, by the owner in his own terminal: the command that `npm run eval:ai -- --fresh-only` prints (60 calls, about 11 minutes by the script's estimate), on a day with little other use of the Groq account. Then the reviewer reads every usable sentence. A fail: record in PRD.md and DECISIONS that fresh sentences are dropped. Its sample is drawn from Kapitel 1 as before.

## Open points

- **For the reviewer to decide:** *möchten* shows "Perfect: hat gemocht", as the course word list has it; the review calls that the perfect of *mögen*. The plural of *Beisl* stays *Beisl* (the list also gives the -n form).
- The main-clause check still refuses a main question after *Hi, Hey* or *Guten Morgen*, before *wie viel* or *welche* plus a noun, with a verb that is neither in the bank nor irregular, and with a second comma. It cannot see a subordinate clause without one of its words (*Ich glaube, das ist richtig*).
- The course's list gives some close words that the English can only partly keep apart: *Lokal, Restaurant, Kneipe, Beisl, Beiz*; *Morgen, Vormittag*; *gern, mögen*.
- A Write card of a longer bank means more judgements are possible, but the limits are unchanged: 30 a day and 6 a minute per visitor, 200 a day per running instance, and Groq's own.
- **How many judgements a day there really are.** About 200,000 tokens a day for `openai/gpt-oss-120b`. At about 800 tokens a judgement, roughly 250 a day; if Groq counts the 1,000 tokens a judgement may answer with, roughly 130 (figures in `docs/ai-eval/day0-results.md`). The owner's limits page shows the real use. Lowering the judge's `maxTokens` would change its pinned hash and needs a decision.
- Limits count per Groq organisation, not per key. Limits in the function are per running instance and start again when an instance does.
- Anyone can still send other answers to bank sentences and spend the day's allowance, inside the limits; the site then falls back.
- A new chapter file needs its import in `server/ai/bank.ts`; a unit test fails without it.
- The whole bank is in the site's one JavaScript file: 728 kB, 141 kB compressed. The build shows Vite's warning above 500 kB. Before many more chapters, think about loading each chapter when it is needed.
- PRD §3 item 8 also names "a learner's own sentence"; only the Write card asks the judge.
- If fresh sentences pass: their live step is still to be designed (the judge refuses a sentence that is not in the bank; also the shared limits, and spelling on the server, as `dictionary-de` is GPL and a dev tool only). Their glosses are checked by code for presence only.

## Older open points

- Fill 2 uses a sentence the learner has not seen, so a verb may be asked in a form not yet met (a miss shows the form and brings it back).
- *Kranke* declines like an adjective; the model has no field for such a note.
- A session of 5 words has only 3 in progress at most, so the longest gap (6) is rarely reached near the end.
- Some words are close in English (*Ticket, Fahrkarte, Konzertkarte*; *Ort, Platz*; *Leute, Menschen*). In Fill the learner must find the course's word.
- The script used to write the chapters is temporary and not committed; edit the JSON files directly.
- The spelling check cannot judge grammar, and each entry in `content/spelling-allow.json` is trusted: add with care.
- Chapters 7–12.
