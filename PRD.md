# Wortfluss — PRD

**Owner:** Chinmay Ramesh Kashyap · **Status:** Draft · **Last updated:** 9 October 2026

---

## 1. Background

Wortfluss began as a personal tool. The author is an adult beginner learning
German while studying at Hochschule Worms, working through the Klett
*Netzwerk neu* A1/A2 course. The coursebook supplies the vocabulary; nothing
supplies effective practice of it.

Existing vocabulary apps optimise for *recognition* — see a card, recall a
translation. That produces a learner who can pass a flashcard review and
still freeze mid-sentence, because the thing being drilled (word ↔
translation) is not the thing being needed (producing the right form, in a
sentence, under time pressure).

The underlying principle the product is built on is the **generation
effect**: material a learner produces themselves is retained substantially
better than material they merely review. Every design decision below follows
from that.

The project doubles as a product-management portfolio case study — spec
writing, scoping, user-facing trade-offs, and shipping tested increments.
Both purposes are real; neither is decoration for the other.

## 2. Problem statement

> I am an adult beginner learning German from a structured course. I am
> trying to retain coursebook vocabulary well enough to *produce* it in
> conversation. But I forget words almost as fast as I meet them, because
> flashcard tools drill words stripped of the sentence and the grammatical
> form I would actually need — which means I can recognise a word on a card
> and still be unable to say it.

**Evidence:**

- Generation-effect research: self-produced material is retained
  significantly better than reviewed material.
- German verbs are the sharpest case. The dictionary form (*sprechen*) is
  almost never the form used in speech (*ich spreche*, *du sprichst*). An app
  that teaches the infinitive teaches a form the learner will rarely utter.
- Direct observation from this build: an early version introduced 8 of 9
  verbs infinitive-first. It was rebuilt, and the rule "never introduce a
  bare infinitive" became non-negotiable.
- Direct observation, session design: when sentence templates repeated
  (`Das ist die ___` used by 7 different words), the session stopped
  teaching and became pattern-matching — the learner fills the slot without
  reading the sentence.

## 3. Goals

| # | Goal | Measure |
|---|---|---|
| G1 | Every word is introduced in use, never in isolation | 100% of entries carry a full example sentence; 0 bare-infinitive introductions |
| G2 | A learner can complete any session without being blocked by untaught vocabulary | 100% of invented example sentences use only already-taught words plus an agreed function-word whitelist |
| G3 | Sessions feel varied, not templated | No sentence skeleton used by more than 2 words bank-wide; no near-identical word cluster appearing more than twice per session |
| G4 | Meaningful coverage of the source course | 60–80% of beginner-eligible A1+A2 glossary entries built into the app |
| G5 | Nothing ships unverified | 100% of logic changes covered by tests run against the live file before merge |

## 4. Non-goals

| Excluded | Why |
|---|---|
| User accounts / login | Nothing worth protecting exists yet. Sessions are anonymous by design. |
| Saved progress, streaks, spaced repetition | Requires identity. Deferred until there are real returning users. |
| Backend or database | A static file serves every current requirement at zero running cost. |
| Grammar explanations or reference material | Directly contradicts the "practice before rule" principle. |
| Languages other than German | No second source corpus, no demand. |
| Native mobile app | The web page is responsive; a wrapper adds distribution cost for no capability. |
| Live LLM question generation at runtime | Rejected deliberately — see §13, D3. |

## 5. Hypothesis

If we introduce each word inside a sentence the learner must **complete
themselves**, escalating from recognition to recall across four stages,
then learners will produce correct inflected forms unprompted more often
than with isolated word-translation drilling, leading to measurably higher
retention of coursebook vocabulary.

**Currently untested.** No usage instrumentation exists (§14).

## 6. Users & scenarios

**Primary user — the self-directed adult beginner.** Following a structured
course (or none), wants practice rather than instruction. Low tolerance for
setup friction. May never return; the product must assume every session is
someone's first.

**Secondary — the author**, as both daily user and developer, which keeps
the feedback loop short but introduces a review-capacity risk (§12, R1).

