"""Turn raw glossary rows into structured entries (A1 only for now)."""
import json, re, sys
raw = json.load(open(sys.argv[1]))
out = []
def split_example(s):
    # trailing "(...)" that contains a sentence-like example; keep grammar notes like (+ D.) / (Pl.) in the head
    m = re.match(r'^(.*?)\s*\(([^()]*[.!?…“”"][^()]*)\)\s*$', s)
    if m and not re.fullmatch(r'\+ ?[AD]\.?|Pl\.|Sg\.|nur Sg\.|nur Pl\.', m.group(2).strip()):
        return m.group(1).strip(), m.group(2).strip()
    return s.strip(), None
PL = r'(-|-n|-en|-e|-s|-er|-nen|"-|"-e|"-er|"-n|"-en|\(Pl\.\)|\(Sg\.\)|\(nur Sg\.\)|\(nur Pl\.\))'
for i, r in enumerate(raw):
    if r['book'] != 'A1': continue
    de, ex_de = split_example(r['de'])
    en, ex_en = split_example(r['en'])
    e = dict(id=f"A1-K{r['chapter']}-{i:04d}", book='A1', chapter=r['chapter'], section=r['section'],
             de_raw=r['de'], en_raw=r['en'], head=de, en=en, example_de=ex_de, example_en=ex_en, kind='other')
    m = re.match(r'^(der|die|das|der/die)\s+(.+?)(?:,\s*' + PL + r')?$', de)
    if m and not re.match(r'^(der|die|das)$', de):
        e.update(kind='noun', article=m.group(1), lemma=m.group(2), plural=m.group(3))
        if de in ('das', 'der', 'die'): e['kind'] = 'other'
    m = re.match(r'^(\S+), (?:er|es|sie) (.+?), (hat|ist) (\S+)$', de)
    if m:
        e.update(kind='verb', lemma=m.group(1).replace('|', ''), separable=('|' in m.group(1)),
                 prefix=m.group(1).split('|')[0] if '|' in m.group(1) else None,
                 er_form=m.group(2), aux=m.group(3), participle=m.group(4))
    elif re.fullmatch(r'[a-zäöüß|]+(e)?n', de) and en.startswith('to '):
        e.update(kind='verb', lemma=de.replace('|', ''), separable=('|' in de),
                 prefix=de.split('|')[0] if '|' in de else None, er_form=None, aux=None, participle=None, regular=True)
    if re.match(r'^(der|die|das) \((der|die|das) ', r['de']): e['kind'] = 'article-drill'
    out.append(e)
json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False, indent=1)
import collections
print(collections.Counter(x['kind'] for x in out))
print('with example:', sum(1 for x in out if x['example_de']))
