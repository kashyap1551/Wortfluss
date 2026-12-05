# Wording

Every English word the site shows. **APPROVED** means approved by the owner (in chat, 2026-12-05). New or changed words start as **DRAFT** until he approves them; the words of the live judge and its privacy page (W-3) were approved in W-4. The owner leaves Wortfluss wording to the reviewer, who approved *Simple past* (W-10). The rows starting with `groq` are Groq's own words, quoted from its page "Your Data in GroqCloud" (`console.groq.com/docs/your-data`, read 2026-12-05): they are shown or dropped, never reworded. The text lives in `src/ui/text.ts`; a unit test fails if this table and that file differ.

| Key | Words | Status |
| --- | --- | --- |
| appName | Wortfluss | APPROVED |
| tagline | Learn German words in real sentences. No account. | APPROVED |
| startLearning | Start learning | APPROVED |
| typingTitle | Learn German by typing | APPROVED |
| typingLine | A minute or two of calm typing: simple German sentences with their English, and a few single words at the end. | DRAFT |
| startTyping | Start typing | APPROVED |
| footer | The word list follows the textbook Netzwerk neu A1 (Klett). Wortfluss is not affiliated with Klett. | APPROVED |
| chooseTitle | How many new words? | APPROVED |
| start | Start | APPROVED |
| loadFailed | The words could not be loaded. Check your connection and reload the page. | DRAFT |
| meetTitle | New word | APPROVED |
| fillTitle | Fill the gap | APPROVED |
| writeTitle | Write the sentence | APPROVED |
| reviewTitle | Review: fill the gap | APPROVED |
| gotIt | Got it | APPROVED |
| check | Check | APPROVED |
| showAnswer | Show answer | APPROVED |
| next | Next | APPROVED |
| correct | Correct. | APPROVED |
| written | Written: | APPROVED |
| notQuite | Not quite. | APPROVED |
| theAnswer | The answer: | APPROVED |
| youWrote | You wrote: | APPROVED |
| comesBack | This one comes back in a moment. | APPROVED |
| tapHint | Tap a word to see what it means. | APPROVED |
| gapLabel | Missing German word | APPROVED |
| firstGapLabel | Missing German word, first part | APPROVED |
| secondGapLabel | Missing German word, second part | APPROVED |
| gapSpoken | blank | APPROVED |
| sentenceWithGap | Sentence with a gap: | APPROVED |
| writeLabel | Your German sentence | APPROVED |
| progressLabel | Session progress | APPROVED |
| umlautsLabel | German letters | APPROVED |
| plural | Plural: | APPROVED |
| noPlural | No plural | APPROVED |
| pluralOnly | Plural only | APPROVED |
| noArticle | Used without an article | APPROVED |
| infinitive | Infinitive: | APPROVED |
| separable | Separable verb: | APPROVED |
| presentTense | Present tense | APPROVED |
| simplePast | Simple past | APPROVED |
| perfect | Perfect: | APPROVED |
| noPerfect | No perfect of its own. For the past, use | DRAFT |
| pastFrom | from | DRAFT |
| secondTry | Needed a second try | APPROVED |
| summaryTitle | Words you learned | APPROVED |
| learnMore | Learn more words | APPROVED |
| home | Home | APPROVED |
| oneMinute | 1 minute | APPROVED |
| twoMinutes | 2 minutes | APPROVED |
| clockHint | The clock starts with your first key. | APPROVED |
| timeLeft | Time left | APPROVED |
| typeLabel | Type the German sentence | APPROVED |
| nextSentence | Next sentence: | APPROVED |
| wordsStart | Last seconds: single words. | DRAFT |
| timesUp | Time’s up | APPROVED |
| typedTitle | Sentences you typed | APPROVED |
| typedNone | No full sentence this time. | APPROVED |
| typedWordsTitle | Words you typed | DRAFT |
| typeAgain | Type again | APPROVED |
| checking | Checking your answer… | APPROVED |
| anotherWay | Correct. That is another right way to say it. | APPROVED |
| suggestedByAi | Suggested by AI: | APPROVED |
| aiUnavailable | The AI check is not available right now, so only the exact sentence counts. | APPROVED |
| aiNotice | Your answer is sent to Groq, an AI service, to be judged. Wortfluss stores nothing. | APPROVED |
| privacyTitle | Privacy | APPROVED |
| privacyWhen | On a “Write the sentence” card, an answer that does not match the course’s sentence is sent to be judged. Nothing you type anywhere else is sent. | APPROVED |
| privacyWhatTitle | What is sent | APPROVED |
| privacyWhat | Three texts: the English sentence, the course’s German sentence and your answer. | APPROVED |
| privacyToTitle | To whom | APPROVED |
| privacyTo | To Groq, an AI service, through Wortfluss’s own server function on Vercel. | APPROVED |
| privacyKeptTitle | What Wortfluss keeps | APPROVED |
| privacyKept | Nothing you type. To hold the daily limits, the server function counts a day’s checks in its memory, under a scrambled code made from your internet address with a random part that is new every day. Wortfluss does not log or save the address or the code. | APPROVED |
| privacyBrowser | Your own browser keeps one number: how many AI checks you used today. | APPROVED |
| privacyHost | Vercel runs the site, so like any host it receives your requests and your internet address, under its own terms. | APPROVED |
| privacyGroqTitle | What Groq says about keeping data | APPROVED |
| privacyGroqSource | Quoted from Groq’s page “Your Data in GroqCloud”, read on 5 December 2026: | APPROVED |
| groqDefault | “By default, Groq does not retain customer data for inference requests.” | APPROVED |
| groqLogs | “We may temporarily log inputs and outputs only when: | APPROVED |
| groqLogsErrors | Troubleshooting errors that degrade platform reliability, or | APPROVED |
| groqLogsAbuse | Investigating suspected abuse (e.g. rate-limit circumvention).” | APPROVED |
| groqDays | “These logs are retained for up to 30 days, unless legally required to retain longer.” | APPROVED |
| groqMetadata | “We collect usage metadata for all users to measure service activity and system performance.” | APPROVED |
| groqMetadataNot | “This metadata does not contain customer inputs or outputs.” | APPROVED |
| groqWhere | “All customer data is retained in Google Cloud Platform (GCP) buckets located in the United States.” | APPROVED |

Also visible, and also APPROVED:

- The page description for search engines and link previews (`index.html`): "Learn German words in real sentences, with no account."
- The message without JavaScript (`index.html`): "Wortfluss needs JavaScript."
- Person labels in the verb table: ich, du, er/sie/es, wir, ihr, sie/Sie.
- The English of words, sentences and glosses in `content/a1/` (checked by the content review, not listed here).
