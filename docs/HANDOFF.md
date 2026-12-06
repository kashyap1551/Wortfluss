# Handoff

## State (2026-12-06, round W-17, branch `w-17-answers`, not merged)

- **`main`**, from which Vercel builds the live site (<https://wortfluss-roan.vercel.app>), holds v2 with the whole A1 bank, the live judge, the look, the typing page of W-15 and the case study. Pull request #13 (W-16) was merged by the reviewer (merge `bc12fcede643635acbde965e56a069a869af6965`), with every new sentence of its report approved.
- **The A1 bank is complete:** 12 chapters, 1692 words, 3384 sentences.
- **This branch (W-17):** *Almost!* now keeps the word in its box (neither up nor back to box 1; a wrong answer in the same session still decides), and a chapter's new words come the most used first, counted over the bank's own 3,384 sentences (`content/a1-index.json`, made by `npm run content:index`). Details: DECISIONS, W-17; the report: `docs/rounds/W-17-report.md`.
- **W-16 (merged):** Listen buttons with the device’s own German voice; progress kept in this browser (`src/progress/`), with reviews, a daily goal and a streak; a chapter path (*From*); *Almost!* for one wrong letter; typing with *My words*. Details and choices: DECISIONS, W-16. The report: `docs/rounds/W-16-report.md`.
- **Waiting for the reviewer:** every DRAFT in `docs/WORDING.md` (the new English), and the questions in the report.
- **The owner's standing go:** the reviewer merges each Wortfluss round after reading every new sentence, once all checks are green. Claude Code does not merge.
- **Loading:** the first page's script is 43 kB (17 kB compressed) and holds no sentence; the home page then fetches Kapitel 1 (118 kB, 23 kB compressed) for its sentence. Four font files, 79 kB in all. The choice page and a review fetch a list of the chapters’ words (15 kB, 7 kB compressed); a session in one chapter fetches that chapter’s file, a Mixed session and the typing fetch all of them; a word one letter off fetches the list of the bank’s words (39 kB, 12 kB compressed).
- **Judge text** unchanged: version 1, hash `a3f3cbffb8bd`. **Fresh sentences:** version 2, hash `664f74fdd951`; nothing of them is on the site.

## Next

Possible steps, for the reviewer to choose; nothing of them is to be built yet.

1. The retry of fresh sentences, by the owner in his own terminal, on a day with Groq allowance: the command that `npm run eval:ai -- --fresh-only` prints (60 calls, about 11 minutes by the script's estimate). Then the reviewer reads every usable sentence. A fail: record in PRD.md and DECISIONS that fresh sentences are dropped. Its sample is drawn from Kapitel 1 as before.
2. A2: it needs its own glossary extraction first. The extractor does not support the A2 layout yet.

## Open points

- **Not yet checked on a real phone or in Safari; voices may differ there.**
- **The Listen button and the reading aloud are untested on a real phone and in Safari**, where the list of voices and what `localService` says may differ. In the browser tests a stand-in speech is used. The home page of a learner with no local German voice shows no button at all.
- **Progress is only in one browser on one device.** Another browser, a private window, or clearing the site’s data starts again. There is no export.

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
