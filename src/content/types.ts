/** One word of a sentence. `text` keeps its punctuation, so the texts joined by one space give the sentence. */
export interface Token {
  text: string;
  lemma: string;
  gloss: string;
}

export interface Sentence {
  de: string;
  en: string;
  tokens: Token[];
  /** Index of the token that holds the word being learned. */
  target: number;
  /** Separable verbs only, when the prefix stands apart: its token index ("Ich stehe um sechs auf."). */
  targetPrefix?: number;
}

/** Two articles with a stroke: a person of either sex (der/die Kranke), or a thing both are said of (der/das Joghurt). */
export type Article = 'der' | 'die' | 'das' | 'der/die' | 'der/das' | 'die/das';

interface BaseWord {
  /** Unique in the whole bank. */
  id: string;
  chapter: number;
  lemma: string;
  /** Our own English, never the glossary's. */
  en: string;
  /** The id of the masculine/feminine counterpart. Both sides name each other. */
  partner?: string;
  /** Exactly two. */
  sentences: Sentence[];
}

export interface Noun extends BaseWord {
  type: 'noun';
  /** null for names used without an article (most countries, languages). */
  article: Article | null;
  /** The plural form itself ("Autobahnen"); null when there is none in use. */
  plural: string | null;
  /** For nouns that exist only in the plural (die USA). */
  pluralOnly?: boolean;
}

export interface Verb extends BaseWord {
  type: 'verb';
  infinitive: string;
  /** Separable prefix ("auf" in aufstehen), else null. */
  prefix: string | null;
  auxiliary: 'hat' | 'ist';
  participle: string;
  /** Third person singular, with a separated prefix at the end ("stellt vor"). */
  erForm: string;
}

export interface PlainWord extends BaseWord {
  type: 'adjective-adverb' | 'phrase';
}

export type Word = Noun | Verb | PlainWord;

export interface ChapterFile {
  book: 'A1';
  chapter: number;
  words: Word[];
}
