# Handoff

## State (2026-12-05, round W-7, branch `w-7-k07-k09`, not merged)

- **`main`**, from which Vercel builds the live site (<https://wortfluss-roan.vercel.app>), holds v2, Kapitel 1 to 6 and the live judge. Pull request #4 (W-6) was merged by the reviewer on the owner's go on 2026-12-05 (merge `8ef4fd5`).
- **The reviewer's read of W-6:** all 846 new sentences of Kapitel 4 to 6 and the 3 others, including the two Kapitel 4 fixes the second review pass did not see again: no German error found. Three small changes, applied on this branch.
- **This branch:** Kapitel 7 (123 words), Kapitel 8 (157), Kapitel 9 (121). The bank holds 1316 words and 2632 sentences. `server/ai/bank.ts` imports all nine chapters.
- ***möchten*** shows "No perfect of its own. For the past, use wollte (from wollen)." No other verb changed.
- **Two articles** (*Cola, Joghurt, Keks, Sandwich, Verwandte; die Erste*): Fill asks for the noun alone, but Write has the whole sentence typed, article included, so a sentence now lists the other spelling in `also` and both count. The typing page asks to copy the sentence shown.
- **Loading:** the first page carries no sentence data. Starting a session or the typing fetches the nine chapter files together (about 1,020 kB, 195 kB compressed); the largest is 156 kB. The first page's script is 26 kB (before: one file of 728 kB, 141 kB compressed, with Vite's warning).
- **Reviews:** `docs/content/K07-review.md`, `K08-review.md`, `K09-review.md`. No wrong German was found in a new sentence; the errors were token lemmas and one question about a noun's plural. Every chapter had passes until one changed nothing.
- **Judge text** unchanged: version 1, hash `a3f3cbffb8bd`. **Fresh sentences:** version 2, hash `664f74fdd951`; nothing of them is on the site.

## Next

1. The reviewer reads `docs/content/K07-K09-for-review.md` (every new sentence).
2. Then merge, on the owner's go. A check after that: on a Write card with a Kapitel 7, 8 or 9 sentence, type another right answer; "not available" would mean the function does not know the new chapters.
3. The retry of fresh sentences, by the owner in his own terminal: the command that `npm run eval:ai -- --fresh-only` prints (60 calls, about 11 minutes by the script's estimate), on a day with little other use of the Groq account. Then the reviewer reads every usable sentence. A fail: record in PRD.md and DECISIONS that fresh sentences are dropped. Its sample is drawn from Kapitel 1 as before.

## Open points

- **For the reviewer to decide:**
  - The plural of *der Stock* (floor) is shown as *Stock*, not *Stöcke* as the course word list has it.
  - *Wohnsituation* is spelled without the hyphen of the course word list.
  - *das Loft* (also *der*), and no plural for *WLAN, Netz, Gewicht*, follow the course word list.
  - *freuen* shows "er freut, hat gefreut": the data has no field for *sich*; the word's English names *sich freuen*.
  - The English cannot lead only to the course's sentence for *Doktorin* (also *Ärztin*), *das Deutsche* (also *die deutsche Sprache*) and *Wir haben noch Kontakt*. Such answers go to the judge.
- The main-clause check still refuses a main question after another greeting (*Gute Nacht, Also*), after *wie* plus another word (*wie alt, wie lange*), and with a second comma (*Hallo, wie geht es dir, Anna?*). A verb that is neither a bank verb nor irregular is known only in the forms the rule makes. The check cannot see a subordinate clause without one of its words (*Ich glaube, das ist richtig*).
- The course's list gives close words that the English can only partly keep apart: *Lokal, Restaurant, Kneipe, Beisl, Beiz*; *Morgen, Vormittag*; *gern, mögen*; *Apfelschorle, Apfelsaftschorle*; *billig, günstig*; *leise, ruhig*; *öffnen, aufmachen*; *schließen, zumachen*.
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
- Chapters 10–12.
