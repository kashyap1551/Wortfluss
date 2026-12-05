"""Extract the Netzwerk neu A1/A2 glossary (German-English) into structured rows.
Usage: python3 -I extract.py <glossary.pdf> <out.json>
Uses PyMuPDF only (pdftotext drops characters on this font).
"""
import pymupdf, sys, json, re

def frags(page):
    out = []
    for b in page.get_text('rawdict')['blocks']:
        for l in b.get('lines', []):
            chars = []; prev = None; bold = False
            for s in l['spans']:
                for c in s['chars']:
                    # a stress mark is drawn as a space that does not advance: drop it
                    if c['c'] == ' ' and prev is not None and c['bbox'][0] < prev['bbox'][2] - 0.5:
                        continue
                    chars.append(c['c']); prev = c
                if 'Bold' in s['font'] and ''.join(c['c'] for c in s['chars']).strip(): bold = True
            t = ''.join(chars)
            if not t.strip(): continue
            x0, y0, x1, y1 = l['bbox']
            if y0 > 780 or y0 < 70: continue  # header and footer
            out.append(dict(t=t, x0=x0, x1=x1, y=y0, bold=bold))
    return out

def rows(page):
    fs = sorted(frags(page), key=lambda f: (round(f['y']), f['x0']))
    groups = []
    for f in fs:
        if groups and abs(groups[-1][0]['y'] - f['y']) < 2.5:
            groups[-1].append(f)
        else:
            groups.append([f])
    res = []
    for g in groups:
        cells = {'label': [], 'de': [], 'en': []}
        for f in sorted(g, key=lambda f: f['x0']):
            col = 'label' if f['x0'] < 110 else ('de' if f['x0'] < 315 else 'en')
            cells[col].append(f)
        row = {}
        for col, fl in cells.items():
            s = ''; last = None
            for f in fl:
                if last is not None and f['x0'] - last['x1'] > 1.5 and not s.endswith(' '):
                    s += ' '
                s += f['t']; last = f
            row[col] = re.sub(r'\s+', ' ', s).strip()
        row['bold'] = any(f['bold'] for f in cells['label'])
        row['y'] = g[0]['y']
        res.append(row)
    return res

def unbalanced(s):
    return s.count('(') > s.count(')')

def main(pdf, out):
    d = pymupdf.open(pdf)
    book = None; chapter = None; title = None; section = None; lesson = None
    entries = []
    for pi, page in enumerate(d):
        text = page.get_text()
        m = re.search(r'Netzwerk neu (A\d)', text)
        if m: book = m.group(1)
        for r in rows(page):
            lab, de, en = r['label'], r['de'], r['en']
            mk = re.match(r'Kapitel (\d+):\s*(.*)', lab + ' ' + de)
            if mk and not en:
                chapter = int(mk.group(1)); title = mk.group(2).strip(); section = None; lesson = None
                continue
            if lab and re.fullmatch(r'\d+[a-z]?', lab):
                section = lab
            elif lab and not de and not en:
                lesson = lab; section = lab if r['bold'] else section
                continue
            elif lab and (de or en):
                section = lab
            if not de and not en:
                continue
            prev = entries[-1] if entries else None
            cont = prev is not None and prev['page'] == pi + 1 and (
                unbalanced(prev['de']) or unbalanced(prev['en']) or not de or not en)
            if cont:
                if de: prev['de'] = (prev['de'] + ' ' + de).strip()
                if en: prev['en'] = (prev['en'] + ' ' + en).strip()
                continue
            entries.append(dict(book=book, chapter=chapter, chapterTitle=title, section=section,
                                lesson=lesson, de=de, en=en, page=pi + 1))
    json.dump(entries, open(out, 'w'), ensure_ascii=False, indent=1)
    print(len(entries), 'entries')

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
