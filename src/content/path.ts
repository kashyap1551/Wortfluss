/** Which words each chapter holds, in order: content/a1-index.json. */
export type Index = Record<string, readonly string[]>;

/** The chapters, as numbers, in order. */
export const chaptersOf = (index: Index): number[] => Object.keys(index).map(Number).sort((a, b) => a - b);

/** The first chapter that still has a word this browser has not met; mixed once there is none. */
export function defaultChapter(index: Index, met: ReadonlySet<string>): number | 'mixed' {
  return chaptersOf(index).find((chapter) => index[String(chapter)]!.some((id) => !met.has(id))) ?? 'mixed';
}

/** The chapter a word is in. */
export function chapterOf(index: Index, id: string): number | undefined {
  return chaptersOf(index).find((chapter) => index[String(chapter)]!.includes(id));
}
