"""Q-D / Q-F: inspect saved .docx files at the XML level (zipfile only). Run: python -I inspect_docx.py
Compares each output in out/ against the untouched source in ../../docs/."""
import zipfile, re, difflib, sys, os
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, '..', '..', 'docs', 'subcontract-palmetto-drywall.docx')
OUT = os.path.join(HERE, 'out')
sys.stdout.reconfigure(encoding='utf-8')

def parts(path):
    with zipfile.ZipFile(path) as z:
        return {n: z.read(n) for n in z.namelist()}

def wt(xml):
    """All w:t text in document order (w:t and w:t xml:space=...)."""
    return [re.sub(r'&amp;', '&', m) for m in re.findall(r'<w:t(?:\s[^>]*)?>([^<]*)</w:t>', xml)]

def run_with_text(xml, text):
    """Return the full <w:r>...</w:r> elements whose w:t contains text, plus enclosing sdt if any."""
    out = []
    for m in re.finditer(r'<w:r>(?:(?!</w:r>).)*?</w:r>|<w:r [^>]*>(?:(?!</w:r>).)*?</w:r>', xml, re.S):
        if text in m.group(0).replace('&amp;', '&'):
            out.append((m.start(), m.group(0)))
    return out

def enclosing_sdt(xml, pos):
    start = xml.rfind('<w:sdt>', 0, pos); start2 = xml.rfind('<w:sdt ', 0, pos); start = max(start, start2)
    end_prev = xml.rfind('</w:sdt>', 0, pos)
    if start == -1 or end_prev > start: return None
    return xml[start: xml.find('</w:sdtPr>', start) + len('</w:sdtPr>')]

def core_title(p):
    x = p.get('docProps/core.xml', b'').decode('utf-8')
    m = re.search(r'<dc:title>(.*?)</dc:title>', x); return m.group(1) if m else None

src = parts(SRC)
src_doc = src['word/document.xml'].decode('utf-8')

def compare(name, new_values):
    path = os.path.join(OUT, name)
    if not os.path.exists(path): print(f'\n######## {name}: MISSING'); return
    out = parts(path)
    print(f'\n######## {name}')
    # Q-F(1) core title
    print(f'core.xml title: source={core_title(src)!r} output={core_title(out)!r} -> {"UNCHANGED" if core_title(src)==core_title(out) else "CHANGED"}')
    # Q-F(2) parts
    added = sorted(set(out) - set(src)); removed = sorted(set(src) - set(out))
    changed = sorted(n for n in set(src) & set(out) if src[n] != out[n])
    unchanged = sorted(n for n in set(src) & set(out) if src[n] == out[n])
    print(f'parts added={added}\nparts removed={removed}\nparts changed={changed}\nparts byte-identical={unchanged}')
    # Q-F(3) text diff per story part
    for part in ['word/document.xml', 'word/header1.xml', 'word/footer1.xml']:
        a = wt(src[part].decode('utf-8')); b = wt(out[part].decode('utf-8'))
        ja, jb = ''.join(a), ''.join(b)
        print(f'-- {part}: w:t pieces source={len(a)} output={len(b)}; concatenated text identical={ja==jb}')
        sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
        for op, i1, i2, j1, j2 in sm.get_opcodes():
            if op != 'equal': print(f'   w:t {op}: {a[i1:i2]!r} -> {b[j1:j2]!r}')
        if part != 'word/document.xml' and src[part] != out[part]:
            def toks(x): return x.decode('utf-8').replace('><', '>\n<').splitlines()
            d = [l for l in difflib.unified_diff(toks(src[part]), toks(out[part]), lineterm='', n=0) if not l.startswith(('---', '+++', '@@'))]
            print(f'   XML tag-level diff of {part} ({len(d)} lines, first 30):')
            for l in d[:30]: print('     ' + l[:200])
        # whitespace-only / empty-run info
        ea = sum(1 for t in a if t == ''); eb = sum(1 for t in b if t == '')
        if ea or eb: print(f'   empty w:t elements: source={ea} output={eb}')
    # Q-D formatting
    doc = out['word/document.xml'].decode('utf-8')
    hf = {p: out[p].decode('utf-8') for p in ('word/header1.xml', 'word/footer1.xml')}
    for label, text in new_values:
        hits = [('word/document.xml', pos, r) for pos, r in run_with_text(doc, text)]
        for p, x in hf.items(): hits += [(p, pos, r) for pos, r in run_with_text(x, text)]
        print(f'-- run(s) containing {text!r}: {len(hits)}')
        for p, pos, r in hits:
            src_x = doc if p == 'word/document.xml' else hf[p]
            rpr = re.search(r'<w:rPr>.*?</w:rPr>|<w:rPr/>', r, re.S)
            print(f'   [{p}] w:rPr = {rpr.group(0) if rpr else "(none)"}')
            print(f'   [{p}] full run = {r[:400]}')
            sdt = enclosing_sdt(src_x, pos)
            print(f'   [{p}] enclosing sdtPr = {sdt[:300] if sdt else "(not inside an sdt)"}')
    # sdt counts
    for p in ['word/document.xml', 'word/header1.xml', 'word/footer1.xml']:
        x = out[p].decode('utf-8')
        print(f'-- {p}: <w:sdt> count={len(re.findall(r"<w:sdt[ >]", x))}, tags={re.findall(r"<w:tag w:val=\"([^\"]*)\"", x)}')
    # Q-F(4) footer fields
    f_src = src['word/footer1.xml'].decode('utf-8'); f_out = out['word/footer1.xml'].decode('utf-8')
    def fields(x): return re.findall(r'<w:instrText[^>]*>([^<]*)</w:instrText>|w:instr="([^"]*)"', x)
    print(f'-- footer fields source={fields(f_src)} output={fields(f_out)}; fldChar count source={f_src.count("<w:fldChar")} output={f_out.count("<w:fldChar")}')

print('SOURCE (read-only):', os.path.abspath(SRC))
print('source rPr of "Palmetto Drywall & Framing Co." runs in document.xml:')
for pos, r in run_with_text(src_doc, 'Palmetto Drywall & Framing Co.')[:1]: print('   ', re.search(r'<w:rPr>.*?</w:rPr>', r, re.S).group(0))
for t in ['CBC1261544', 'Cold-formed metal stud framing', 'May 11, 2026']:
    for pos, r in run_with_text(src_doc, t)[:1]: print(f'   source run for {t!r}: rPr=', (re.search(r'<w:rPr>.*?</w:rPr>', r, re.S) or [None])[0] if re.search(r'<w:rPr>.*?</w:rPr>', r, re.S) else '(none)')

FILLED = [('company', 'Bayside Concrete Co.'), ('license', 'CGC1533310'), ('scope', 'Concrete foundations and slab on grade.'), ('date', 'June 22, 2026')]
compare('template.docx', [('company', 'Palmetto Drywall & Framing Co.'), ('license', 'CBC1261544'), ('scope', 'Cold-formed metal stud framing')])
compare('filled-with-controls.docx', FILLED)
compare('filled-flat.docx', FILLED)
compare('header-footer.docx', [('header number', 'NB-2026-051-SC-003'), ('footer company', 'Bayside Concrete Co.')])