**Secondary — a reviewer of the portfolio** (hiring manager, interviewer)
reading the repo and docs as a work sample.

**Scenario 1 — ten minutes before class.** Opens the page, picks 10 words,
works through them. No login, no setup, no progress to lose. Wants to arrive
having touched today's vocabulary.

**Scenario 2 — stuck mid-sentence.** Is asked to write *"Frau Weber
translates Italian."* and knows *Italienisch* but not *übersetzt*. Needs an
escape that teaches rather than one that simply marks them wrong.

**Scenario 3 — returning next day.** Opens it again and gets a session that
feels different from yesterday's, despite the product remembering nothing
about them.

## 7. Requirements

| ID | User story | Priority | Acceptance criteria |
|---|---|---|---|
| R1 | As a learner, I meet each verb in a real sentence with the conjugated form highlighted, so I learn the form I'll actually use | Must | Stage 1 for any verb-type word renders a full sentence with the used form highlighted; infinitive shown small and secondary. 0 exceptions in the bank. |
| R2 | As a learner, I practise before being told any rule | Must | No grammar explanation renders before a learner has attempted the form. |
| R3 | As a learner, I'm not marked wrong for spelling I can't easily type | Must | Answer check is case-insensitive, whitespace-tolerant, and treats `ß` and `ss` as equivalent. Lenient on spelling only — never on the word or form being tested. |
| R4 | As a learner, I get time to read a correction before the screen moves | Must | No stage auto-advances. Every stage waits for an explicit Next, on both correct and incorrect answers. |
| R5 | As a learner, I can get unstuck without abandoning the session | Must | Two-tier hint: first reveals the target word, second reveals the full sentence. Hidden until requested. |
| R6 | As a learner, I'm never asked to produce a word the app hasn't taught me | Must | Every invented example sentence uses only already-taught vocabulary plus the agreed function-word whitelist. Publisher-authored sentences from the glossary are exempt and preferred. |
| R7 | As a learner, the hardest stage only arrives once I've warmed up | Must | Stage 4 unlocks only after the session has presented ≥3 foundational ("glue") words. Never available on word one. |
| R8 | As a learner, each session feels different from the last | Must | Curated batches selected at random at session start; no batch may duplicate another's word list beyond an agreed overlap threshold. |
| R9 | As a learner, a session mixes word types rather than repeating one | Must | Each batch passes type-composition validation for its size (§8). |
| R10 | As a learner, I don't get three near-identical words in one session | Must | Words carry a `family` tag; no more than 2 from the same family per batch. |
| R11 | As a learner, I see a summary at the end with full conjugation tables | Should | Summary lists every word met; verbs show infinitive prominently with all six present-tense forms below. |
| R12 | As a learner, I can practise typing German characters separately | Should | Typing Practice mode available from home; no gating, no login, tests motor memory for umlauts/ß and noun capitalisation. |
| R13 | As a learner on a phone, the app is usable | Should | Layout responsive at phone width; no horizontal scroll. |
| R14 | As the author, I can add vocabulary without breaking existing content | Must | Full test suite runs against the live file and passes before any merge. |
| R15 | As a learner, I can choose session length | Could | 10 / 25 / 50 word options at setup. Revisit once the bank exceeds a few hundred words. |

R8–R10 describe the curated batch system's target behavior — not yet
built (§8 marks it "in progress," on hold pending review of Phase 1's
content). Random session composition with a glue-word and type-composition
guarantee is what's actually shipped today; the `family` field R10 depends
on doesn't exist in the data model yet.

## 8. Scope & phasing

**V1 — shipped.** Single static HTML file, vanilla JS. Four-stage loop,
six word types (noun, verb, separable verb, combo, adjective, phrase),
lenient answer checking, two-tier hints, no auto-advance, end-of-session
summary with conjugation tables, Typing Practice mode, chalkboard theme
(deep charcoal `#2B2E2E`, chalk cream `#F0EDE4`, soft yellow `#E8C468`,
Libre Baskerville throughout).

**In progress.** Bulk content expansion across A1 and A2 mixed, targeting
500–800 words; then the curated batch system replacing random session
composition.

