import { describe, expect, it } from 'vitest';
import { checkBank, frameOf, type Spelling } from '../../src/content/check';
import type { ChapterFile, Sentence, Verb, Word } from '../../src/content/types';

/** "text=lemma" pairs; the target token is marked with a leading "*", a separated prefix with "+". */
function sentence(spec: string, en = 'English.'): Sentence {
  let target = -1;
  let targetPrefix: number | undefined;
  const tokens = spec.split(' ').map((raw, i) => {
    if (raw.startsWith('*')) target = i;
    if (raw.startsWith('+')) targetPrefix = i;
    const [text, lemma] = raw.replace(/^[*+]/, '').split('=');
    return { text: text!, lemma: lemma ?? text!.replace(/[.,!?]/g, ''), gloss: 'gloss' };
  });
  return { de: tokens.map((t) => t.text).join(' '), en, tokens, target, ...(targetPrefix === undefined ? {} : { targetPrefix }) };
}

const noun = (): Word => ({
  id: 'koffer', chapter: 1, type: 'noun', lemma: 'Koffer', en: 'suitcase', article: 'der', plural: 'Koffer',
  sentences: [sentence('Der=der *Koffer ist=sein schwer.'), sentence('Wo ist=sein mein *Koffer?')],
});

const verb = (): Verb => ({
  id: 'vorstellen', chapter: 1, type: 'verb', lemma: 'vorstellen', en: 'to introduce',
  infinitive: 'vorstellen', prefix: 'vor', auxiliary: 'hat', participle: 'vorgestellt', erForm: 'stellt vor',
  sentences: [
    sentence('Ich=ich *stelle=vorstellen Anna +vor.=vorstellen'),
    sentence('Er=er *stellt=vorstellen Paul +vor.=vorstellen'),
  ],
});

const spelling: Spelling = { correct: (w) => w !== 'Kofer' && w !== 'schwehr', allow: new Set() };
const file = (...words: Word[]): ChapterFile => ({ book: 'A1', chapter: 1, words });
const errors = (...words: Word[]) => checkBank([file(...words)], spelling);
/** Takes a good word, breaks it, and returns what the check says. */
const broken = (make: () => Word, damage: (w: Word & Record<string, unknown>) => void) => {
  const word = make() as Word & Record<string, unknown>;
  damage(word);
  return errors(word).join('\n');
};

