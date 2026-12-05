/**
 * The sentences the judge may be asked about: those of the chapter files the site is built from, and no others.
 * The files are imported, so Vercel's build puts them into the function. One import for each chapter (a test checks that none is missing).
 */
import k01 from '../../content/a1/k01.json' with { type: 'json' };
import k02 from '../../content/a1/k02.json' with { type: 'json' };
import k03 from '../../content/a1/k03.json' with { type: 'json' };
import k04 from '../../content/a1/k04.json' with { type: 'json' };
import k05 from '../../content/a1/k05.json' with { type: 'json' };
import k06 from '../../content/a1/k06.json' with { type: 'json' };
import k07 from '../../content/a1/k07.json' with { type: 'json' };
import k08 from '../../content/a1/k08.json' with { type: 'json' };
import k09 from '../../content/a1/k09.json' with { type: 'json' };
import k10 from '../../content/a1/k10.json' with { type: 'json' };
import k11 from '../../content/a1/k11.json' with { type: 'json' };
import k12 from '../../content/a1/k12.json' with { type: 'json' };

const CHAPTERS = [k01, k02, k03, k04, k05, k06, k07, k08, k09, k10, k11, k12];

const key = (en: string, de: string) => JSON.stringify([en, de]);

const pairs = new Set(CHAPTERS.flatMap((chapter) => chapter.words.flatMap((word) => word.sentences.map(({ en, de }) => key(en, de)))));

/** True only for exactly the English and the German of one sentence. */
export const isBankSentence = (en: string, de: string): boolean => pairs.has(key(en, de));
