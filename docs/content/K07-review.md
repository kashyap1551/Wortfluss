# Kapitel 7: review log

Reviewer: a subagent in a fresh context that did not write the sentences (123 words, 246 sentences). It saw only the sentences, English, glosses and word facts. This is the check before the reviewer in chat reads them (PRD §4); it does not replace that read.

Before the review: grammar facts and chapter membership were compared by script with the glossary file on the owner’s computer, `content:check` passed, and a few sentences that came too close to an example of the book were replaced.

## First pass: every sentence

24 findings: 2 ERROR, 9 STYLE, 13 MINOR (4 of them about word facts).
**Wrong German in a sentence: none.** Both ERRORs are lemmas.

| # | Severity | Word, sentence | Sentence as reviewed | Problem | Fix |
| --- | --- | --- | --- | --- | --- |
| 1 | ERROR | Hausmeister 2 | Fragen Sie bitte den Hausmeister. | Verb token lemma "Frage" (the noun). | Lemma fragen. |
| 2 | ERROR | formulieren 2 | Ich formuliere eine höfliche Bitte. | Noun token lemma "bitte" (the particle). | Lemma Bitte. |
| 3 | STYLE | Arbeitsalltag 1 | Mein Arbeitsalltag beginnt um acht Uhr. | A working life does not start at a clock time. | "Mein Arbeitsalltag ist sehr interessant." |
| 4 | STYLE | doch 2 | Doch, das Eis schmeckt mir. | "I like the ice cream" leads to *mögen*. | English: "Oh yes, the ice cream tastes good to me." |
| 5 | STYLE | Lied 1 | Dieses Lied höre ich oft. | The English leads to subject-first order. | "Ich höre dieses Lied oft." |
| 6 | STYLE | Datei 1 | Ich finde die Datei nicht. | "I do not find the file" is unnatural. | "Ich suche die Datei." |
| 7 | STYLE | offline 2 | Am Sonntag bin ich oft offline. | "Often" with one Sunday is odd. | "Am Abend bin ich oft offline." |
| 8 | STYLE | Kontakt 2 | Im Sportclub finde ich schnell Kontakte. | *Kontakte finden* is unidiomatic. | "Im Sportclub habe ich viele Kontakte." |
| 9 | STYLE | Briefstandard 2 | Im Büro verwenden wir den Briefstandard. | Artificial in both languages. | "Wir lernen den deutschen Briefstandard." |
| 10 | STYLE | Empfänger 2 | Schreiben Sie hier den Empfänger. | One does not write "the recipient". | "Hier steht der Empfänger." |
| 11 | STYLE | neutral 2 | Beim Essen bleiben wir neutral. | Makes little sense. | "In der Diskussion bleiben wir neutral." |
| 12 | MINOR | Blog 1 | Mein Blog ist noch ganz neu. | "quite new" reads as "fairly new". | English: "still brand new". |
| 13 | MINOR | Leben 2 | Sport ist wichtig in meinem Leben. | The adjective is better last. | "Sport ist in meinem Leben wichtig." |
| 14 | MINOR | Automat 2 | Der Automat nimmt keine Karten. | Stiff English. | English: "does not take any cards". |
| 15 | MINOR | Kontakt 1 | Wir haben noch Kontakt. | "We still have contact" is stiff; "in contact" leads to another wording. | Not changed: the English leads to the sentence, and only another article, never another wording, is listed as also right. |
| 16 | MINOR | Absender 2 | Auf dem Brief fehlt der Absender. | Awkward English order. | English: "The sender is missing on the letter." |
| 17 | MINOR | geehrt 2 | Sehr geehrter Herr Wolf, danke für Ihre Mail. | "your mail" reads as post. | English: "your e-mail". (See the second pass.) |
| 18 | MINOR | wohin 2 | Wohin gehen wir heute Abend? | *heute* glossed "today". | Gloss "this (heute Abend: this evening)". |
| 19 | MINOR | Mitglied 1 | Ich bin Mitglied in einem Sportclub. | *in* glossed "in" under "a member of". | Gloss "of". |
| 20 | MINOR | kennenlernen 2 | Hier lerne ich viele Menschen kennen. | The prefix gloss had no meaning. | Gloss "to know (part of kennenlernen)". |
| 21 | MINOR | WLAN (facts) | plural empty | "WLANs" exists. | Not changed: the course word list gives no plural. |
| 22 | MINOR | Netz (facts) | plural empty | "Netze" exists in the sense of a network. | Not changed: the course word list gives no plural, and the sense taught is reception. |
| 23 | MINOR | Erwachsene (facts) | plural Erwachsenen | An adjective noun: right only after *die*. | Not changed: the card always shows the plural after *die*. |
| 24 | MINOR | Briefstandard (facts) | English "letter standard" | Says little to a learner. | The word’s English: "letter standard (rules for writing a letter)". |

One more of the same kind as findings 1 and 2, found by a script over every token afterwards: *doch* 1, "Doch, ich komme heute mit.", had the lemma kommen. Lemma mitkommen.

## Second pass: the changed sentences

20 changed sentences: 1 finding (MINOR). geehrt 2: the English "e-mail" now led to *E-Mail*, so the sentence became "Sehr geehrter Herr Wolf, danke für Ihre E-Mail."

Third pass, that sentence: nothing needs to change.

## Reviewer’s read

2026-12-05: the reviewer read all 802 new sentences of Kapitel 7 to 9 (the 246 of this chapter among them) and the 3 changed ones: no German error found. No change in this chapter.