**Later.** Intermediate tier (accusative/dative, subordinate clauses,
comparatives) drawing on the deferred-vocabulary list; B1/B2 content if
those glossaries are provided.

**Explicitly cut from V1:** everything in §4.

**Batch composition targets:**

| | 10 words | 25 words | 50 words |
|---|---|---|---|
| nouns | 3 | 8 | 15 |
| verbs (incl. separable, combo) | 3 | 7 | 14 |
| adjectives (incl. invariant adverbs) | 3 | 7 | 15 |
| phrases | 1 | 3 | 6 |

There's no separate "adverb" row: invariant adverbs (*auch*, *ganz*,
*sehr*, ...) are filed under `type:'adjective'` in the data model (no
dedicated adverb type exists — see `ARCHITECTURE.md` §2), so their target
count is merged into the adjective row (2+1, 5+2, 10+5) rather than
inventing a type the app doesn't have. This is what `SESSION_BLUEPRINT`
actually implements today for random composition, and what the batch
validator in §7 (R9) will check against once built.

## 9. Flows & mocks

No Figma. The product is built directly in code; the rendered page is the
design artifact.

- **Home → Setup → Session → Summary.** Setup takes level and word count,
  then the session runs the four-stage loop per word, then a summary screen.
- **Per-word loop:** Learn (exposure, no task) → Guided (fill the blank,
  English shown, hint available) → Translate (produce the full sentence from
  English, hint available) → Recognise (pick the correct sentence from
  three). Stage 4 gated per R7.
- **Typing Practice** is a separate entry point from Home, outside the
  session loop entirely.

## 10. Non-functional requirements

**Performance.** Single file, no network calls at runtime beyond a Google
Fonts stylesheet. Must open and be interactive immediately on a mid-range
phone.

**Security & privacy.** No personal data is collected, transmitted, or
stored. No accounts, no cookies, no analytics, no third-party scripts beyond
the font stylesheet. This is a consequence of §4, and it is a feature.

**Accessibility.** Known gap — not yet audited. Contrast ratios for the
chalkboard palette, keyboard-only navigation through all four stages, and
screen-reader labelling of blanks and multiple-choice options are all
unverified. Tracked in §16.

**Localisation.** Interface is English, target language is German. No
localisation planned; the English interface is load-bearing for a beginner
audience.

**Content licensing.** Source glossaries are reproduced under the
publisher's stated permission for personal teaching use. Any shift toward
public distribution requires re-examining this.

## 11. Assumptions, dependencies, constraints

**Assumptions**
- Beginners benefit more from production practice than from recognition drill (§5, untested).
- Learners tolerate — and prefer — correction over being allowed to coast.
- A session that saves nothing is acceptable to the target user.

**Dependencies**
- Klett *Netzwerk neu* A1 and A2 glossary PDFs. B1/B2 not supplied.
- PyMuPDF for extraction. `pdftotext` is unusable on these files — it
  silently drops characters on the embedded font (verified: renders
  *Englisch* as *nglisch*).
- Google Fonts for Libre Baskerville.

**Constraints**
- No budget. Anything with a per-use cost is out.
- Single developer, part-time, alongside a full-time master's programme and
  a Werkstudent role.
- **Review capacity is the binding constraint on content quality.** The
  author is himself at roughly A1–A2, so cannot reliably verify thousands of
  generated German sentences. This shapes §12 R1 and §13 D3.

## 12. Risks & mitigations

