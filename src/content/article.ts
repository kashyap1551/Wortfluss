/** What the article chip of a noun shows. */
import type { Noun } from './types.ts';

export type ChipColour = 'der' | 'die' | 'das' | 'plural';

export interface Chip {
  article: 'der' | 'die' | 'das';
  colour: ChipColour;
}

/** "die" before a plural. */
export const pluralChip: Chip = { article: 'die', colour: 'plural' };

/** One half, two for a noun said with either, none for a noun without an article. */
export function chipsOf(noun: Pick<Noun, 'article' | 'pluralOnly'>): Chip[] {
  if (!noun.article) return [];
  if (noun.pluralOnly) return [pluralChip];
  return (noun.article.split('/') as Chip['article'][]).map((article) => ({ article, colour: article }));
}
