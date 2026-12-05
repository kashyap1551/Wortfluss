import type { Token, Word } from './types.ts';

/** A token's text without the punctuation around it. */
export const bare = (text: string): string => text.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');

/** The word a gap asks for: the token without the punctuation around it, but with the last point of an abbreviation (k.o.). */
export const answerOf = (token: Token): string => {
  const word = bare(token.text);
  return token.lemma === `${word}.` ? token.lemma : word;
};

/** A token's text in three: what stands before the word, the word (which the highlighter marks), and what stands after. */
export const around = (token: Token): [before: string, word: string, after: string] => {
  const word = answerOf(token);
  const at = token.text.indexOf(word);
  return [token.text.slice(0, at), word, token.text.slice(at + word.length)];
};

/** The word with its article or its sich, as a dictionary would head it. */
export function headword(word: Word): string {
  if (word.type === 'noun' && word.article) return `${word.article} ${word.lemma}`;
  return word.type === 'verb' && word.reflexive ? `sich ${word.lemma}` : word.lemma;
}
