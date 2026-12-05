# Kapitel 1: review log

Reviewer: a subagent in a fresh context that did not write the sentences (153 words, 306 sentences). It saw only the sentences, English, glosses and word facts. This is the check before the reviewer in chat reads them (PRD §4); it does not replace that read.

## First pass: every sentence

40 findings: 3 ERROR, 22 STYLE, 15 MINOR. It reported **no error in the German itself**; the three ERRORs were in English or glosses. All 40 were acted on.

| # | Severity | Word, sentence | Sentence as reviewed | Problem | Fix |
| --- | --- | --- | --- | --- | --- |
| 1 | ERROR | mitlesen 2 | Die Schüler lesen den Text mit. | The English was not English ("read the text along"). | English: "The pupils read along with the text." |
| 2 | ERROR | bitte 2 | Bitte kommen Sie herein! | Separable verb hereinkommen glossed as kommen plus herein. | Both tokens now carry the lemma hereinkommen. |
| 3 | ERROR | verabschieden 2 | Ich verabschiede mich jetzt. | English was future; reflexive use did not match the headword. | New sentence: "Er verabschiedet seine Freunde am Bahnhof." |
| 4 | MINOR | sein 1, 2 | Ich bin heute sehr müde. / Meine Eltern sind im Garten. | bin and sind glossed "to be". | Glosses "am", "are". |
| 5 | STYLE | siebzehn 2 | Der Film beginnt um siebzehn Uhr. | "at seventeen hundred" is hard to decode. | English: "at 17:00". |
| 6 | STYLE | wort 1 | Das Wort ist neu für mich. | "This word" leads to "Dieses Wort". | English: "The word is new to me." |
| 7 | STYLE | bekannt 2 | Die Straße ist in Hamburg bekannt. | "This street" misleads; German a little flat. | New sentence: "Die Straße ist in ganz Hamburg bekannt." |
| 8 | STYLE | situation 2 | In der Situation brauche ich Hilfe. | English "this" leads to "dieser", also more natural. | New sentence: "In dieser Situation brauche ich Hilfe." |
| 9 | STYLE | woher 1 | Woher kommt der Käse? | "this cheese" leads to "dieser". | English: "the cheese". |
| 10 | STYLE | e-mail-adresse 2 | Die E-Mail-Adresse ist leider falsch. | "this email address" leads to "diese". | English: "the email address". |
| 11 | STYLE | heissen 1 | Ich heiße Lena und wohne hier. | "My name is" avoids the target verb. | English: "I am called Lena and I live here." |
| 12 | STYLE | eins 1 | Es ist schon eins. | "one o’clock" also leads to "ein Uhr". | English: "It is already one. (the time)" |
| 13 | STYLE | griechenland 1 | Wir machen Urlaub in Griechenland. | "We are on holiday" leads to "Wir sind im Urlaub". | English: "We are taking a holiday in Greece." |
| 14 | STYLE | fragen 2 | Die Touristin fragt nach dem Weg. | English hid that the tourist is female. | English: "The tourist (female)". |
| 15 | STYLE | notieren 2 | Die Lehrerin notiert die neuen Wörter. | English hid that the teacher is female. | English: "The teacher (female)"; the same in frau 2. |
| 16 | STYLE | kranke 1, word | Der Kranke bleibt heute im Bett. | "sick man" suggests "der kranke Mann"; the word declines like an adjective. | English says "(one noun)"; the word’s English notes "changes like an adjective: ein Kranker". |
| 17 | STYLE | kranke 2 | Die Kranke trinkt warmen Tee. | "sick woman" suggests "die kranke Frau"; the plural is the common use. | New sentence: "Die Kranken trinken warmen Tee." |
| 18 | STYLE | 10 sentences with Sie / Ihr (englisch 1, nachname 1, vorname 2, laut 2, langsam 2, mitsprechen 2, buchstabieren 1, noch-einmal 1, land 1, guten-abend 2; also bitte 2) | Sprechen Sie Englisch? and the others | English "you" did not show that Sie is meant. | "(formal)" added to each English. |
| 19 | STYLE | wie 1 | Wie schreibt man das? | "How do you write that?" leads to "schreibst du". | English: "How does one write that?" |
| 20 | STYLE | hoeren 2 | Hörst du mich gut? | "Can you hear me" leads to "Kannst du". | English: "Do you hear me well?" |
| 21 | STYLE | sehr 2 | Das Buch gefällt mir sehr. | gefallen cannot be recovered from "I like". | New sentence: "Ich mag das Buch sehr." |
| 22 | STYLE | vier 2 | Wir sind zu Hause vier Personen. | Stilted word order. | New sentence: "Zu Hause sind wir vier Personen." |
| 23 | STYLE | entschuldigung 2 | Deine Entschuldigung ist sehr nett. | Calling an apology "nett" is odd. | New sentence: "Danke für deine Entschuldigung." |
| 24 | STYLE | englisch 2 | Der Film ist heute auf Englisch. | "in English today" is odd. | New sentence: "Der Film ist auf Englisch." |
| 25 | STYLE | mexiko 2 | Mexiko liegt südlich der USA. | südlich with the genitive is above A1. | New sentence: "Mexiko liegt südlich von den USA." |
| 26 | STYLE | bis-bald 2 | Bis bald und viele Grüße! | "best wishes" suggests "alles Gute". | English: "many greetings". |
| 27 | MINOR | nachname 2 | Mein Nachname ist schwer zu schreiben. | zu + infinitive is above early A1. | New sentence: "Mein Nachname ist ziemlich lang." |
| 28 | MINOR | ganz 2 | Der Weg ist ganz einfach. | "The way is quite easy" is unnatural. | English: "The route is quite easy." |
| 29 | MINOR | vorstellen 1 | Ich stelle meine Freundin vor. | "I introduce my girlfriend." is unnatural. | English: "I am introducing my girlfriend." |
| 30 | MINOR | verstehen 2 | Meine Oma versteht kein Englisch. | "understands no English" is stilted. | English: "does not understand any English." |
| 31 | MINOR | telefon 1 | Das Telefon klingelt schon wieder. | "ringing again already" is unnatural. | English: "ringing yet again." |
| 32 | MINOR | danke 2 | Mir geht es gut, danke. | Gloss "for me" does not explain the idiom. | Gloss: "me (es geht mir gut = I am fine)". |
| 33 | MINOR | autobahn 2, brasilien 1, oesterreich 2, spanien 1 | Wir fahren … nach Berlin. and the others | nach glossed "to, after". | Gloss "to". |
| 34 | MINOR | zahl 1, land 1 | Welche Zahl … / Aus welchem Land … | Lemma given as welche. | Lemma welcher. |
| 35 | MINOR | spanien 2 | In Spanien isst man spät zu Abend. | The idiom zu Abend essen was not clear from the glosses. | All three tokens name the idiom. |
| 36 | MINOR | zahl 1 | Welche Zahl steht auf dem Zettel? | "note" is ambiguous. | English and gloss: "slip of paper". |
| 37 | MINOR | unterstrich 2 | Der Unterstrich fehlt in deiner Adresse. | An underscore belongs to an email address. | New sentence: "… in deiner E-Mail-Adresse." |
| 38 | MINOR | elf 1 | Im Team spielen elf Personen. | A native speaker would not say Personen play. | New sentence: "Im Team sind elf Personen." |
| 39 | MINOR | auf-wiedersehen 2 | Wir sagen höflich auf Wiedersehen. | Calling your own goodbye polite is odd. | New sentence: "Die Kinder sagen höflich auf Wiedersehen." |
| 40 | MINOR | zehn 1 | Der Fußweg dauert nur zehn Minuten. | "The walk" does not lead to Fußweg. | English and gloss name the "way on foot" (adjusted again in the third pass). |

