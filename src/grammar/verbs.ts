/** Present tense tables, built from the infinitive and the er-form. Never written by hand per word, never by AI. */

export const PERSONS = [
  { key: 'ich', label: 'ich' },
  { key: 'du', label: 'du' },
  { key: 'er', label: 'er/sie/es' },
  { key: 'wir', label: 'wir' },
  { key: 'ihr', label: 'ihr' },
  { key: 'sie', label: 'sie/Sie' },
] as const;

export type Person = (typeof PERSONS)[number]['key'];
export type Table = Record<Person, string>;
type Forms = [ich: string, du: string, er: string, wir: string, ihr: string, sie: string];

const IRREGULAR: Readonly<Record<string, Forms>> = {
  sein: ['bin', 'bist', 'ist', 'sind', 'seid', 'sind'],
  haben: ['habe', 'hast', 'hat', 'haben', 'habt', 'haben'],
  werden: ['werde', 'wirst', 'wird', 'werden', 'werdet', 'werden'],
  wissen: ['weiß', 'weißt', 'weiß', 'wissen', 'wisst', 'wissen'],
  können: ['kann', 'kannst', 'kann', 'können', 'könnt', 'können'],
  müssen: ['muss', 'musst', 'muss', 'müssen', 'müsst', 'müssen'],
  dürfen: ['darf', 'darfst', 'darf', 'dürfen', 'dürft', 'dürfen'],
  sollen: ['soll', 'sollst', 'soll', 'sollen', 'sollt', 'sollen'],
  wollen: ['will', 'willst', 'will', 'wollen', 'wollt', 'wollen'],
  mögen: ['mag', 'magst', 'mag', 'mögen', 'mögt', 'mögen'],
  möchten: ['möchte', 'möchtest', 'möchte', 'möchten', 'möchtet', 'möchten'],
};

/** The present forms of a verb that follows no rule (sein, haben, the modals…), else undefined. */
export const irregularForms = (infinitive: string): readonly string[] | undefined =>
  Object.hasOwn(IRREGULAR, infinitive) ? IRREGULAR[infinitive] : undefined;

/** The stem changes German verbs make in du and er: a→ä, au→äu, o→ö, e→i or ie, and two with new consonants. */
function changedStems(stem: string): string[] {
  const special: Record<string, string> = { nehm: 'nimm', tret: 'tritt' };
  const own = Object.entries(special).find(([from]) => stem.endsWith(from));
  if (own) return [stem.slice(0, -own[0].length) + own[1]];
  const vowel = stem.match(/(au|a|o|e)(?=[^aeiouäöü]*$)/);
  if (!vowel) return [];
  const to: Record<string, string[]> = { au: ['äu'], a: ['ä'], o: ['ö'], e: ['i', 'ie'] };
  const at = vowel.index!;
  return to[vowel[0]]!.map((v) => stem.slice(0, at) + v + stem.slice(at + vowel[0].length));
}

const stemOf = (infinitive: string) => infinitive.slice(0, infinitive.endsWith('en') ? -2 : -1);
/** arbeitest, findest, öffnest, regnest */
const takesE = (stem: string) => /[td]$/.test(stem) || /([bdfgkpt]|ch)[mn]$/.test(stem);

/** The present forms the table makes of an infinitive by the rule alone, with no change of the stem. */
export function regularForms(infinitive: string): readonly string[] {
  const stem = stemOf(infinitive);
  return regular(infinitive, stem + (takesE(stem) ? 'et' : 't'));
}

function regular(infinitive: string, er: string): Forms {
  const stem = stemOf(infinitive);
  const extraE = takesE(stem);
  const hissing = (s: string) => /[sßzx]$/.test(s);
  const ich = infinitive.endsWith('eln') ? `${stem.slice(0, -2)}le` : `${stem}e`;
  const ihr = stem + (extraE ? 'et' : 't');
  let du: string;
  if (er === ihr) {
    du = stem + (extraE ? 'est' : hissing(stem) ? 't' : 'st');
  } else {
    // A stem that already ends in t takes no further t: hält, rät, tritt.
    const changed = changedStems(stem).find((c) => er === (c.endsWith('t') ? c : `${c}t`));
    if (!changed) throw new Error(`er-form "${er}" does not fit ${infinitive}`);
    du = changed + (hissing(changed) ? 't' : 'st');
  }
  return [ich, du, er, infinitive, ihr, infinitive];
}

/** The pronoun a verb with sich takes in each person, in the accusative: every such verb the course lists has it there. */
const REFLEXIVE: Table = { ich: 'mich', du: 'dich', er: 'sich', wir: 'uns', ihr: 'euch', sie: 'sich' };

export function conjugate(verb: { infinitive: string; prefix: string | null; erForm: string; reflexive?: boolean }): Table {
  const { infinitive, prefix, erForm, reflexive } = verb;
  let base = infinitive;
  let er = erForm;
  if (prefix) {
    if (!infinitive.startsWith(prefix) || !erForm.endsWith(` ${prefix}`)) {
      throw new Error(`prefix "${prefix}" does not fit ${infinitive} / ${erForm}`);
    }
    base = infinitive.slice(prefix.length);
    er = erForm.slice(0, -(prefix.length + 1));
  }
  const forms = IRREGULAR[base] ?? regular(base, er);
  if (forms[2] !== er) throw new Error(`er-form "${erForm}" does not fit ${infinitive}`);
  // "lege mich hin": the pronoun stands before the separated prefix.
  const whole = (form: string, key: Person) => [form, ...(reflexive ? [REFLEXIVE[key]] : []), ...(prefix ? [prefix] : [])].join(' ');
  return Object.fromEntries(PERSONS.map((p, i) => [p.key, whole(forms[i]!, p.key)])) as Table;
}

/**
 * The simple past, from the form the data gives for ich and er. A past in -e takes -n (hatten), another -en (waren).
 * One ending in -d, -t or a hissing sound would need an e more (du standest), so it is refused until a verb needs it.
 */
export function pastTable(past: string): Table {
  const inE = past.endsWith('e');
  if (!inE && /[dtsßzx]$/.test(past)) throw new Error(`no rule for the simple past "${past}"`);
  const plural = inE ? 'n' : 'en';
  const endings: Forms = ['', 'st', '', plural, 't', plural];
  return Object.fromEntries(PERSONS.map((p, i) => [p.key, past + endings[i]!])) as Table;
}

/** "hat gemacht", "hat sich gefreut"; null for a verb with no perfect of its own. */
export const perfect = (verb: { auxiliary: string | null; participle: string | null; reflexive?: boolean }): string | null =>
  verb.auxiliary && verb.participle ? [verb.auxiliary, ...(verb.reflexive ? ['sich'] : []), verb.participle].join(' ') : null;
