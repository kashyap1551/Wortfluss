import { shuffle, type Random } from './random.ts';

/** Random words from the whole bank. A word and its partner are never both drawn. */
export function drawWords(bank: readonly { id: string; partner?: string }[], count: number, random: Random): string[] {
  const chosen: string[] = [];
  const blocked = new Set<string>();
  for (const word of shuffle(bank, random)) {
    if (chosen.length === count) break;
    if (blocked.has(word.id)) continue;
    chosen.push(word.id);
    if (word.partner) blocked.add(word.partner);
  }
  return chosen;
}
