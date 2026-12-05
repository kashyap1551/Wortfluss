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

  it('catches a repeated lemma, a repeated id and a one-sided partner', () => {
    expect(errors(noun(), { ...noun(), id: 'koffer-2' }).join()).toMatch(/lemma/);
    expect(errors(noun(), noun()).join()).toMatch(/id/);
    expect(broken(noun, (w) => { w.partner = 'nobody'; })).toMatch(/partner/);
  });
});
