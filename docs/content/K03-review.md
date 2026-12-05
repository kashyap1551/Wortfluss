# Kapitel 3: review log

Reviewer: a subagent in a fresh context that did not write the sentences (135 words, 270 sentences). It saw only the sentences, English, glosses and word facts. This is the check before the reviewer in chat reads them (PRD §4); it does not replace that read.

Before the review: grammar facts and chapter membership were compared by script with the glossary file on the owner’s computer (articles, plurals, verb forms: no disagreement), and `content:check` passed.

## First pass: every sentence

43 findings: 11 ERROR, 20 STYLE, 12 MINOR.
It reported no wrong German verb form, case, ending or word order. All ERRORs were lemmas or glosses.

| # | Severity | Word, sentence | Sentence as reviewed | Problem | Fix |
| --- | --- | --- | --- | --- | --- |
| 1 | ERROR | Kirche 2 | Sonntags gehen sie in die Kirche. | Lemma "Sonntags" capitalised. | Lemma sonntags. |
| 2 | ERROR | Test 1 | Morgen schreiben wir einen Test. | Lemma "Morgen" is the noun; here "tomorrow". | Lemma morgen. |
| 3 | ERROR | klopfen 1 | Jemand klopft an die Tür. | Lemma capitalised. | Lemma jemand. |
| 4 | ERROR | links 2 | Nach der Brücke gehen wir links. | Lemma capitalised. | Lemma nach. |
| 5 | ERROR | Ziel 2 | Nach zwei Stunden sind wir am Ziel. | Lemma capitalised. | Lemma nach. |
| 6 | ERROR | Star 2 | Alle wollen den Star sehen. | Lemma capitalised. | Lemma alle. |
| 7 | ERROR | Solist 2 | Alle hören dem Solisten zu. | Lemma capitalised. | Lemma alle. |
| 8 | ERROR | Start 2 | Alle Läufer stehen am Start. | Lemma capitalised. | Lemma alle. |
| 9 | ERROR | ähnlich 1 | Die beiden Wörter sind sehr ähnlich. | Lemma "beiden" is an inflected form. | Lemma beide. |
| 10 | ERROR | Park 2 | Wir gehen im Park spazieren. | "spazierengehen" is no current form; two lemmas for one verb. | Both tokens: lemma spazieren gehen. |
| 11 | ERROR | Arm 1 | Mein Arm tut weh. | Gloss of tut was "does". | Gloss "hurts" (also Kapitel 2, Spritze 2). |
| 12 | STYLE | Bauzeit 1 | Die Bauzeit ist drei Jahre. | Unidiomatic German. | "Wie lang ist die Bauzeit?" |
| 13 | STYLE | Bahnhof 2 | Ich hole dich am Bahnhof ab. | "station" also leads to Station. | English: "at the train station". |
| 14 | STYLE | Weg 1 | Der Weg zum Bahnhof ist weit. | "The way is far" is not English. | "Der Weg zum Bahnhof ist kurz." |
| 15 | STYLE | passend 2 | Er findet immer die passenden Worte. | "right, suitable words" is not natural; "right" leads to "richtig". | English: "the fitting words". |
| 16 | STYLE | doppelt 2 | Ich habe das Buch doppelt. | "I have the book twice" is unclear. | "Ich bezahle nicht doppelt." |
| 17 | STYLE | Dank 2 | Herzlichen Dank für die Blumen! | "Warm thanks" is not natural. | English: "Heartfelt thanks". |
| 18 | STYLE | Mitte 2 | Mitte Mai habe ich Urlaub. | "a holiday in mid May" is unnatural. | English: "I have time off in mid-May." |
| 19 | STYLE | Turm 1 | Vom Turm sieht man das Meer. | "one sees" is stilted. | English: "From the tower you see the sea." |
| 20 | STYLE | Mensch 1 | Der Mensch braucht viel Schlaf. | "A person" leads to "Ein Mensch". | "Ein Mensch braucht viel Schlaf." |
| 21 | STYLE | Ort 1 | Der Ort ist klein und ruhig. | "village" leads to "Dorf". | English: "The place". |
| 22 | STYLE | grüezi 2 | In der Schweiz sagt man Grüezi. | "say hello: grüezi" is unnatural. | English: In Switzerland people say “grüezi”. |
| 23 | STYLE | grüß Gott 2 | In Österreich sagt man oft Grüß Gott. | The same. | English with the greeting in quotes. |
| 24 | STYLE | moin 2 | Hier im Norden sagt man Moin. | The same. | English with the greeting in quotes. |
| 25 | STYLE | Lösung 2 | Ich finde keine Lösung. | "I find no solution" is stilted. | "Ich kann keine Lösung finden." |
| 26 | STYLE | Plan 2 | Wir suchen das Museum auf dem Plan. | English needed the progressive. | English: "We are looking for …". |
| 27 | STYLE | Test 1 | Morgen schreiben wir einen Test. | "writing a test" means composing one. | English: "We are taking a test tomorrow." |
| 28 | STYLE | Winter 2 | Im Winter trage ich eine Mütze. | "hat" leads to "Hut". | English: "a woolly hat". |
| 29 | STYLE | Wegbeschreibung 1 | Die Wegbeschreibung ist sehr genau. | Plural "directions" leads to a plural. | English: "The route description". |
| 30 | STYLE | Wegbeschreibung 2 | Er schickt mir eine Wegbeschreibung. | The same. | English: "a route description". |
| 31 | STYLE | Oktober 2 | Das Fest ist im Oktober. | "party" leads to "Party". | English: "The celebration". |
| 32 | MINOR | Stadttour 2 | Wir machen eine Stadttour. | "doing a city tour" is unnatural. | English: "going on a city tour". |
| 33 | MINOR | Besucherin 1 | Die Besucherin kauft eine Karte. | "ticket" leads to "Ticket". | "Die Besucherin kauft ein Ticket." |
| 34 | MINOR | Hafen 1 | Im Hafen liegen große Schiffe. | "There are" leads to "Es gibt". | English: "Big ships are lying in the harbour." |
| 35 | MINOR | Hafen 2 | Der Hafen von Hamburg ist berühmt. | Slightly unnatural English. | English: "The port of Hamburg". |
| 36 | MINOR | lang 1 | Der Weg ist sehr lang. | "The way is very long" is stiff. | English: "The path is very long." |
| 37 | MINOR | Januar 1 | Im Januar liegt oft Schnee. | The English led to "es gibt". | English: "Snow often lies in January." (changed again in the second pass) |
| 38 | MINOR | Mal 2 | Das nächste Mal komme ich mit. | "too" suggests "auch". | English: "Next time I am coming along." |
| 39 | MINOR | Solistin 2 | Heute hat die Solistin Geburtstag. | "(female)" after a possessive is awkward. | English: "The soloist (female) has her birthday today." |
| 40 | MINOR | also 2 | Also gut, ich komme mit. | A filler, not the sense "so, therefore". | "Ich bin krank, also bleibe ich hier." |
| 41 | MINOR | Theater-Festival | Das Theater-Festival ist im Juni. | Usually written Theaterfestival. | Not changed: the course word list writes it with a hyphen, and it is correct. |
| 42 | MINOR | Bauzeit (facts) | plural empty | "Bauzeiten" exists. | Not changed: the course word list gives no plural. |
| 43 | MINOR | Frühling, Herbst (facts) | plural empty | Plurals exist. | Not changed: the course word list gives no plural. |

## Second pass: the changed sentences

39 changed sentences: 1 finding (MINOR). Januar 1, "Snow often lies in January." sounded clipped. English: "Snow often lies on the ground in January." (The reviewer’s own wording; not sent back again.)

## Reviewer's read

2026-12-05, the reviewer (Claude in chat) read all 676 new Kapitel 2 and 3 sentences and the 8 rewritten Kapitel 1 sentences: no German error found. Its one note of style is about a Kapitel 2 sentence ([K02](K02-review.md)).
