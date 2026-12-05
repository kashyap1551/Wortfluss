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

## The daily token limit (explained in W-4)

The run counted 75,338 tokens on `openai/gpt-oss-120b`; Groq, stopping it, said 198,851 of the day's 200,000 were used.

- **Likely explanation (not proven):** the allowance counts per Groq organisation and model, and the owner's other projects used the same one that day. The Pipefinch demo-drafts run (48 calls, 92,253 tokens counted, about 03:20 to 03:45 Berlin time) and the Career Co-pilot demo-bullets run (9 calls, about 03:00 to 03:10) both ran before the test. 75,338 + 92,253 = 167,591; the bullets run and differences in counting would make up the remaining 31,260.
- **Second possibility:** the daily limit counts each request's prompt plus the most tokens it may answer with (1,000 for the judge), not what it really used. One thing speaks against it: the refused call was, by the order of the run, a fresh-sentence writer that may answer with 3,000 tokens, yet Groq's message counted it as 1,637 requested.
- **Capacity:** about 200,000 tokens a day for that model, shared with the owner's other projects. At about 800 tokens a judgement, that is roughly 250 judgements a day when nothing else uses it.
- Run the retry of the fresh sentences on a day with little other use.

## What follows (owner's decision in chat, 2026-12-05)

- The judge goes live on `openai/gpt-oss-120b`, with the judge text unchanged (W-3).
- Fresh sentences get one more test with stricter rules (instructions version 2, hash `664f74fdd951`; 20 other words of Kapitel 1, seed 20261206; the same bar). If they fail again, they are dropped.

## Live

- Pull request #2 (W-2 to W-4) was merged by the reviewer on the owner's go on 2026-12-05 at about 05:29 Berlin time (merge `6583968`). The owner had created a Groq key just for Wortfluss and set it himself as `GROQ_API_KEY` in the Vercel project (Production and Preview).
- **Live check of the judge** by the reviewer, about 05:31 Berlin time, on <https://wortfluss-roan.vercel.app>, three requests to `/api/judge`. **Passed.**

| Sentence pair (English / bank German) | Answer sent | Result |
| --- | --- | --- |
| We are learning German together. / Wir lernen zusammen Deutsch. | Zusammen lernen wir Deutsch. | 200, `correct` |
| the same | Wir lernt zusammen Deutsch. | 200, `wrong`; explanation "The verb form is wrong; with "wir" it must be "lernen"."; better "Wir lernen zusammen Deutsch." |
| I love you. / Ich liebe dich. (not in the bank) | – | 400, no call to the model |
