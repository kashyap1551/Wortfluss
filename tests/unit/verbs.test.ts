import { describe, expect, it } from 'vitest';
import { conjugate, PERSONS } from '../../src/grammar/verbs';

// Checked by hand. Columns: infinitive, prefix, er-form (as the glossary gives it), ich, du, er, wir, ihr, sie.
const TABLE: [string, string | null, string, string, string, string, string, string, string][] = [
  ['sein', null, 'ist', 'bin', 'bist', 'ist', 'sind', 'seid', 'sind'],
  ['haben', null, 'hat', 'habe', 'hast', 'hat', 'haben', 'habt', 'haben'],
  ['werden', null, 'wird', 'werde', 'wirst', 'wird', 'werden', 'werdet', 'werden'],
  ['wissen', null, 'weiß', 'weiß', 'weißt', 'weiß', 'wissen', 'wisst', 'wissen'],
  ['können', null, 'kann', 'kann', 'kannst', 'kann', 'können', 'könnt', 'können'],
  ['müssen', null, 'muss', 'muss', 'musst', 'muss', 'müssen', 'müsst', 'müssen'],
  ['dürfen', null, 'darf', 'darf', 'darfst', 'darf', 'dürfen', 'dürft', 'dürfen'],
  ['sollen', null, 'soll', 'soll', 'sollst', 'soll', 'sollen', 'sollt', 'sollen'],
  ['wollen', null, 'will', 'will', 'willst', 'will', 'wollen', 'wollt', 'wollen'],
  ['mögen', null, 'mag', 'mag', 'magst', 'mag', 'mögen', 'mögt', 'mögen'],
  ['möchten', null, 'möchte', 'möchte', 'möchtest', 'möchte', 'möchten', 'möchtet', 'möchten'],
  ['nehmen', null, 'nimmt', 'nehme', 'nimmst', 'nimmt', 'nehmen', 'nehmt', 'nehmen'],
  ['sprechen', null, 'spricht', 'spreche', 'sprichst', 'spricht', 'sprechen', 'sprecht', 'sprechen'],
  ['sehen', null, 'sieht', 'sehe', 'siehst', 'sieht', 'sehen', 'seht', 'sehen'],
  ['lesen', null, 'liest', 'lese', 'liest', 'liest', 'lesen', 'lest', 'lesen'],
  ['essen', null, 'isst', 'esse', 'isst', 'isst', 'essen', 'esst', 'essen'],
  ['geben', null, 'gibt', 'gebe', 'gibst', 'gibt', 'geben', 'gebt', 'geben'],
  ['helfen', null, 'hilft', 'helfe', 'hilfst', 'hilft', 'helfen', 'helft', 'helfen'],
  ['treffen', null, 'trifft', 'treffe', 'triffst', 'trifft', 'treffen', 'trefft', 'treffen'],
  ['fahren', null, 'fährt', 'fahre', 'fährst', 'fährt', 'fahren', 'fahrt', 'fahren'],
  ['schlafen', null, 'schläft', 'schlafe', 'schläfst', 'schläft', 'schlafen', 'schlaft', 'schlafen'],
  ['laufen', null, 'läuft', 'laufe', 'läufst', 'läuft', 'laufen', 'lauft', 'laufen'],
  ['arbeiten', null, 'arbeitet', 'arbeite', 'arbeitest', 'arbeitet', 'arbeiten', 'arbeitet', 'arbeiten'],
  ['finden', null, 'findet', 'finde', 'findest', 'findet', 'finden', 'findet', 'finden'],
  ['tanzen', null, 'tanzt', 'tanze', 'tanzt', 'tanzt', 'tanzen', 'tanzt', 'tanzen'],
  ['sitzen', null, 'sitzt', 'sitze', 'sitzt', 'sitzt', 'sitzen', 'sitzt', 'sitzen'],
  ['aufstehen', 'auf', 'steht auf', 'stehe auf', 'stehst auf', 'steht auf', 'stehen auf', 'steht auf', 'stehen auf'],
  ['anrufen', 'an', 'ruft an', 'rufe an', 'rufst an', 'ruft an', 'rufen an', 'ruft an', 'rufen an'],
  ['einkaufen', 'ein', 'kauft ein', 'kaufe ein', 'kaufst ein', 'kauft ein', 'kaufen ein', 'kauft ein', 'kaufen ein'],
  ['fernsehen', 'fern', 'sieht fern', 'sehe fern', 'siehst fern', 'sieht fern', 'sehen fern', 'seht fern', 'sehen fern'],
  ['heißen', null, 'heißt', 'heiße', 'heißt', 'heißt', 'heißen', 'heißt', 'heißen'],
  ['sammeln', null, 'sammelt', 'sammle', 'sammelst', 'sammelt', 'sammeln', 'sammelt', 'sammeln'],
  ['wandern', null, 'wandert', 'wandere', 'wanderst', 'wandert', 'wandern', 'wandert', 'wandern'],
  ['raten', null, 'rät', 'rate', 'rätst', 'rät', 'raten', 'ratet', 'raten'],
  ['halten', null, 'hält', 'halte', 'hältst', 'hält', 'halten', 'haltet', 'halten'],
  ['laden', null, 'lädt', 'lade', 'lädst', 'lädt', 'laden', 'ladet', 'laden'],
  ['öffnen', null, 'öffnet', 'öffne', 'öffnest', 'öffnet', 'öffnen', 'öffnet', 'öffnen'],
  ['regnen', null, 'regnet', 'regne', 'regnest', 'regnet', 'regnen', 'regnet', 'regnen'],
  ['wohnen', null, 'wohnt', 'wohne', 'wohnst', 'wohnt', 'wohnen', 'wohnt', 'wohnen'],
  ['lernen', null, 'lernt', 'lerne', 'lernst', 'lernt', 'lernen', 'lernt', 'lernen'],
  ['kommen', null, 'kommt', 'komme', 'kommst', 'kommt', 'kommen', 'kommt', 'kommen'],
  ['tun', null, 'tut', 'tue', 'tust', 'tut', 'tun', 'tut', 'tun'],
  ['mitlesen', 'mit', 'liest mit', 'lese mit', 'liest mit', 'liest mit', 'lesen mit', 'lest mit', 'lesen mit'],
  ['vorstellen', 'vor', 'stellt vor', 'stelle vor', 'stellst vor', 'stellt vor', 'stellen vor', 'stellt vor', 'stellen vor'],
  ['mitsprechen', 'mit', 'spricht mit', 'spreche mit', 'sprichst mit', 'spricht mit', 'sprechen mit', 'sprecht mit', 'sprechen mit'],
  // Kapitel 2 and 3: every new irregular verb.
  ['singen', null, 'singt', 'singe', 'singst', 'singt', 'singen', 'singt', 'singen'],
  ['schwimmen', null, 'schwimmt', 'schwimme', 'schwimmst', 'schwimmt', 'schwimmen', 'schwimmt', 'schwimmen'],
  ['nennen', null, 'nennt', 'nenne', 'nennst', 'nennt', 'nennen', 'nennt', 'nennen'],
  ['nachsprechen', 'nach', 'spricht nach', 'spreche nach', 'sprichst nach', 'spricht nach', 'sprechen nach', 'sprecht nach', 'sprechen nach'],
  ['vergleichen', null, 'vergleicht', 'vergleiche', 'vergleichst', 'vergleicht', 'vergleichen', 'vergleicht', 'vergleichen'],
  ['freihaben', 'frei', 'hat frei', 'habe frei', 'hast frei', 'hat frei', 'haben frei', 'habt frei', 'haben frei'],
  ['unterstreichen', null, 'unterstreicht', 'unterstreiche', 'unterstreichst', 'unterstreicht', 'unterstreichen', 'unterstreicht', 'unterstreichen'],
  ['ansehen', 'an', 'sieht an', 'sehe an', 'siehst an', 'sieht an', 'sehen an', 'seht an', 'sehen an'],
  ['stehen', null, 'steht', 'stehe', 'stehst', 'steht', 'stehen', 'steht', 'stehen'],
  // And the regular ones with a spelling of their own.
  ['antworten', null, 'antwortet', 'antworte', 'antwortest', 'antwortet', 'antworten', 'antwortet', 'antworten'],
  ['zeichnen', null, 'zeichnet', 'zeichne', 'zeichnest', 'zeichnet', 'zeichnen', 'zeichnet', 'zeichnen'],
  ['reisen', null, 'reist', 'reise', 'reist', 'reist', 'reisen', 'reist', 'reisen'],
  ['kreisen', null, 'kreist', 'kreise', 'kreist', 'kreist', 'kreisen', 'kreist', 'kreisen'],
  ['würfeln', null, 'würfelt', 'würfle', 'würfelst', 'würfelt', 'würfeln', 'würfelt', 'würfeln'],
  ['zusammenpassen', 'zusammen', 'passt zusammen', 'passe zusammen', 'passt zusammen', 'passt zusammen', 'passen zusammen', 'passt zusammen', 'passen zusammen'],
  ['ankreuzen', 'an', 'kreuzt an', 'kreuze an', 'kreuzt an', 'kreuzt an', 'kreuzen an', 'kreuzt an', 'kreuzen an'],
  ['verabreden', null, 'verabredet', 'verabrede', 'verabredest', 'verabredet', 'verabreden', 'verabredet', 'verabreden'],
  // Kapitel 4 to 6: every new irregular verb. (möchten, mögen, können, müssen, wollen, nehmen, essen, schlafen, helfen, treffen, laufen, werden, wissen, tun and sitzen are above.)
  ['trinken', null, 'trinkt', 'trinke', 'trinkst', 'trinkt', 'trinken', 'trinkt', 'trinken'],
  ['verbinden', null, 'verbindet', 'verbinde', 'verbindest', 'verbindet', 'verbinden', 'verbindet', 'verbinden'],
  ['drankommen', 'dran', 'kommt dran', 'komme dran', 'kommst dran', 'kommt dran', 'kommen dran', 'kommt dran', 'kommen dran'],
  ['einfallen', 'ein', 'fällt ein', 'falle ein', 'fällst ein', 'fällt ein', 'fallen ein', 'fallt ein', 'fallen ein'],
  ['schneiden', null, 'schneidet', 'schneide', 'schneidest', 'schneidet', 'schneiden', 'schneidet', 'schneiden'],
  ['waschen', null, 'wäscht', 'wasche', 'wäschst', 'wäscht', 'waschen', 'wascht', 'waschen'],
  ['bleiben', null, 'bleibt', 'bleibe', 'bleibst', 'bleibt', 'bleiben', 'bleibt', 'bleiben'],
  ['beschreiben', null, 'beschreibt', 'beschreibe', 'beschreibst', 'beschreibt', 'beschreiben', 'beschreibt', 'beschreiben'],
  ['ziehen', null, 'zieht', 'ziehe', 'ziehst', 'zieht', 'ziehen', 'zieht', 'ziehen'],
  ['leidtun', 'leid', 'tut leid', 'tue leid', 'tust leid', 'tut leid', 'tun leid', 'tut leid', 'tun leid'],
  ['einladen', 'ein', 'lädt ein', 'lade ein', 'lädst ein', 'lädt ein', 'laden ein', 'ladet ein', 'laden ein'],
  ['anfangen', 'an', 'fängt an', 'fange an', 'fängst an', 'fängt an', 'fangen an', 'fangt an', 'fangen an'],
  ['mitbringen', 'mit', 'bringt mit', 'bringe mit', 'bringst mit', 'bringt mit', 'bringen mit', 'bringt mit', 'bringen mit'],
  ['mitkommen', 'mit', 'kommt mit', 'komme mit', 'kommst mit', 'kommt mit', 'kommen mit', 'kommt mit', 'kommen mit'],
  ['bringen', null, 'bringt', 'bringe', 'bringst', 'bringt', 'bringen', 'bringt', 'bringen'],
  ['klingen', null, 'klingt', 'klinge', 'klingst', 'klingt', 'klingen', 'klingt', 'klingen'],
  ['beginnen', null, 'beginnt', 'beginne', 'beginnst', 'beginnt', 'beginnen', 'beginnt', 'beginnen'],
  ['genießen', null, 'genießt', 'genieße', 'genießt', 'genießt', 'genießen', 'genießt', 'genießen'],
  // And the new ones with a spelling of their own.
  ['wechseln', null, 'wechselt', 'wechsle', 'wechselst', 'wechselt', 'wechseln', 'wechselt', 'wechseln'],
  ['klettern', null, 'klettert', 'klettere', 'kletterst', 'klettert', 'klettern', 'klettert', 'klettern'],
  ['feiern', null, 'feiert', 'feiere', 'feierst', 'feiert', 'feiern', 'feiert', 'feiern'],
  ['einsammeln', 'ein', 'sammelt ein', 'sammle ein', 'sammelst ein', 'sammelt ein', 'sammeln ein', 'sammelt ein', 'sammeln ein'],
  ['zubereiten', 'zu', 'bereitet zu', 'bereite zu', 'bereitest zu', 'bereitet zu', 'bereiten zu', 'bereitet zu', 'bereiten zu'],
  ['vorbereiten', 'vor', 'bereitet vor', 'bereite vor', 'bereitest vor', 'bereitet vor', 'bereiten vor', 'bereitet vor', 'bereiten vor'],
  ['aufpassen', 'auf', 'passt auf', 'passe auf', 'passt auf', 'passt auf', 'passen auf', 'passt auf', 'passen auf'],
  ['ordnen', null, 'ordnet', 'ordne', 'ordnest', 'ordnet', 'ordnen', 'ordnet', 'ordnen'],
  ['enden', null, 'endet', 'ende', 'endest', 'endet', 'enden', 'endet', 'enden'],
  ['kosten', null, 'kostet', 'koste', 'kostest', 'kostet', 'kosten', 'kostet', 'kosten'],
];

describe('verb tables', () => {
  it('covers at least 30 verbs', () => {
    expect(TABLE.length).toBeGreaterThanOrEqual(30);
  });

  it.each(TABLE)('%s', (infinitive, prefix, erForm, ...forms) => {
    const table = conjugate({ infinitive, prefix, erForm });
    expect(PERSONS.map((p) => table[p.key])).toEqual(forms);
  });

  it('refuses an er-form that cannot belong to the verb', () => {
    expect(() => conjugate({ infinitive: 'machen', prefix: null, erForm: 'machst' })).toThrow(/er-form/);
    expect(() => conjugate({ infinitive: 'vorstellen', prefix: 'vor', erForm: 'stellt' })).toThrow(/prefix/);
    expect(() => conjugate({ infinitive: 'machen', prefix: null, erForm: 'sagt' })).toThrow(/er-form/);
  });
});