## Second pass: the 13 changed German sentences

No findings.

## Third pass: the changed English and glosses

2 findings, both fixed. (The final wording of these two fixes was not sent back again.)

| # | Severity | Word, sentence | Sentence as reviewed | Problem | Fix |
| --- | --- | --- | --- | --- | --- |
| 41 | MINOR | telefon 1 | Das Telefon klingelt schon wieder. | New English "yet again" did not match the gloss of schon. | Gloss: "already (schon wieder = yet again)". |
| 42 | MINOR | zehn 1 | Der Fußweg dauert nur zehn Minuten. | "The way on foot takes …" is awkward. | English: "The walk (the way on foot) takes only ten minutes." |

## The reviewer's read (round W-2, 2026-12-05)

306 sentences read: no German error found. English changed:

| German | New English |
| --- | --- |
| Der Kranke bleibt heute im Bett. | The sick man is staying in bed today. |
| Die Kranken trinken warmen Tee. | The sick people are drinking warm tea. |
| Der Fußweg dauert nur zehn Minuten. | The walk takes only ten minutes. |
| Wie schreibt man das? | How do you write that? |

## Round W-5: the new bank rules, run over Kapitel 1

The two new code checks found 8 sentences: 7 with "(female)" on a word that is no female person noun, 1 with a comma before "wo".

| Word, sentence | Found | Before | After |
| --- | --- | --- | --- |
| Entschuldigung 1 | comma before "wo" | Entschuldigung, wo ist der Bahnhof? / Excuse me, where is the station? | Entschuldigung, ist das der Bahnhof? / Excuse me, is that the station? |
| Frau 2 | "(female)" | Die Frau dort ist meine Lehrerin. / The woman over there is my teacher (female). | Die Frau dort heißt Anna. / The woman over there is called Anna. |
| notieren 2 | "(female)" | Die Lehrerin notiert die neuen Wörter. / The teacher (female) notes down the new words. | Frau Berger notiert die neuen Wörter. / Mrs Berger notes down the new words. |
| vorstellen 1 | "(female)" in a gloss | Ich stelle meine Freundin vor. / I am introducing my girlfriend. | Ich stelle meine Eltern vor. / I am introducing my parents. |
| sechzehn 1 | "(female)" in a gloss | Meine Cousine wird morgen sechzehn. / My cousin turns sixteen tomorrow. | Meine Schwester wird morgen sechzehn. / My sister turns sixteen tomorrow. |
| fragen 2 | "(female)" | Die Touristin fragt nach dem Weg. / The tourist (female) asks the way. | Die Frau fragt nach dem Weg. / The woman is asking the way. |
| schreiben 1 | "(female)" | Ich schreibe meiner Freundin eine Karte. / I am writing my friend (female) a card. | Ich schreibe meiner Oma eine Karte. / I am writing my grandma a card. |
| Japan 1 | "(female)" | Meine Kollegin kommt aus Japan. / My colleague (female) comes from Japan. | Meine Tante kommt aus Japan. / My aunt comes from Japan. |

The changed sentences went to the subagent that reviewed Kapitel 2: 1 STYLE finding (fragen 2, the English first written, "The woman asks about the way."), fixed; the second pass had no findings.

## W-6: one sentence put back

The comma rule now lets a direct question follow a short opener, so *Entschuldigung* 1 is again "Entschuldigung, wo ist der Bahnhof?" / "Excuse me, where is the station?". Read again with Kapitel 4: no finding.