| Risk | L / I | Mitigation |
|---|---|---|
| **R1 — Incorrect German is taught confidently.** The product's one unforgivable failure. Scale makes it likelier; limited review capacity makes it harder to catch. | High / Critical | Prefer publisher-authored example sentences from the glossary wherever they exist. Restrict invented sentences to already-taught vocabulary (R6), which shrinks the surface for error. Build in reviewable chunks (~100 words), never one unreviewed bulk pass. Automated consistency checks for conflicting verb forms. |
| **R2 — Content volume outpaces review.** 60–80% coverage means thousands of entries; quality erodes silently. | High / High | Chunked delivery with tests per chunk. Treat coverage as a long-term target, not a sprint. Accept lower coverage over unreviewed content. |
| **R3 — Batches become stale or thin.** Curated batches need a large bank; built too early they overlap heavily and feel identical. | Medium / Medium | Gate batch-building on vocabulary volume. Measure and report inter-batch overlap rather than padding to a target count. |
| **R4 — Single-file architecture hits a ceiling.** Thousands of word entries embedded in one HTML file affects load and editability. | Medium / Medium | Monitor file size. Splitting data from app code is the first step, well before a backend is needed. |
| **R5 — Key-person dependency.** One developer, one reviewer, one user. | High / Medium | Documentation (`CLAUDE.md`, `PRD.md`, `ARCHITECTURE.md`) kept current so any session — human or agent — can resume cold. Git history as the durable record. |
| **R6 — Content licensing shifts under public distribution.** Current permission covers personal teaching use. | Low / High | Re-examine before any public launch or monetisation. |

## 13. Decisions & trade-offs

**D1 — Stage 4: free production → multiple choice.**
Originally the learner composed an original sentence using the target word.
Real use showed this failed twice over: composing from scratch was too
large a leap this early, and asking for a *different* sentence than the one
just practised was disorienting. Chose multiple choice (three complete
sentences, pick the correct one). Trade-off: loses genuine production
practice, which was the product's founding principle. Accepted because an
exercise learners skip teaches nothing. Revisit when learners are further
along.

**D2 — Session composition: fixed order → random → curated batches.**
Fixed slicing meant the tail of the bank was unreachable. Pure randomness
was measured and rejected — across 300 simulated 10-word sessions, roughly
two-thirds failed to include enough foundational vocabulary to unlock Stage
4 at all. Settled on guaranteed-glue randomisation, now moving to curated
batches for editorial control over variety. Trade-off: batches cost
authoring effort and need a large bank; a cheaper alternative (family tags
plus per-session caps) was considered and set aside in favour of curation
quality.

**D3 — Content: pre-authored, not generated live.**
A runtime LLM call per question was considered and rejected on four counts:
an incorrect conjugation teaches wrong German with no safety net; per-session
cost against a zero-cost product; it would force a backend, contradicting
§4; and generated content cannot be regression-tested. Chose one-time
authoring with human review. Trade-off: slower content growth, hard ceiling
on coverage.

**D4 — Verbs introduced in context, never as infinitives.**
Shipped backwards once (8 of 9 verbs) and rebuilt. The infinitive remains
visible as a secondary reference and appears prominently in the end-of-
session summary with the full conjugation table — the reference material
arrives *after* use, not before.

**D5 — `ß` and `ss` treated as equivalent in answer checking.**
Not every learner has easy access to `ß`. Trade-off: a learner never gets
corrected on that specific spelling. Judged acceptable — it penalises
keyboard access, not German knowledge.

**D6 — Nothing auto-advances.**
Previously the app moved on ~700ms after an answer. A learner who got
something wrong lost the correction before reading it. Every stage now waits
for an explicit Next. Trade-off: one extra click per stage, accepted.

**D7 — A1 and A2 processed mixed, not sequentially.**
Both map to the Beginner tier, and a wider pool reduces clustering of
near-identical words (languages, months, weekdays) that caused repetitive
sessions. A2 entries requiring non-nominative case, reflexives, subordinate
clauses or comparatives are deferred to the Intermediate tier rather than
forced into a Beginner shape.

