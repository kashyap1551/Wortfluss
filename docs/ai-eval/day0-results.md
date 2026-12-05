# Day-0 test of the live AI: results

Run by the owner on 2026-12-05, 04:28 to about 04:48 Berlin time, with `npm run eval:ai`. The full output is `eval-runs/run-2026-12-05T03-28-12-946Z.txt` on the owner's computer (not committed).
Instructions: judge version 1, hash `a3f3cbffb8bd`; fresh sentences version 1, hash `beb71d5b930d`. Bars: PRD §4.

| Part | Model | Result |
| --- | --- | --- |
| Judge | `openai/gpt-oss-120b` | **PASS** |
| Judge | `openai/gpt-oss-20b` | **FAIL** |
| Fresh sentences | `openai/gpt-oss-120b` | **FAIL** |

## Judge, openai/gpt-oss-120b: PASS

- 42/42 cases answered (5 decided by code).
- Wrong answers judged wrong: 22/22 (bar: all).
- Correct answers judged wrong: 0/20 (bar: at most 2).
- Every explanation was one sentence. The reviewer read all 22 explanations and "better" sentences: all correct.

## Judge, openai/gpt-oss-20b: FAIL

- Wrong answers judged wrong: 22/22.
- Correct answers judged wrong: 2/20: C04 "Wir trinken einen Kaffee." and C06 "Der Zug ist verspätet."
- 4 explanations were not one sentence, and several were in German.

## Fresh sentences, openai/gpt-oss-120b: FAIL

- The run stopped at Groq's daily token limit for the model (200,000) after 18 of 20 words.
- 28 of 40 sentences usable (past the code checks and the AI grammar check). Bar: at least 30.
- The reviewer read all 28 usable ones and found:
  - **2 German errors** that passed both checks: "Anna ist mein Partner." (a woman: "meine Partnerin"), and "Anna kauft nicht mehr Brot." for "does not buy bread anymore" ("kein Brot mehr").
  - **5 English errors:** "(female)" added to things: "Switzerland (female)" twice, "language (female)" twice, "phone number (female)" once.
- "Anna rät, welches Buch ich nehme." breaks the main-clause rule.
- 4 sentences failed the check "the joined tokens do not give the sentence".

## What follows (owner's decision in chat, 2026-12-05)

- The judge goes live on `openai/gpt-oss-120b`, with the judge text unchanged (W-3).
- Fresh sentences get one more test with stricter rules (instructions version 2, hash `664f74fdd951`; 20 other words of Kapitel 1, seed 20261206; the same bar). If they fail again, they are dropped.
