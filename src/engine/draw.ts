import { shuffle, type Random } from './random.ts';

/** Random words from the whole bank (or, `inOrder`, the first ones given). A word and its partner are never both drawn. */
export function drawWords(bank: readonly { id: string; partner?: string }[], count: number, random: Random, inOrder = false): string[] {
  const chosen: string[] = [];
  const blocked = new Set<string>();
  for (const word of inOrder ? bank : shuffle(bank, random)) {
    if (chosen.length === count) break;
    if (blocked.has(word.id)) continue;
    chosen.push(word.id);
    if (word.partner) blocked.add(word.partner);
  }
  return chosen;
}

/**
 * New words from one chapter, in the chapter's order, leaving out those already met. A word and its partner are not
 * both taken; the partner comes in the next session. A chapter with nothing new left gives random words of itself.
 */
export function drawFromChapter(chapter: readonly { id: string; partner?: string }[], met: ReadonlySet<string>, count: number, random: Random): string[] {
  const fresh = chapter.filter((word) => !met.has(word.id));
  return drawWords(fresh.length ? fresh : chapter, count, random, fresh.length > 0);
}
