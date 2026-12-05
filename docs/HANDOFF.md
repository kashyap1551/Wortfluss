# Handoff

## State (2026-12-05, end of round W-2, branch `w-2-ai-test`, not merged)

- `main` holds v2 and Kapitel 1 (pull request #1, merged). The reviewer read all 306 sentences: no German error; four English lines fixed on this branch.
- The Wortfluss screen words are approved (`docs/WORDING.md`).
- PRD updated for the live AI (owner's decision).
- Built: `server/ai/` (Groq client, judge, fresh sentences, pacing) and the Day-0 test `npm run eval:ai`. No screen change, no deploy change.
- **The test has not been run.** No call to Groq has ever been made from this code: the client and the run are tested against stand-ins only. The first real run is also the first proof that Groq accepts the request as written.

## Next

1. The owner puts `GROQ_API_KEY=...` into `.env.local` and runs the test in his own terminal (about 134 calls, about 133,000 tokens, about 17 minutes). The command is printed by `npm run eval:ai` without the switches. If it stops early, run it again; finished calls are kept.
2. The reviewer reads the output in `eval-runs/run-*.txt`: both judge results, and every usable fresh sentence.
3. If it passes: design the live step (server function, screens, labels, privacy line, limits). If it fails: change instructions or model, raise the version, run again.
4. Chapters 2–12.

## Open points for the live step

- **How far the limits reach.** By the test's estimate a judgement is about 800 tokens: with 200,000 tokens a day that is about 250 judgements a day per model for all visitors together, and about 9 a minute. Fresh sentences share the allowance. The test's output gives the real figures; the owner's limits page gives the real limits.
- **Limits per visitor** need counting somewhere, and PRD says Wortfluss stores nothing. To be decided.
- **Spelling at run time.** The fresh-sentence code checks need the dictionary on the server. `dictionary-de` is GPL and today a dev tool only. To be decided.
- **Glosses of fresh sentences** are checked by code for presence only; no AI call judges them. The reviewer should read them in the test output.
- A learner's answer has no length limit yet; the server function needs one.

## Older open points

- Fill 2 uses a sentence the learner has not seen, so a verb may be asked in a form not yet met (a miss shows the form and brings it back).
- *Kranke* declines like an adjective; the model has no field for such a note.
- A session of 5 words has only 3 in progress at most, so the longest gap (6) is rarely reached near the end.
- The compact script used to write Kapitel 1 was temporary and is not committed; edit `content/a1/k01.json` directly. For later chapters, writing token by token in JSON is slow: consider committing an authoring format.
- The spelling check cannot judge grammar, and each entry in `content/spelling-allow.json` is trusted: add with care.
- Not published yet. Vercel: framework preset Vite, build `npm run build`, output `dist`.
