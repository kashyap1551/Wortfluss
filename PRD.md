# Wortfluss v2 — PRD

Owner: Chinmay Kashyap. Written 2026-12-05 by the reviewer (Claude, in chat) from the owner's own description of the product; the owner leaves the product decisions to the reviewer ("the brain is yours") and does only the steps that need him. v1's PRD is kept as history in `docs/history/PRD-v1.md`.

## 1. Press release (Working Backwards)

**Wortfluss: learn German words in real sentences, in ten minutes, with no account.**

A complete beginner opens wortfluss, taps one button, picks how many new words to learn, and starts. Each new word arrives inside a short German sentence with its English translation, and every word of every sentence can be tapped for its meaning, so nothing is ever unknown. The word is then tested again and again as the session goes on: first by filling it into the sentence, later by writing the whole sentence from the English. At the end the learner sees every word learned: nouns with their article and plural, verbs with the infinitive, all present-tense forms and the perfect. A second corner of the site, "Learn German by typing", is for a minute or two of calm typing: simple German sentences with their English, a few single words at the end, a timer, and no score. The words follow the A1 textbook *Netzwerk neu* chapter by chapter, so learners in a course meet the words of their own chapters. *(DRAFT, W-15: “a few single words at the end”.)*

## 2. FAQ

- **Who is it for?** Complete beginners, anywhere, with English as their help language. The owner and a friend, who learn German at A1–A2 level, are the first testers.
- **Why sentences, not flashcards?** A word learned inside a sentence, and then produced by the learner, sticks better than a word only recognised (the generation effect, v1's founding idea).
- **Why no account?** A short session should start in one tap. Wortfluss keeps nothing on a server; the only thing that leaves the browser is what the learner types, to be judged (§3). Progress (which words were met, when each is due) stays in the browser (W-16).
- **Where does AI come in?** At build time and live (the owner's decision, 2026-12-05). At build time AI (Claude Code) writes the bank's sentences, translations and glosses; code checks every one; a separate review pass and the reviewer read them before they ship. Live, a language model on Groq does two things: it **judges what the learner types** (it accepts other correct German with the same meaning, and explains a mistake in one short English sentence), and it **writes fresh sentences** for later tests in a session. The first time a learner meets a word, the sentence is always a checked one from the bank. A fresh sentence is shown only if it passes the code checks and an AI grammar check; otherwise the bank's sentence is shown. Fresh sentences are labelled as made by AI. Daily limits apply per visitor and overall; when one is reached, the site falls back to the bank and the normal check. Each of the two goes on the site only after its test of §4 has passed: the judge has, fresh sentences have not.
- **Is it the official Klett material?** No. Wortfluss follows the word list of the *Netzwerk neu* A1 glossary as its syllabus, but writes its own sentences and English. It is not affiliated with Klett.

## 3. Scope

**Must (v2.0, the launch):**
1. Home: one button "Start learning", and a section "Learn German by typing". No log-in, no sign-up, no level picker.
2. Learn: pick the number of new words (5, 10 or 20). A session of sentence cards: meet a word in a sentence → fill it into the sentence → later, write the whole sentence from the English. Words come back at growing gaps; a wrong answer shows the right one and comes back sooner. Every word of every sentence can be tapped for its English. Nothing moves on by itself.
3. Summary: every word learned, with article and plural (nouns) or infinitive, present tense table and perfect (verbs), and which ones needed a second try.
4. Typing: 1 or 2 minutes, one German sentence at a time with its English, letters coloured as you type. Punctuation is not typed, and the next sentence comes by itself. In the last 15% of the time, once the sentence on screen is finished, single words follow. Timer only, no speed or accuracy numbers; at the end, the lists of sentences and of words typed. *(DRAFT, W-15.)*
5. Content: all 12 chapters of *Netzwerk neu* A1 (about 1,500 learnable words after leaving out grammar terms and pure function words), two own sentences per word.
6. Works on a phone; keyboard-only works; accessibility checks show 0 serious and 0 critical problems; umlaut keys (ä ö ü ß) on screen, and ae/oe/ue/ss accepted.
7. A public link (Vercel: the static site, and a server function that holds the AI key; no key is ever in the browser).
8. The AI judge for Write answers and for a learner's own sentence: other correct German with the same meaning counts; a mistake gets one short English sentence and a corrected German sentence.
9. Fresh AI sentences for later tests in a session, each past the code checks and an AI grammar check, labelled as made by AI. A word is always first met in a bank sentence.
10. Daily AI limits per visitor and overall. At a limit, or when the AI fails, the bank and the normal check carry on.
11. A privacy line on the site: what the learner types is sent to Groq to be judged, and nothing is stored by Wortfluss.

**Later:** A2 chapters (the A2 glossary's layout needs a second extractor); a light theme.

**Never:** accounts, tracking or analytics, ads, AI calls from the live site without a check in between.

**Cut order (drop first if time runs short):** A1 chapters 9–12 (launch with 1–8) → the "write the whole sentence" test (keep fill-in only) → the 2-minute typing option → tap-to-gloss on non-target words (show the full English instead).

## 4. Riskiest assumption and the Day-0 test

**First assumption (bank sentences), tested in W-1 and passed:** AI can write correct, natural, beginner-level German at scale, with correct translations and glosses. Chapter 1 (153 words, 306 sentences) was checked by code, by a separate review pass and then read in full by the reviewer: no German error found (the bar was at most 1 in 100, none in a target word).

**The riskiest assumption now is two:** (a) the live model judges beginner German correctly, and (b) the fresh sentences it writes are correct.

**Day-0 test (round W-2, `npm run eval:ai`, run by the owner):**
- Judge: 42 cases written by the reviewer (`docs/ai-eval/judge-cases.json`): 20 correct answers that differ from the bank sentence, 22 with typical beginner mistakes. **Pass:** all 22 mistakes judged wrong, at most 2 of the 20 correct answers judged wrong, every explanation one sentence.
- Fresh sentences: 40 sentences for 20 words of chapter 1. **Pass:** at least 30 usable (past the code checks and the AI grammar check), and the reviewer, reading every usable one, finds no real German error.

**Fail:** that AI feature does not go on the site; change the instructions or the model and test again. The bank and the normal check need no AI.

**Result (run by the owner, 2026-12-05; `docs/ai-eval/day0-results.md`):**
- Judge: **passed** on `openai/gpt-oss-120b` (22/22 mistakes judged wrong, 0/20 correct answers refused). It goes on the site, on the Write card (round W-3).
- Fresh sentences: **failed once** (28 of 40 usable after the run stopped at the daily limit; 2 German and 5 English errors among the usable ones).
- **One retry, then drop** (owner's decision): stricter rules and a new sample, same bar. If it fails, fresh sentences are dropped from the product: §3 item 9 and the fresh part of §2 no longer apply.

## 5. Content rules (summary; the full rules are in CLAUDE.md)

- A1 sentences: present tense (perfect only where the word needs it), main clauses, at most 8 words, everyday topics, invented people with common names.
- Every token carries a gloss (lemma and English). The target word is marked.
- Own sentences and own English: the glossary's example sentences and translations are not copied into the site.
- Verb tables come from code (infinitive + the glossary's er-form, auxiliary and participle, plus a small table of irregular verbs), never from AI.
- Fresh sentences made live keep the same rules and pass the same code checks as the bank.

## 6. Risks

| Risk | Mitigation |
|---|---|
| Wrong German taught confidently | Code checks, a separate review pass per chapter, the reviewer's read; the Day-0 test gates scaling. |
| Wrong German from the live AI (a fresh sentence, or a wrong judgement) | The code checks and the AI grammar check on every fresh sentence; the fallback to the bank and the normal check; the "made by AI" label; the test of §4 before anything goes live. |
| Licensing of the Klett material | The glossary file stays on the owner's computer (not in the public repo); only the syllabus (which word, which chapter) and grammar facts are used; own sentences and English; "not affiliated" on the site. The owner decided to follow the book; not legal advice. |
| Sessions feel the same | About 1,500 words and two sentences each; random choice each time. |
| Scope creep | The cut order above; the owner wants a small, simple site. |

## 7. Success

Nothing is measured on the site (no analytics, by design). Measured instead: content error rate in reviews (target below 1 in 100), number of learnable words live, test suite green, accessibility 0 serious/0 critical, and the owner's and his friend's own use.
