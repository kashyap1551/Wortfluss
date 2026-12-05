# Kapitel 6: review log

Reviewer: a subagent in a fresh context that did not write the sentences (122 words, 244 sentences). It saw only the sentences, English, glosses and word facts. This is the check before the reviewer in chat reads them (PRD §4); it does not replace that read.

Before the review: grammar facts and chapter membership were compared by script with the glossary file on the owner’s computer (articles, plurals, verb forms: no disagreement), `content:check` passed, and a few sentences that came too close to an example of the book were replaced.

## First pass: every sentence

25 findings: 4 ERROR, 10 STYLE, 11 MINOR.
**Wrong German in a sentence: none.** The ERRORs are lemmas and glosses.

| # | Severity | Word, sentence | Sentence as reviewed | Problem | Fix |
| --- | --- | --- | --- | --- | --- |
| 1 | ERROR | Picknick 2 | Für das Picknick bringe ich Obst mit. | Verb token lemma "bringen". | Lemma mitbringen. |
| 2 | ERROR | Trinkgeld 2 | Ich lasse zwei Euro Trinkgeld da. | Verb token lemma "lassen". | Lemma dalassen. |
| 3 | ERROR | typisch 1 | Das ist ein typisches Essen aus Bayern. | *Das* glossed "the". | Gloss "that". |
| 4 | ERROR | Besuch 2, Beisl 2, Kaffeehaus 2 | e.g. In Wien gibt es viele Kaffeehäuser. | *Wien* not glossed "Vienna". | Cities glossed by their English name (all three new chapters). |
| 5 | STYLE | einladen 2 | Anna lädt alle Freunde ein. | English had "her". | "Anna lädt alle ihre Freunde ein." |
| 6 | STYLE | einladen 1 | Ich lade dich zum Essen ein. | "dinner" leads to *Abendessen*. | "for a meal". |
| 7 | STYLE | Regen 2 | Bei Regen bleiben wir drinnen. | "When it rains" leads to *wenn*. | "In case of rain". |
| 8 | STYLE | Konzertbeginn 2 | Vor Konzertbeginn trinken wir etwas. | English led to *bevor*. | "Before the start of the concert". |
| 9–10 | STYLE | Beisl 1–2, Beiz 1–2 | Die Beiz ist heute zu. | "Austrian pub", "Swiss pub" lead to an adjective. | "pub (Austrian word)", "pub (Swiss word)". |
| 11 | STYLE | Mail 2 | Hast du meine Mail? | English led to *bekommen*. | "Liest du meine Mail?" |
| 12 | STYLE | aufhören 2 | Wann hörst du heute auf? | "finish" leads elsewhere. | "When do you stop today?" |
| 13 | STYLE | Aktivität 1 | Welche Aktivität gefällt dir? | "like" leads to *magst*. | "appeals to you". |
| 14 | STYLE | Lust 2 | Ich habe heute keine Lust zu kochen. | Infinitive clause above the level. | "Ich habe heute keine Lust auf Pizza." |
| 15 | MINOR | klar 1 | Na klar, ich helfe dir. | *Na* not shown in English. | "Well, of course …". |
| 16 | MINOR | wieder 1 | Morgen komme ich wieder. | Reads as *wiederkommen*. | "Morgen spielen wir wieder Tennis." |
| 17 | MINOR | Salami 1 | | Gloss of *kommt*. | "comes". |
| 18 | MINOR | Lust 1 | | Gloss of *Lust*. | "desire (Lust haben: to feel like)". |
| 19 | MINOR | mitmachen 2 | | Gloss of the prefix. | "in (part of mitmachen)". |
| 20 | MINOR | Lokal 2 | Kennst du ein gutes Lokal? | "place to eat" not in the word English. | Word English widened; sentence kept. |
| 21 | MINOR | verboten 1–2 | Rauchen ist hier verboten. | Noun lemmas written small here, capital elsewhere. | Lemmas Rauchen, Parken (and Tanzen). |
| 22 | MINOR | Betreff 2, Eis 2, ordnen 2 | | Lemma "sie" for formal *Sie*. | Lemma Sie (all three new chapters). |
| 23 | MINOR | Trinkgeld 2 | | Hyphen missing in the English. | "two-euro tip". |
| 24 | MINOR | Beisl (facts) | plural Beisl | *Beisln* is also usual. | **Not changed:** the course word list gives both. |
| 25 | MINOR | Ereignis 2 | Das Ereignis steht in der Zeitung. | Slightly unnatural. | "Die Zeitung berichtet über das Ereignis." |

## Second pass: the changed sentences

31 changed sentences (5 with new German): no findings.

## Reviewer’s read

2026-12-05, the reviewer (Claude in chat) read all 846 new sentences of Kapitel 4 to 6 and the 3 others (*Entschuldigung*, *Café* twice), including the two Kapitel 4 fixes the second pass did not see again: no German error found. One small change in this chapter, made in W-7: “In der Nacht schlafe ich gut.” has the English “I sleep well at night.”
