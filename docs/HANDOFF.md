# Handoff

## State (2026-12-05, end of round W-1, branch `w-1-v2`, not merged)

- v2 app: home, choose (5/10/20), session (Meet, Fill, Fill, Write), summary, typing (1 or 2 minutes).
- Content: Kapitel 1 of 12: 153 words, 306 sentences. 53 glossary rows left out (`docs/content/K01-left-out.md`).
- Review: 40 findings in the first pass, none in the German itself; 2 more on the edited English; log in `docs/content/K01-review.md`.
- Not published. `main` still holds v1.

## Next

1. **Day-0 test (PRD §4):** the reviewer reads all 306 sentences. Pass: at most 1 in 100 with a real German error, none in a target word.
   Fail: tighten the rules in CLAUDE.md before any further chapter.
2. The owner approves or changes the DRAFT wording (`docs/WORDING.md`).
3. Merge, then publish on Vercel (the reviewer guides the owner). Framework preset Vite, build `npm run build`, output `dist`. No environment variables.
4. Chapters 2–12.

## Open points for the reviewer

- Fill 2 uses a sentence the learner has not seen, so a verb may be asked in a form not yet met (a miss shows the form and brings it back).
- *Kranke* declines like an adjective; the model has no field for such a note.
- A session of 5 words has only 3 in progress at most, so the longest gap (6) is rarely reached near the end.
- The compact script used to write Kapitel 1 was temporary and is not committed; edit `content/a1/k01.json` directly. For later chapters, writing token by token in JSON is slow: consider committing an authoring format.
- The spelling check cannot judge grammar, and each entry in `content/spelling-allow.json` is trusted: add with care.
