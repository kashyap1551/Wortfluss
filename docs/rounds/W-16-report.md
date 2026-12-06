# W-16 report: hear it, keep it, come back

Written for the reviewer. Branch `w-16-keep`, not merged. No AI call, no paid service, no account. `npm run verify` and `npm run e2e` are green (numbers at the end).

## Parts done

| Part | Done | Notes |
| --- | --- | --- |
| A Records | yes | Pull request #12 merged (`f095fe53870cf3a8cc3a08a0ae3bd7d29629caaa`) in DECISIONS and HANDOFF. The typing line, *Last seconds: single words.* and *Words you typed* are APPROVED in WORDING.md. |
| B Listen | yes | Device voice only (`localService`), de-DE first, rate 0.9, `voiceschanged` followed. Buttons on a new word's card, on a test card after the answer, in the word popover, on each summary tile. The switch *Read new sentences aloud* (off by default, kept). No voice: no button, no switch, and a line on the privacy page. |
| C Progress | yes | One key, `wortfluss.progress`, version 1. Boxes 1 to 5, due after 1, 3, 7, 14, 30 days. *Review {n} words* on the home page, a review has no New word card and uses both sentences. *Forget my progress* on the privacy page with the question in the page. Broken, missing and old stores handled; the note *Progress can’t be saved in this browser.* is shown once. |
| D Chapter path | yes | *From* list; default is the first chapter with words not yet met; chapter order; a chapter fetches only its own file; Mixed unchanged. |
| E Almost | yes | Fill, and Write against the course's sentence. The lenient rules run first. The slip is marked. A typo that is another word of the bank stays *Not quite*. |
| F Goal and streak | yes | *Today: n of 10*, days in a row, *{n} words to review tomorrow* on the end screen. |
| G Typing with my words | yes | From 20 words met: *My words* (default) or *All words*. |
| H Finish | yes | README pictures taken again (see below), DECISIONS, HANDOFF, primer, WORDING (all new words DRAFT). |

Nothing was cut.

## New content files

`content/a1-index.json` (which words each chapter holds, to find the next chapter without fetching it) and `content/a1-forms.json` (every word of the bank in lower case, to tell a slip from another word) are made by `npm run content:index` from the chapter files. A unit test fails when they are out of date. The first is fetched on the choice page and for a review (15 kB, 7 kB compressed), the second only when a slip is seen (39 kB, 12 kB compressed). The first page's script went from 31 kB to 43 kB (17 kB compressed).

## Tests

Unit (480 passed, from 415):
- `progress.test.ts`: each box move; the due dates across a month, a year end and a leap day; a stand-in clock; the streak across midnight, after a missed day, and in two time zones (Auckland and Los Angeles for the same instant); a clock change; a broken, missing, full or throwing store; an old or other version; bad entries dropped.
- `almost.test.ts`: Buter, Buttter, Btuter, a wrong letter, 3-letter words (no almost), two letters off, a space or mark as the difference, a typo that is another bank word, a slip inside a sentence, a phrase gap.
- `speaker.test.ts`: only local German voices, de-DE first, `de_AT` written with an underscore, no button without one, late voices, rate 0.9.
- `session.test.ts` (reviews: no Meet card, Fill/Fill/Write, at most 3 open, `onDone` with `clean`), `draw.test.ts` (a chapter in order, partner, nothing new left, Mixed unchanged), `content-index.test.ts` (files up to date; the default chapter moves on when a chapter is done; Mixed when all are).

Browser (96 passed in all: the 26 old tests, adjusted to choose Mixed where they depend on a seed, and `e2e/keep.spec.ts`, 22 new tests, each on desktop and 375 px phone; axe on every new screen, light and dark): the Listen button on every place named, reached by keyboard, with a stand-in voice; no button and no switch without a local German voice; a voice that arrives late; the switch kept and reading a new word but never a test; what is kept (and that nothing typed is); the next day's review with a fake clock, both sentences, boxes moved; a missed day; only the due words' chapters fetched; an old-version store; a browser with no storage; *Forget* in the page (no browser dialog); the default chapter, moving on, and Mixed; Fill and Write *Almost!* (the judge is not asked); *My words*. `e2e/helpers.ts` now holds what both spec files share.

## Every new or changed sentence (all DRAFT in WORDING.md)

| Where | Words |
| --- | --- |
| Home | *Review {n} words*; *Review 1 word*; *Today: {n} of 10*; *{n} days in a row*; *1 day in a row*; *Progress can’t be saved in this browser.* |
| Choice | *From*; *Kapitel* (before the number); *Mixed, all chapters*; *Read new sentences aloud* |
| Cards | *Listen to the sentence*; *Listen to the word* (on a summary tile: *Listen to the word: der Tisch*); *Almost!* |
| Summary | *{n} words to review tomorrow*; *1 word to review tomorrow* |
| Typing | *Sentences from*; *My words*; *All words* |
| Privacy | *Your progress (which words you met and when they are due) is kept only in this browser. Forget it here at any time.* (the round's own); *Forget my progress*; *Forget which words you met and when they are due? This cannot be undone.*; *Yes, forget it*; *No, keep it*; *Your progress is forgotten.*; *Listening uses a German voice that is already on your own device, so nothing is sent anywhere. If your device has none, there is no Listen button.* |
| Changed | *For the AI checks, your own browser keeps one number: how many you used today.* (was *Your own browser keeps one number: how many AI checks you used today.*, which is no longer the whole truth) |

PRD: the FAQ line *Wortfluss saves nothing* now says progress stays in the browser, and *remembering seen words in the browser* is gone from *Later*. Primer and README say the same.

## Questions for the reviewer

1. **Almost and the box.** The round says the word comes back "and the review box does not move up". I treated an *Almost* as a wrong answer in every way, so the box goes back to 1. If you meant it to stay where it is, it is a small change.
2. **One box move per word per session**, at the end of its three tests (up if none was wrong, else back to 1), not per card. Per card a new word would be in box 4 after one session.
3. **A review takes at most the 20 words longest due**, and the button says that number. A longer wait is reviewed in more than one go.
4. **The streak** shows from the first day (*1 day in a row*) and not at all after a missed day. *Today* shows the real count, so *12 of 10* is possible.
5. **A Write slip is not sent to the judge.** It saves a call and a typo is not a question of meaning, but it also means the judge never sees a typo it might have forgiven.
6. **Chrome's network voices ("Google Deutsch") are not used**, as they are not `localService`. A learner on a machine with no local German voice sees no Listen button at all. On this Mac the headless browser has one, so the README pictures now show the button.
7. **The switch looks like a checkbox** (it is one, with the role *switch*). A drawn switch would be more work and no more accessible.
8. **A chapter with nothing new left**, chosen by hand, gives random words of itself. With fewer new words left than asked, the session is shorter.
9. **Not checked on a real phone or in Safari:** voices and `localService` may differ there.
10. The apostrophe in *Progress can’t be saved in this browser.* is the typographic one, as elsewhere on the site.
