# Wortfluss v2 — PRD

Owner: Chinmay Kashyap. Written 2026-12-05 by the reviewer (Claude, in chat) from the owner's own description of the product; the owner leaves the product decisions to the reviewer ("the brain is yours") and does only the steps that need him. v1's PRD is kept as history in `docs/history/PRD-v1.md`.

## 1. Press release (Working Backwards)

**Wortfluss: learn German words in real sentences, in ten minutes, with no account.**

A complete beginner opens wortfluss, taps one button, picks how many new words to learn, and starts. Each new word arrives inside a short German sentence with its English translation, and every word of every sentence can be tapped for its meaning, so nothing is ever unknown. The word is then tested again and again as the session goes on: first by filling it into the sentence, later by writing the whole sentence from the English. At the end the learner sees every word learned: nouns with their article and plural, verbs with the infinitive, all present-tense forms and the perfect. A second corner of the site, "Learn German by typing", is for a minute or two of calm typing: simple German sentences with their English, a timer, and no score. The words follow the A1 textbook *Netzwerk neu* chapter by chapter, so learners in a course meet the words of their own chapters.

## 2. FAQ

- **Who is it for?** Complete beginners, anywhere, with English as their help language. The owner and a friend, who learn German at A1–A2 level, are the first testers.
- **Why sentences, not flashcards?** A word learned inside a sentence, and then produced by the learner, sticks better than a word only recognised (the generation effect, v1's founding idea).
- **Why no account?** A short session should start in one tap. Nothing is saved and nothing is sent; that is a feature.
- **Where does AI come in?** At build time only. AI (Claude Code) writes the example sentences, their translations and word glosses; code checks every one; a separate review pass and the reviewer read them before they ship. The live site calls no AI, costs nothing per use and cannot teach wrong German that no one has checked.
- **Is it the official Klett material?** No. Wortfluss follows the word list of the *Netzwerk neu* A1 glossary as its syllabus, but writes its own sentences and English. It is not affiliated with Klett.

## 3. Scope

**Must (v2.0, the launch):**
1. Home: one button "Start learning", and a section "Learn German by typing". No log-in, no sign-up, no level picker.
2. Learn: pick the number of new words (5, 10 or 20). A session of sentence cards: meet a word in a sentence → fill it into the sentence → later, write the whole sentence from the English. Words come back at growing gaps; a wrong answer shows the right one and comes back sooner. Every word of every sentence can be tapped for its English. Nothing moves on by itself.
3. Summary: every word learned, with article and plural (nouns) or infinitive, present tense table and perfect (verbs), and which ones needed a second try.
4. Typing: 1 or 2 minutes, one German sentence at a time with its English, letters coloured as you type, timer only, no speed or accuracy numbers; at the end, the list of sentences typed.
5. Content: all 12 chapters of *Netzwerk neu* A1 (about 1,500 learnable words after leaving out grammar terms and pure function words), two own sentences per word.
6. Works on a phone; keyboard-only works; accessibility checks show 0 serious and 0 critical problems; umlaut keys (ä ö ü ß) on screen, and ae/oe/ue/ss accepted.
7. A public link (Vercel, static).

**Later:** A2 chapters (the A2 glossary's layout needs a second extractor); a learner's own free sentence checked by AI (needs a server and a cost guard); remembering seen words in the browser; a light theme.

**Never:** accounts, tracking or analytics, ads, AI calls from the live site without a check in between.

**Cut order (drop first if time runs short):** A1 chapters 9–12 (launch with 1–8) → the "write the whole sentence" test (keep fill-in only) → the 2-minute typing option → tap-to-gloss on non-target words (show the full English instead).

## 4. Riskiest assumption and the Day-0 test

**Assumption:** AI can write correct, natural, beginner-level German sentences at scale (about 3,000), with correct translations and glosses.
**Test (first round):** chapter 1 (about 150 words, about 300 sentences) is written, checked by code and by a separate review pass, then the reviewer reads every sentence. **Pass:** at most 1 sentence in 100 with a real German error, and none in a target word. **Fail:** stop scaling, tighten the rules, and review every chapter in full.

## 5. Content rules (summary; the full rules are in CLAUDE.md)

- A1 sentences: present tense (perfect only where the word needs it), main clauses, at most 8 words, everyday topics, invented people with common names.
- Every token carries a gloss (lemma and English). The target word is marked.
- Own sentences and own English: the glossary's example sentences and translations are not copied into the site.
- Verb tables come from code (infinitive + the glossary's er-form, auxiliary and participle, plus a small table of irregular verbs), never from AI.

## 6. Risks

| Risk | Mitigation |
|---|---|
| Wrong German taught confidently | Code checks, a separate review pass per chapter, the reviewer's read; the Day-0 test gates scaling. |
| Licensing of the Klett material | The glossary file stays on the owner's computer (not in the public repo); only the syllabus (which word, which chapter) and grammar facts are used; own sentences and English; "not affiliated" on the site. The owner decided to follow the book; not legal advice. |
| Sessions feel the same | About 1,500 words and two sentences each; random choice each time. |
| Scope creep | The cut order above; the owner wants a small, simple site. |

## 7. Success

Nothing is measured on the site (no analytics, by design). Measured instead: content error rate in reviews (target below 1 in 100), number of learnable words live, test suite green, accessibility 0 serious/0 critical, and the owner's and his friend's own use.
