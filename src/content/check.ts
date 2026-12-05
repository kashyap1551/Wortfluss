/** The rules every content file must keep (CLAUDE.md, "Content rules"). Pure, so each rule has a test with a planted bad example. */
import { conjugate, irregularForms } from '../grammar/verbs.ts';
import { bare } from './text.ts';
import type { ChapterFile, Sentence, Word } from './types.ts';

export const MAX_WORDS = 8;
export const MAX_FRAME_USERS = 2;

export interface Spelling {
  correct(word: string): boolean;
  /** Names and words the dictionary does not know. */
  allow: ReadonlySet<string>;
}

type Loose = Record<string, unknown>;

const TYPES = ['noun', 'verb', 'adjective-adverb', 'phrase'];
const ARTICLES = ['der', 'die', 'das', 'der/die', 'der/das', 'die/das', null];
const SENTENCE_CHARACTERS = /^[A-Za-zÄÖÜäöüßé ,.!?-]+$/;
const FEMALE_NOTE = /\(female\b/i;
/** A comma before one of these opens a subordinate clause (or looks as if it did). A1 sentences are main clauses only. */
const SUBORDINATE = /,\s*(dass|weil|wenn|ob|welche[mnrs]?|wie|was|wo)(?!\p{L})/iu;
/** The W-words among them: after a short opener they may begin a main clause ("Ja, wo bist du?"). */
const W_WORD = /^(welche[mnrs]?|wie|was|wo)$/;
/** What may stand before such a comma, besides a name. */
const OPENERS = new Set(['entschuldigung', 'hallo', 'ja', 'nein', 'bitte', 'okay', 'tschüs', 'danke']);
const MAX_OPENER_WORDS = 2;
const NAME_GLOSS = /\(name\)/;

const isObject = (v: unknown): v is Loose => typeof v === 'object' && v !== null && !Array.isArray(v);
const isText = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';

/** The sentence with the learned word taken out. */
export function frameOf(sentence: Sentence): string {
  return sentence.tokens
    .map((t, i) => (i === sentence.target || i === sentence.targetPrefix ? '___' : bare(t.text).toLocaleLowerCase('de-DE')))
    .join(' ');
}

/** The text of a sentence as it counts when two are compared: no punctuation, no case. */
export const sentenceKey = (sentence: Sentence): string =>
  sentence.tokens.map((t) => bare(t.text).toLocaleLowerCase('de-DE')).join(' ');

/** True when a word is a present-tense form of the verb named. */
type FiniteForm = (lemma: string, form: string) => boolean;

const lower = (text: string) => bare(text).toLocaleLowerCase('de-DE');

/** Knows the verbs given and those that follow no rule. Of any other it says no, so the main-clause check stays shut. */
function finiteForms(words: readonly Word[]): FiniteForm {
  const known = new Map<string, Set<string>>();
  for (const word of words) {
    if (word.type !== 'verb') continue;
    try {
      // A separable verb is asked about without its prefix, which stands apart.
      known.set(word.lemma, new Set(Object.values(conjugate(word)).map((form) => form.split(' ')[0]!)));
    } catch {
      // The bank check names a verb that cannot be conjugated.
    }
  }
  return (lemma, form) => known.get(lemma)?.has(form) ?? irregularForms(lemma)?.includes(form) ?? false;
}

/** "Entschuldigung, wo ist der Bahnhof?": one or two openers, a comma, a W-word, at once a finite verb, and no further comma. */
function isQuestionAfterOpener(sentence: Sentence, finite: FiniteForm): boolean {
  const { tokens } = sentence;
  const at = tokens.findIndex((t, i) => i > 0 && tokens[i - 1]!.text.endsWith(',') && W_WORD.test(lower(t.text)));
  if (at < 1 || at > MAX_OPENER_WORDS) return false;
  const opens = tokens.slice(0, at).every((t) => OPENERS.has(lower(t.text)) || NAME_GLOSS.test(t.gloss));
  const verb = tokens[at + 1];
  return opens && verb !== undefined && finite(verb.lemma, lower(verb.text)) && !tokens.slice(at).some((t) => t.text.endsWith(','));
}

type Need = (ok: boolean, message: string) => void;

function needing(fail: (message: string) => void) {
  const state = { sound: true };
  const need: Need = (ok, message) => {
    if (!ok) {
      state.sound = false;
      fail(message);
    }
  };
  return { state, need };
}

function sentenceShape(s: unknown, need: Need): void {
  if (!isObject(s) || !Array.isArray(s.tokens) || !s.tokens.every(isObject)) {
    need(false, 'a sentence needs de, en, tokens and target');
    return;
  }
  need(isText(s.de), 'German sentence is missing');
  need(isText(s.en), 'English of a sentence is missing');
  for (const t of s.tokens as Loose[]) {
    need(isText(t.text), 'a token has no text');
    need(isText(t.lemma), `token "${String(t.text)}" has no lemma`);
    need(isText(t.gloss), `token "${String(t.text)}" has no gloss`);
  }
  const inside = (i: unknown) => Number.isInteger(i) && (i as number) >= 0 && (i as number) < (s.tokens as unknown[]).length;
  need(inside(s.target), 'target index is outside the sentence');
  need(s.targetPrefix === undefined || (inside(s.targetPrefix) && s.targetPrefix !== s.target), 'prefix index is wrong');
}

function schema(word: Loose, fail: (message: string) => void): boolean {
  const { state, need } = needing(fail);
  need(isText(word.id) && /^[a-z0-9-]+$/.test(word.id), 'id must be lower-case letters, digits and hyphens');
  need(TYPES.includes(word.type as string), `type must be one of ${TYPES.join(', ')}`);
  need(isText(word.lemma), 'lemma is missing');
  need(isText(word.en), 'English is missing');
  need(word.partner === undefined || isText(word.partner), 'partner must be an id');
  if (word.type === 'noun') {
    need(ARTICLES.includes(word.article as string | null), 'article must be der, die, das, two of them (der/die, der/das, die/das) or null');
    need(word.plural === null || isText(word.plural), 'plural must be the plural form or null');
    need(word.pluralOnly === undefined || typeof word.pluralOnly === 'boolean', 'pluralOnly must be true or false');
  }
  if (word.type === 'verb') {
    need(word.infinitive === word.lemma, 'infinitive must equal the lemma');
    need(word.prefix === null || isText(word.prefix), 'prefix must be the separable prefix or null');
    need(word.auxiliary === 'hat' || word.auxiliary === 'ist', 'auxiliary must be hat or ist');
    need(isText(word.participle), 'participle is missing');
    need(isText(word.erForm), 'er-form is missing');
  }
  need(Array.isArray(word.sentences) && word.sentences.length === 2, 'a word needs exactly two sentences');
  if (!Array.isArray(word.sentences)) return false;
  for (const sentence of word.sentences as unknown[]) sentenceShape(sentence, need);
  return state.sound;
}

function sentenceRules(word: Word, sentence: Sentence, spelling: Spelling, finite: FiniteForm, fail: (message: string) => void): void {
  const at = (message: string) => fail(`"${sentence.de}": ${message}`);
  if (sentence.tokens.map((t) => t.text).join(' ') !== sentence.de) at('the joined tokens do not give the sentence');
  if (sentence.de.trim().split(/\s+/).length > MAX_WORDS) at(`more than ${MAX_WORDS} words`);
  if (!SENTENCE_CHARACTERS.test(sentence.de)) at('a character a beginner cannot type back');
  const english = [sentence.en, ...sentence.tokens.map((t) => t.gloss)];
  if (!FEMALE_NOTE.test(word.en) && english.some((text) => FEMALE_NOTE.test(text))) at('"(female)" in the English, though the word\'s own English has none');
  if (SUBORDINATE.test(sentence.de) && !isQuestionAfterOpener(sentence, finite)) at('a subordinate clause: a comma before a subordinating word');
  if (sentence.tokens[sentence.target]!.lemma !== word.lemma) at(`the target token's lemma is not "${word.lemma}"`);
  if (sentence.targetPrefix !== undefined) {
    const token = sentence.tokens[sentence.targetPrefix]!;
    if (word.type !== 'verb' || token.lemma !== word.lemma || bare(token.text) !== word.prefix) {
      at('the prefix token is not the prefix of this verb');
    }
  } else if (word.type === 'verb' && word.prefix) {
    // Without the index the prefix stands apart unmarked, and Fill would give it away.
    if (!bare(sentence.tokens[sentence.target]!.text).toLocaleLowerCase('de-DE').startsWith(word.prefix)) {
      at('the separated prefix is not marked');
    }
  }
  for (const token of sentence.tokens) spell(bare(token.text), spelling, at);
}

function spell(text: string, spelling: Spelling, fail: (message: string) => void): void {
  const known = (w: string) => spelling.allow.has(w) || spelling.correct(w);
  for (const word of text.split(' ')) {
    if (!known(word) && !(word.includes('-') && word.split('-').every(known))) fail(`spelling: "${word}" is not in the dictionary`);
  }
}

/** The same checks for one sentence made after the build, by the live AI: `taken` holds the keys it must not repeat. */
export function checkFreshSentence(word: Word, sentence: unknown, spelling: Spelling, taken: ReadonlySet<string>): string[] {
  const errors: string[] = [];
  const { state, need } = needing((message) => errors.push(message));
  sentenceShape(sentence, need);
  if (!state.sound) return errors;
  const sound = sentence as Sentence;
  sentenceRules(word, sound, spelling, finiteForms([word]), (message) => errors.push(message));
  if (taken.has(sentenceKey(sound))) errors.push(`"${sound.de}": identical to another sentence`);
  return errors;
}

export function checkBank(files: readonly ChapterFile[], spelling: Spelling): string[] {
  const errors: string[] = [];
  const words: Word[] = [];
  const ids = new Set<string>();
  const lemmas = new Set<string>();
  const sentences = new Set<string>();
  const frames = new Map<string, Set<string>>();
  const everyWord = files.flatMap((file) => (Array.isArray(file.words) ? file.words : []));
  const finite = finiteForms(everyWord.filter((word) => word?.type === 'verb'));

  for (const file of files) {
    if (file.book !== 'A1' || !Number.isInteger(file.chapter) || !Array.isArray(file.words)) {
      errors.push(`chapter ${String(file.chapter)}: needs book, chapter and a list of words`);
      continue;
    }
    for (const word of file.words) {
      const fail = (message: string) => errors.push(`K${file.chapter} ${String(word.id)}: ${message}`);
      if (word.chapter !== file.chapter) fail('chapter does not match the file');
      if (!schema(word as unknown as Loose, fail)) continue;
      words.push(word);
      // Only a female person noun (Partnerin) says "(female)". Code can hold it to die nouns; that it is a person is for the review.
      if (FEMALE_NOTE.test(word.en) && !(word.type === 'noun' && word.article === 'die')) fail('"(female)" in the word\'s English, though it is no die noun');
      if (ids.has(word.id)) fail('id is used twice');
      ids.add(word.id);
      if (lemmas.has(word.lemma)) fail(`lemma "${word.lemma}" is already in the bank`);
      lemmas.add(word.lemma);

      if (word.type === 'verb') {
        try {
          conjugate(word);
        } catch (error) {
          fail((error as Error).message);
        }
        spell(word.participle, spelling, fail);
      }
      if (word.type === 'noun' && word.plural) spell(word.plural, spelling, fail);

      for (const sentence of word.sentences) {
        sentenceRules(word, sentence, spelling, finite, fail);
        const key = sentenceKey(sentence);
        if (sentences.has(key)) fail(`"${sentence.de}": identical to another sentence`);
        sentences.add(key);
        const frame = frameOf(sentence);
        frames.set(frame, (frames.get(frame) ?? new Set()).add(word.id));
      }
    }
  }

  for (const [frame, users] of frames) {
    if (users.size > MAX_FRAME_USERS) errors.push(`frame "${frame}" is used by ${users.size} words: ${[...users].join(', ')}`);
  }
  for (const word of words) {
    if (word.partner === undefined) continue;
    const other = words.find((w) => w.id === word.partner);
    if (!other || other === word || other.partner !== word.id || other.type !== 'noun' || word.type !== 'noun') {
      errors.push(`${word.id}: partner "${word.partner}" must be a noun that names this one back`);
    }
  }
  return errors;
}
