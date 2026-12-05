# Handoff

## State (2026-12-05, round W-15, branch `w-15-typing`, not merged)

- **`main`**, from which Vercel builds the live site (<https://wortfluss-roan.vercel.app>), holds v2 with the whole A1 bank, the live judge, the look, the README’s pictures and the approved case study. Pull request #11 (W-13 and W-14) was merged by the reviewer after all 6 checks passed (merge `bf9a088`).
- **The A1 bank is complete:** 12 chapters, 1692 words, 3384 sentences.
- **This branch, the typing page:** punctuation is shown but not typed; the next sentence comes by itself; in the last 15% of the time single words follow, and the end lists sentences and words. The logic is `src/typing/match.ts` and `src/typing/run.ts` (no DOM). Fill and Write are unchanged.
- **Waiting for the reviewer:** the DRAFT words (*Last seconds: single words.*, *Words you typed*, the typing line, PRD §1 and §3 item 4) and the choices in DECISIONS under W-15.
- **The owner's standing go:** the reviewer merges each Wortfluss round after reading every new sentence, once all checks are green. Claude Code does not merge.
- **Loading:** the first page's script is 32 kB (13 kB compressed) and holds no sentence; the home page then fetches Kapitel 1 (118 kB, 23 kB compressed) for its sentence. Four font files, 79 kB in all. Starting a session or the typing fetches the other chapter files.
- **Judge text** unchanged: version 1, hash `a3f3cbffb8bd`. **Fresh sentences:** version 2, hash `664f74fdd951`; nothing of them is on the site.

## Next

Possible steps, for the reviewer to choose; nothing of them is to be built yet.

1. The retry of fresh sentences, by the owner in his own terminal, on a day with Groq allowance: the command that `npm run eval:ai -- --fresh-only` prints (60 calls, about 11 minutes by the script's estimate). Then the reviewer reads every usable sentence. A fail: record in PRD.md and DECISIONS that fresh sentences are dropped. Its sample is drawn from Kapitel 1 as before.
2. A2: it needs its own glossary extraction first. The extractor does not support the A2 layout yet.

## Open points

- **Not checked in Safari or on a real phone.** The browser tests run Chromium, on a desktop screen and an emulated phone. Most at risk since W-15: the typing field is emptied the moment a line is finished, which may be while a phone keyboard is still composing the word. A composition faked in Chromium came out clean; a real keyboard (Gboard, iOS) may behave otherwise, for instance by putting the old word into the new line.
- In the typing’s word phase the field is still named *Type the German sentence* (read aloud only): a change of words was not part of W-15.
- **For the reviewer to decide:**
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
