import type { Token } from './types.ts';

/** A token's text without the punctuation around it. */
export const bare = (text: string): string => text.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');

/** The word a gap asks for: the token without the punctuation around it, but with the last point of an abbreviation (k.o.). */
export const answerOf = (token: Token): string => {
  const word = bare(token.text);
  return token.lemma === `${word}.` ? token.lemma : word;
};