**D8 — Prompts written in plain English, not German.**
A German prompt risked displaying a conflicting conjugation of a verb taught
elsewhere (e.g. teaching *ich spreche* then showing *Was sprichst du?*).
A later audit of the whole bank — extended to example sentences, not just
prompts, since the same risk applies there too — found 32 real cases
(12 of them "ist" vs. `sein`'s taught "bin"), fixed at full strictness.
English prompts make the conflict structurally impossible rather than
something to police.

## 14. Success metrics

**Nothing is currently instrumented.** There is no analytics, no telemetry,
and no usage data — a direct consequence of the no-accounts, no-backend
decision (§4). The metrics below are what *would* be measured, stated here
so the gap is explicit rather than hidden.

**Primary (proposed).** Retention: proportion of words a learner answers
correctly at Stage 3 (unaided production) on a later encounter, versus
first encounter.

**Guardrails (proposed).**
- Session completion rate — a drop signals a stage became too hard.
- Hint usage rate at Stage 3 — a spike signals R6 is being violated.
- Stage 4 reach rate — should be ~100% by design (R7); anything less is a bug.

**Measurable today, without instrumentation:**
- Bank size and coverage against beginner-eligible A1+A2 entries.
- Sentence-skeleton reuse (target: no skeleton used by >2 words).
- Test suite pass rate against the live file.
- Count of batches whose word lists are genuinely distinct.

Instrumenting the proposed metrics requires revisiting §4. The trigger for
that is real users beyond the author — not before.

## 15. Launch plan

**Internal (current).** Single user, run locally from the repo. Content
expansion and the batch system land here first.

**Beta.** Trigger: enough vocabulary that sessions stop repeating
(~500+ words) and the batch system is in place. Share with a handful of
fellow learners. Hosting: a static host (GitHub Pages or similar) — no
backend needed. Watch for the first real evidence of whether §5's
hypothesis holds.

**GA.** Not scheduled. Would require resolving §10's accessibility gap,
§12 R6's licensing question, and a decision on §14 instrumentation.

**Comms.** The GitHub repo and this document set are the artifact. A
write-up of the product decisions in §13 is the portfolio deliverable.

## 16. Open questions

| # | Question | Owner | Due |
|---|---|---|---|
| Q1 | How many A2 entries were deferred as Intermediate-only? If the figure is large, the mixed A1/A2 approach (D7) delivers less than expected and needs rethinking. | Author | After content run completes |
| Q2 | How many genuinely distinct batches does the current bank support at each session size? Measured by inter-batch overlap, not batch count. | Author | After batch system ships |
| Q3 | Do the 10/25/50 session sizes still make sense at several hundred words? At 50 words from a small bank, the composition blueprint does almost nothing. | Author | At ~300 words |
| Q4 | Accessibility has never been audited — contrast, keyboard navigation, screen-reader labelling all unverified (§10). | Author | Before beta |
| Q5 | What is the plan when the single HTML file becomes unwieldy (R4)? Splitting data from code is the likely first move. | Author | At ~1,000 words |
| Q6 | Should Stage 4 return to free production for advanced learners, given D1 traded away the founding principle? | Author | After Intermediate tier exists |
| Q7 | Current bank size and coverage percentage. | Author | **Confirmed 9 Oct 2026:** 175 words (25 hand-built starter + 150 real entries, all of A1 Kapitel 1). A precise coverage *percentage* against "beginner-eligible A1+A2 entries" isn't computable yet — that subset isn't itself counted, only the deferred-intermediate list is (3 entries so far in `DEFERRED-INTERMEDIATE.md`). Revisit once more chapters are processed and the beginner-eligible denominator becomes estimable. |
| Q8 | Stage 4's automatically-generated wrong-answer options aren't hand-authored — worth periodically spot-checking they stay genuinely plausible as more word types and sentence shapes get added. Tracked in `ARCHITECTURE.md` §8 as known technical debt; listed here too since it's a product-quality question, not just an implementation detail. | Author | Ongoing |

---

## Appendix

**Source material.** Klett *Netzwerk neu* A1 and A2 German–English glossaries
(Ernst Klett Sprachen GmbH, Stuttgart 2020), ~5,300 entries combined.
Reproduction permitted for personal teaching use. B1/B2 not supplied.

**Extraction note.** PyMuPDF only. `pdftotext` silently drops characters on
this document's embedded font — verified, not theoretical.

**Related documents.** `CLAUDE.md` (session primer and inviolable rules),
`ARCHITECTURE.md` (data model, core functions, testing approach),
`DEFERRED-INTERMEDIATE.md` (A2 vocabulary held back from the Beginner tier).

**Research basis.** Generation effect — self-generated material is retained
better than reviewed material. This is the single assumption the entire
product rests on, and it is the thing §14's primary metric would test.