describe('content check', () => {
  it('passes good content', () => {
    expect(errors(noun(), verb())).toEqual([]);
  });

  it('catches a schema fault', () => {
    expect(broken(noun, (w) => { w.article = 'den'; })).toMatch(/article/);
    expect(broken(noun, (w) => { delete w.plural; })).toMatch(/plural/);
    expect(broken(noun, (w) => { (w as { type: string }).type = 'pronoun'; })).toMatch(/type/);
    expect(broken(verb, (w) => { w.auxiliary = 'war'; })).toMatch(/auxiliary/);
    expect(broken(verb, (w) => { w.erForm = 'stellt'; })).toMatch(/prefix/);
    expect(broken(noun, (w) => { w.sentences.pop(); })).toMatch(/two sentences/);
    expect(checkBank([{ book: 'A1', chapter: 1 } as ChapterFile], spelling).join()).toMatch(/words/);
  });

  it('takes two articles for a noun said with either', () => {
    for (const article of ['der/die', 'der/das', 'die/das'] as const) expect(errors({ ...noun(), article } as Word), article).toEqual([]);
  });

  it('catches a token without a lemma or a gloss', () => {
    expect(broken(noun, (w) => { w.sentences[0]!.tokens[2]!.lemma = ''; })).toMatch(/lemma/);
    expect(broken(noun, (w) => { w.sentences[0]!.tokens[2]!.gloss = ' '; })).toMatch(/gloss/);
  });

  it('catches a target token that is not the word', () => {
    expect(broken(noun, (w) => { w.sentences[0]!.target = 3; })).toMatch(/target/);
    expect(broken(noun, (w) => { w.sentences[0]!.target = 9; })).toMatch(/target/);
    expect(broken(verb, (w) => { w.sentences[0]!.targetPrefix = 2; })).toMatch(/prefix/);
  });

  it('catches a separated prefix that is not marked', () => {
    expect(broken(verb, (w) => { delete w.sentences[0]!.targetPrefix; })).toMatch(/prefix is not marked/);
    expect(errors({ ...verb(), sentences: [sentence('Ich=ich möchte=möchten Anna *vorstellen.'), verb().sentences[1]!] })).toEqual([]);
  });

  it('catches tokens that do not give the sentence', () => {
    expect(broken(noun, (w) => { w.sentences[0]!.de = 'Der Koffer ist sehr schwer.'; })).toMatch(/joined/);
  });

  it('catches a sentence of more than 8 words', () => {
    expect(broken(noun, (w) => { w.sentences[0] = sentence('Der=der *Koffer ist=sein heute wirklich sehr sehr sehr schwer.'); })).toMatch(/8 words/);
  });

  it('catches two identical sentences anywhere in the bank', () => {
    expect(broken(noun, (w) => { w.sentences[1] = structuredClone(w.sentences[0]!); })).toMatch(/identical/);
  });

  it('catches a sentence frame used by more than 2 words', () => {
    const make = (lemma: string): Word => ({
      id: lemma.toLowerCase(), chapter: 1, type: 'noun', lemma, en: 'x', article: null, plural: null,
      sentences: [sentence(`Das=das ist=sein *${lemma}.`), sentence(`*${lemma} mag=mögen ich=ich ${'sehr '.repeat(lemma.length % 3)}gern.`)],
    });
    expect(frameOf(make('Anna').sentences[0]!)).toBe(frameOf(make('Tomas').sentences[0]!));
    expect(errors(make('Japan'), make('Polen'))).toEqual([]);
    expect(errors(make('Japan'), make('Polen'), make('Spanien')).join()).toMatch(/frame/);
  });

  it('catches a misspelled word, unless it is allowed', () => {
    const bad = () => ({ ...noun(), sentences: [sentence('Der=der *Koffer ist=sein schwehr.'), noun().sentences[1]!] });
    expect(errors(bad()).join()).toMatch(/spelling.*schwehr/);
    expect(checkBank([file(bad())], { ...spelling, allow: new Set(['schwehr']) })).toEqual([]);
  });

  it('catches empty English', () => {
    expect(broken(noun, (w) => { w.en = ''; })).toMatch(/English/);
    expect(broken(noun, (w) => { w.sentences[0]!.en = '  '; })).toMatch(/English/);
  });

  it('catches characters a beginner cannot type back', () => {
    expect(broken(noun, (w) => { w.sentences[0] = sentence('Der=der *Koffer ist=sein „schwer“.'); })).toMatch(/character/);
  });

  it('allows "(female)" only in the sentences of a female person noun', () => {
    const female = (): Word => ({
      id: 'partnerin', chapter: 1, type: 'noun', lemma: 'Partnerin', en: 'partner (female)', article: 'die', plural: 'Partnerinnen',
      sentences: [sentence('Die=der *Partnerin ist=sein nett.', 'The partner (female) is nice.'), sentence('Wo ist=sein meine=mein *Partnerin?')],
    });
    expect(errors(female())).toEqual([]);
    expect(broken(noun, (w) => { w.sentences[0]!.en = 'The suitcase (female) is heavy.'; })).toMatch(/\(female\)/);
    expect(broken(noun, (w) => { w.sentences[0]!.tokens[1]!.gloss = 'suitcase (female)'; })).toMatch(/\(female\)/);
    // The note cannot be bought by writing it into the English of a thing.
    expect(broken(noun, (w) => { w.en = 'suitcase (female)'; })).toMatch(/\(female\).*die noun/);
    expect(broken(verb, (w) => { w.en = 'to introduce (female)'; })).toMatch(/\(female\).*die noun/);
  });

  it('catches a subordinate clause: a comma before a subordinating word', () => {
    for (const word of ['dass', 'weil', 'wenn', 'ob', 'welche', 'welcher', 'welches', 'wie', 'was', 'wo']) {
      expect(broken(noun, (w) => { w.sentences[0] = sentence(`Der=der *Koffer fehlt,=fehlen ${word} er=er geht.=gehen`); }), word).toMatch(/subordinate/);
    }
    // A longer word that only begins like one of them is fine.
    expect(broken(noun, (w) => { w.sentences[0] = sentence('Nein, wir=wir suchen=suchen den=der *Koffer.'); })).toBe('');
  });

  /** A sentence of "text=lemma" pairs put into the noun, checked with the verbs given beside it in the bank. */
  const asked = (spec: string, name = '') => {
    const word = noun();
    word.sentences[0] = sentence(spec);
    for (const token of word.sentences[0].tokens) if (token.lemma === name) token.gloss = `${name} (name)`;
    return errors(word, verb(), wohnen()).join('\n');
  };
  const wohnen = (): Word => ({
    id: 'wohnen', chapter: 1, type: 'verb', lemma: 'wohnen', en: 'to live', infinitive: 'wohnen', prefix: null, auxiliary: 'hat', participle: 'gewohnt', erForm: 'wohnt',
    sentences: [sentence('Ich=ich *wohne=wohnen hier.'), sentence('Du=du *wohnst=wohnen dort.')],
  });

  it('allows a direct question after a short opener', () => {
    expect(asked('Entschuldigung,=Entschuldigung wo ist=sein der=der *Koffer?')).toBe('');
    expect(asked('Ja,=ja wo ist=sein der=der *Koffer?')).toBe('');
    for (const opener of ['Hallo', 'Nein', 'Bitte', 'Okay', 'Tschüs', 'Danke']) {
      expect(asked(`${opener}, was ist=sein im=in *Koffer?`), opener).toBe('');
    }
    // A name opens a question too, alone or after a greeting.
    expect(asked('Anna,=Anna wo ist=sein der=der *Koffer?', 'Anna')).toBe('');
    expect(asked('Hallo Anna,=Anna wie ist=sein dein=dein *Koffer?', 'Anna')).toBe('');
    // The finite verb may be one of any verb of the bank.
    expect(asked('Anna,=Anna wo wohnst=wohnen du=du ohne=ohne *Koffer?', 'Anna')).toBe('');
  });

  it('still catches a subordinate clause after a comma', () => {
    const caught = /subordinate/;
    expect(asked('Ich=ich weiß,=wissen wo der=der *Koffer ist.=sein')).toMatch(caught);
    // Not a short opener before the comma, whatever follows.
    expect(asked('Anna=Anna fragt,=fragen wo ist=sein der=der *Koffer.', 'Anna')).toMatch(caught);
    expect(asked('Nein,=nein ich=ich weiß,=wissen wo der=der *Koffer ist.=sein')).toMatch(caught);
    // A word that only looks like a name does not open a question.
    expect(asked('Koffer,=Koffer wo ist=sein der=der *Koffer?')).toMatch(caught);
    // No finite verb right after the W-word.
    expect(asked('Ja,=ja wo der=der *Koffer ist.=sein')).toMatch(caught);
    expect(asked('Danke,=danke wie immer=immer für=für den=der *Koffer.')).toMatch(caught);
    expect(asked('Ja,=ja wo wohnen=Wohnen für=für den=der *Koffer.')).toMatch(caught);
    // These four always open a subordinate clause.
    for (const word of ['dass', 'weil', 'wenn', 'ob']) expect(asked(`Ja, ${word} ist=sein der=der *Koffer.`), word).toMatch(caught);
    // A second comma: the W-clause was a subordinate one after all.
    expect(asked('Nein,=nein was ist=sein im=in *Koffer,=Koffer weiß=wissen ich=ich.')).toMatch(caught);
  });

  it('allows a question after the longer list of greetings', () => {
    for (const opener of ['Hi,=hi', 'Hey,=hey', 'Guten=gut Morgen,=Morgen', 'Guten=gut Tag,=Tag', 'Guten=gut Abend,=Abend']) {
      expect(asked(`${opener} wie geht=gehen es=es *Koffer?`), opener).toBe('');
    }
    expect(asked('Hallo=hallo Guten=gut Morgen,=Morgen wie geht=gehen es=es *Koffer?')).toBe('');
  });

  it('allows a verb that is no word of its own, and a W-word with what belongs to it', () => {
    expect(asked('Ja,=ja wo liegt=liegen der=der *Koffer?')).toBe('');
    expect(asked('Ja,=ja wie viel=viel kostet=kosten der=der *Koffer?')).toBe('');
    expect(asked('Nein,=nein welche=welcher Farbe=Farbe magst=mögen du=du *Koffer?')).toBe('');
    expect(asked('Nein,=nein welche=welcher magst=mögen du=du *Koffer?')).toBe('');
    expect(asked('Ja,=ja wie viele=viel Kinder=Kind haben=haben *Koffer?')).toBe('');
    // The form that looks like the infinitive counts once the bank shows the verb conjugated somewhere.
    const word = noun();
    word.sentences = [sentence('Ja,=ja wo liegen=liegen die=der *Koffer?'), sentence('Der=der *Koffer liegt=liegen hier.')];
    expect(errors(word)).toEqual([]);
  });

  it('still catches a subordinate clause that begins like a question', () => {
    const caught = /subordinate/;
    expect(asked('Nein,=nein ich=ich weiß,=wissen wo er=er *Koffer.')).toMatch(caught);
    expect(asked('Ja,=ja wo du=du bist,=sein *Koffer.')).toMatch(caught);
    expect(asked('Ja,=ja wo du=du *Koffer bist.=sein')).toMatch(caught);
    expect(asked('Ja,=ja weil er=er *Koffer kommt.=kommen')).toMatch(caught);
    expect(asked('Hallo,=hallo wenn kommst=kommen du=du *Koffer?')).toMatch(caught);
    expect(asked('Ja,=ja wie viel=viel Geld=Geld du=du *Koffer hast.=haben')).toMatch(caught);
    expect(asked('Nein,=nein welche=welcher Farbe=Farbe du=du *Koffer magst.=mögen')).toMatch(caught);
    expect(asked('Ja,=ja wie viel=viel Sie=Sie zahlen=zahlen *Koffer.')).toMatch(caught);
    // A word that merely ends like an infinitive is no verb.
    expect(asked('Ja,=ja was gestern=gestern *Koffer war.=sein')).toMatch(caught);
    expect(asked('Ja,=ja wo morgen=morgen der=der *Koffer ist.=sein')).toMatch(caught);
    // Half a greeting, or one not on the list.
    expect(asked('Guten,=gut wie geht=gehen es=es *Koffer?')).toMatch(caught);
    expect(asked('Gute=gut Nacht,=Nacht wie geht=gehen es=es *Koffer?')).toMatch(caught);
    // A second comma stays refused.
    expect(asked('Hallo,=hallo wie geht=gehen es=es dir,=du *Koffer?')).toMatch(caught);
  });

  it('takes a verb with no perfect of its own, which names the past to use instead', () => {
    const without = { ...verb(), auxiliary: null, participle: null, pastInstead: { form: 'wollte', verb: 'wollen' } } as Verb;
    expect(errors(without)).toEqual([]);
    expect(errors({ ...without, pastInstead: undefined }).join()).toMatch(/auxiliary/);
    expect(errors({ ...without, auxiliary: 'hat', participle: 'vorgestellt' }).join()).toMatch(/pastInstead/);
    expect(errors({ ...without, pastInstead: { form: 'Kofer', verb: 'wollen' } }).join()).toMatch(/spelling/);
  });

  it('takes a verb with sich, marked as true and only on a verb', () => {
    expect(errors({ ...verb(), reflexive: true } as Verb)).toEqual([]);
    expect(broken(verb, (w) => { w.reflexive = 'ja'; })).toMatch(/reflexive/);
    expect(broken(noun, (w) => { w.reflexive = true; })).toMatch(/reflexive/);
  });

  it('takes a simple past on a verb of one part only', () => {
    const plain = (): Verb => ({ ...verb(), id: 'haben', lemma: 'haben', infinitive: 'haben', prefix: null, erForm: 'hat', participle: 'gehabt', simplePast: 'hatte', sentences: [sentence('Ich=ich *habe=haben Zeit.'), sentence('Er=er *hat=haben Zeit.')] });
    expect(errors(plain())).toEqual([]);
    expect(broken(plain, (w) => { w.simplePast = ' '; })).toMatch(/simplePast/);
    expect(broken(verb, (w) => { w.simplePast = 'stellte'; })).toMatch(/simplePast/);
    expect(broken(noun, (w) => { w.simplePast = 'war'; })).toMatch(/simplePast/);
  });

  it('asks for the sentence with the other article where a Write card has the learner type one', () => {
    const either = (also?: string[], article: 'der/das' | 'der/die' = 'der/das'): Word => {
      const first = sentence('Der=der/die/das *Koffer ist=sein schwer.');
      return { ...noun(), article, sentences: [{ ...first, ...(also ? { also } : {}) }, noun().sentences[1]!] } as Word;
    };
    expect(errors(either()).join()).toMatch(/other article/);
    expect(errors(either(['Das Koffer ist schwer.']))).toEqual([]);
    // Looked at, and both articles give the same words.
    expect(errors(either([]))).toEqual([]);
    // A person of either sex: the English says which.
    expect(errors(either(undefined, 'der/die'))).toEqual([]);
    expect(errors(either(['Das Kofer ist schwer.'])).join()).toMatch(/spelling/);
    expect(errors(either(['Das Koffer ist sehr schwer.'])).join()).toMatch(/also/);
    expect(errors(either(['Der Koffer ist schwer.'])).join()).toMatch(/also/);
    // Another word's first sentence with the same noun in it.
    const other: Word = { ...noun(), id: 'schwer', lemma: 'schwer', type: 'adjective-adverb', en: 'heavy', sentences: [sentence('Mein=mein Koffer=Koffer ist=sein *schwer.'), sentence('Es=es ist=sein *schwer.')] } as Word;
    expect(errors(either([]), other).join()).toMatch(/other article/);
  });

  it('allows é, which a beginner may type as e', () => {
    expect(errors({ ...noun(), sentences: [sentence('Das=das Café=Café hat=haben keinen=kein *Koffer.'), noun().sentences[1]!] })).toEqual([]);
  });

  it('catches a repeated lemma, a repeated id and a one-sided partner', () => {
    expect(errors(noun(), { ...noun(), id: 'koffer-2' }).join()).toMatch(/lemma/);
    expect(errors(noun(), noun()).join()).toMatch(/id/);
    expect(broken(noun, (w) => { w.partner = 'nobody'; })).toMatch(/partner/);
  });
});
