# Kapitel 8: review log

Reviewer: a subagent in a fresh context that did not write the sentences (157 words, 314 sentences). It saw only the sentences, English, glosses and word facts. This is the check before the reviewer in chat reads them (PRD §4); it does not replace that read.

Before the review: grammar facts and chapter membership were compared by script with the glossary file on the owner’s computer, `content:check` passed, and a few sentences that came too close to an example of the book were replaced.

## First pass: every sentence

26 findings: 4 ERROR, 11 STYLE, 11 MINOR.
**Wrong German in a sentence: none.** Three ERRORs are lemmas, one is about a noun’s plural.

| # | Severity | Word, sentence | Sentence as reviewed | Problem | Fix |
| --- | --- | --- | --- | --- | --- |
| 1 | ERROR | sicher 2 | Ich komme morgen sicher mit. | Verb token lemma "kommen". | Lemma mitkommen. |
| 2 | ERROR | Auge 2 | Ich mache die Augen zu. | Verb token lemma "machen". | Lemma zumachen. |
| 3 | ERROR | Doktorin 2 | Unsere Doktorin hat heute frei. | The two halves of one verb had two lemmas. | Both: freihaben. |
| 4 | ERROR | Gewicht (facts) | plural empty | "Gewichte" exists. | Not changed: the course word list teaches the singular only. |
| 5 | STYLE | schaffen 1 and 2 | Ich schaffe die Übung allein. | "can manage" leads to *kann … schaffen*. | English without "can": "I manage …", "Will you manage …?" |
| 6 | STYLE | riechen 2 | Riechst du den Kaffee? | The same. | English: "Do you smell the coffee?" |
| 7 | STYLE | Freizeit 2 | Er hat nur wenig Freizeit. | "only little" is unidiomatic. | English: "He only has a little free time." |
| 8 | STYLE | rausgehen 2 | Gehst du bei Regen raus? | "in rain" is unnatural. | English: "in rainy weather". |
| 9 | STYLE | Aufforderung 2 | Das ist eine höfliche Aufforderung. | "request" leads to *Bitte*. | English: "a polite prompt". |
| 10 | STYLE | Kopf 2 | Die Mütze ist warm für den Kopf. | Unnatural. | "Die Mütze hält meinen Kopf warm." |
| 11 | STYLE | Salbe 1 | Die Salbe hilft sehr gut. | "helps very well" is unnatural. | English: "works very well". |
| 12 | STYLE | Doktorin 1 | Die Doktorin untersucht den Patienten. | The English also leads to *Ärztin*. | Not changed: English alone cannot tell the two apart; another word is never listed as also right, so such an answer goes to the judge. |
| 13 | STYLE | Schmerz 2 | Haben Sie noch Schmerzen? | "have pains" is unnatural. | English: "Are you still in pain? (formal)" |
| 14 | STYLE | erlaubt sein 1 | Im Hotel sollen Hunde erlaubt sein. | Hearsay *sollen*, hard at A1. | "Fragen müssen immer erlaubt sein." |
| 15 | STYLE | Deutsche 1 | Das Deutsche hat viele lange Wörter. | The English also leads to *die deutsche Sprache*. | Not changed, for the same reason as finding 12. |
| 16 | MINOR | sportlich 2 | Er trägt eine sportliche Hose. | The English could lead to a plural. | English: "a pair of sporty trousers". |
| 17 | MINOR | Hals 2, Nase 1 | Mein Hals ist ganz rot. | "quite red" reads as "fairly red". | English: "all red". |
| 18 | MINOR | dürfen 2 | Die Kinder dürfen lange spielen. | Gloss "late, long". | Gloss "for a long time". |
| 19 | MINOR | abwechseln 1 | Beim Kochen wechseln wir uns ab. | Stiff English. | "We take turns with the cooking." |
| 20 | MINOR | dazugehören 1 and 2 | Pausen gehören beim Sport dazu. | *beim* glossed "of". | Gloss "with". |
| 21 | MINOR | Notarzt 1 | Schnell, wir brauchen einen Notarzt! | As a call, English says "Quick". | English: "Quick, …". |
| 22 | MINOR | Erste 1 | Im Kurs bin ich immer die Erste. | Stiff English. | "I am always the first one in the course." |
| 23 | MINOR | Erste 2 | Die Ersten kommen schon um sieben. | Stiff English. | "The first ones are already coming at seven." |
| 24 | MINOR | hinlegen 1 | Ich lege mich kurz hin. | Slightly odd English. | "I am lying down for a moment." |
| 25 | MINOR | Erlaubnis 1 | Meine Eltern geben mir die Erlaubnis. | "permission" without article hides the German one. | "Meine Eltern geben mir ihre Erlaubnis." |
| 26 | MINOR | Experiment 1, mindestens 2 | Das Experiment dauert eine Woche. | *eine* glossed "a" under "one". | Gloss "one". |

## Second pass: the changed sentences

27 changed sentences, 3 of them in German: no finding.

## Reviewer’s read

2026-12-05: the reviewer read all 802 new sentences of Kapitel 7 to 9 (the 314 of this chapter among them) and the 3 changed ones: no German error found. Three changes of English: *Aufforderung* is “request” in both sentences (“The request is written on the slip of paper.”, “That is a polite request.”); *dazugehören* reads “Breaks are part of sport.” and “Mistakes are part of learning.”; *Schlaftablette* 1 reads “I do not take sleeping pills.”
