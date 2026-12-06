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
 * New words from one chapter, leaving out those already met, in `order` (the ids of the chapter, the most used first;
 * a word it does not name comes last, and equals keep the chapter's order). A word and its partner are not both
 * taken; the partner comes in the next session. A chapter with nothing new left gives random words of itself.
 */
export function drawFromChapter(
  chapter: readonly { id: string; partner?: string }[],
  met: ReadonlySet<string>,
  count: number,
  random: Random,
  order: readonly string[] = [],
): string[] {
  const place = new Map(order.map((id, n) => [id, n]));
  const first = (id: string) => place.get(id) ?? order.length;
  const fresh = chapter.filter((word) => !met.has(word.id)).sort((a, b) => first(a.id) - first(b.id));
  return drawWords(fresh.length ? fresh : chapter, count, random, fresh.length > 0);
}
