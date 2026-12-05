# Handoff

## State (2026-12-05, end of round W-4, branch `w-3-live-judge`, not merged)

- `main` holds v2 and Kapitel 1 (pull request #1). W-2 is not merged; this branch carries it.
- **Day-0 test** (run by the owner): the judge passed on `openai/gpt-oss-120b`, fresh sentences failed (`docs/ai-eval/day0-results.md`).
- **Live judge built:** `api/judge.ts` (Vercel function) → `server/ai/site.ts`; browser side `src/judge/client.ts`, the Write card, the privacy page `#/privacy`. Judge text version 1, hash `a3f3cbffb8bd`, pinned by a test.
- **The judge judges only the bank's own sentences** (W-4): `en` and `ref` must be exactly one sentence of the chapter files, which `server/ai/bank.ts` imports. Anything else gets 400 and Groq is not called.
- **Fresh sentences:** instructions version 2, hash `664f74fdd951`, stricter code checks, a new sample. Nothing of them is on the site.
- `README.md` and the words of the judge and the privacy page are approved by the owner (W-4).
- **Not live.** In W-3 the function was built with `vercel build` and called on this computer with no key and a stand-in for Groq. Pushing the branch made a Vercel preview that reports success; it is behind Vercel's login, so nothing on it has been tried. The function has never called Groq. On 2026-12-05 the live link answered, and `/api/judge` there did not exist yet.
- Since the guard, the function imports a chapter file. A unit test compiles the function and starts it in Node with that file; it has **not** been tried with `vercel build` (the command was declined in W-4). Step 5 below would show a fault: every check would say it is not available.
- CI (`verify` and `e2e`) passed on 681a7da, and the Vercel preview of that commit reports success. The preview is behind Vercel's login; the function on it has not been tried.

## Next, for the owner

1. Retry of fresh sentences, in his own terminal: the command that `npm run eval:ai -- --fresh-only` prints (60 calls, about 11 minutes by the script's estimate). Run it on a day with little other use of the Groq account (see below). Then the reviewer reads every usable sentence. A fail: record in PRD.md and DECISIONS that fresh sentences are dropped.
2. In Groq (console.groq.com/keys): create a new key used only by Wortfluss. In Data Controls (console.groq.com/settings/data-controls) he may switch on Zero Data Retention.
3. In Vercel: the project → Environment Variables → add `GROQ_API_KEY` with that key, for Production (and Preview, to try a preview), marked sensitive → Save.
4. A new variable reaches only new deployments. To try the preview: Deployments → the ⋯ of the branch's deployment → Redeploy, then open it while logged in to Vercel. For the live site: merge; Vercel is connected to GitHub (it reports on `main` and on this branch), so the merge builds a new deployment. If the key is added after the merge, redeploy the production deployment the same way.
5. Check on the live site: on a Write card, type another correct sentence (expect "Correct. That is another right way to say it."), then a wrong one (expect an explanation and "Suggested by AI:"). If the card says the check is not available, the function's log in Vercel has one line naming the reason.

## Open points

- **How many judgements a day there really are.** About 200,000 tokens a day for `openai/gpt-oss-120b`, shared with the owner's other projects. At about 800 tokens a judgement, roughly 250 judgements a day when nothing else uses it (about 10 a minute, by the 8,000 tokens a minute we pace by). Groq stopped the test saying 198,851 tokens were used, while the run counted 75,338 for that model. Likely, not proven: the other projects used the same allowance that day (figures in `docs/ai-eval/day0-results.md`). Second possibility: the limit counts each request's prompt plus the 1,000 tokens it may answer with, which would give roughly 130 judgements a day and 5 a minute, below the function's own 200 (one figure in Groq's stop message speaks against this one, see the same file). Lowering the judge's `maxTokens` would change its pinned hash and needs a decision. The owner's limits page shows the real use.
- Limits count per Groq organisation, not per key: the live judge, a test run and anything else on that account share them.
- Limits in the function are per running instance and start again when an instance does.
- Anyone can still send other answers to bank sentences and spend the day's allowance, inside the limits; the site then falls back.
- A new chapter file needs its import in `server/ai/bank.ts`; a unit test fails without it.
- PRD §3 item 8 also names "a learner's own sentence"; only the Write card asks the judge.
- If fresh sentences pass: their live step is still to be designed (the judge refuses a sentence that is not in the bank; also the shared limits, and spelling on the server, as `dictionary-de` is GPL and a dev tool only). Their glosses are checked by code for presence only.

## Older open points

- Fill 2 uses a sentence the learner has not seen, so a verb may be asked in a form not yet met (a miss shows the form and brings it back).
- *Kranke* declines like an adjective; the model has no field for such a note.
- A session of 5 words has only 3 in progress at most, so the longest gap (6) is rarely reached near the end.
- The compact script used to write Kapitel 1 was temporary and is not committed; edit `content/a1/k01.json` directly. For later chapters, writing token by token in JSON is slow: consider committing an authoring format.
- The spelling check cannot judge grammar, and each entry in `content/spelling-allow.json` is trusted: add with care.
- Chapters 2–12.
