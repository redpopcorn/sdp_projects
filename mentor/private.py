"""Build an isolated, offline course library from a moodle-dl folder."""
import sys, json, re, zipfile
from pathlib import Path
from xml.etree import ElementTree
from datetime import date
from pypdf import PdfReader
from vectors import embed

def sections(path):
    ext=path.suffix.lower()
    if ext=='.pdf':
        for n,page in enumerate(PdfReader(path).pages,1):
            yield 'page '+str(n),page.extract_text() or '', '#page='+str(n)
    elif ext in ('.docx','.pptx'):
        with zipfile.ZipFile(path) as z:
            for name in sorted(z.namelist()):
                if not re.fullmatch(r'word/document\.xml|ppt/slides/slide\d+\.xml',name):continue
                if z.getinfo(name).file_size>16000000: continue
                root=ElementTree.fromstring(z.read(name))
                yield Path(name).stem,' '.join(n.text or '' for n in root.iter() if n.tag.endswith('}t')),''
    elif ext in ('.md','.txt'):
        yield 'notes',path.read_text('utf8',errors='replace'),''

def build(root):
    here=Path(__file__).resolve().parent
    rows=[]
    for file in sorted(root.rglob('*')):
        if not file.is_file() or not file.resolve().is_relative_to(root):continue
        rel=file.relative_to(root)
        if len(rel.parts)<2 or any(p.startswith('.') for p in rel.parts):continue
        if file.suffix.lower() not in ['.pdf','.pptx','.docx','.md','.txt']:continue
        try:
            for label,text,anchor in sections(file):
                words=text.split()
                if not words:print('No readable text, may need OCR:',rel,label)
                for i in range(0,len(words),90):
                    rows.append(['private',str(rel)+' · '+label,' '.join(words[i:i+115]),file.as_uri()+anchor])
                    if i+115>=len(words):break
        except Exception as e:print('Skipped',rel,type(e).__name__)
    if not rows:raise SystemExit('No readable course files in subject subfolders.')
    data=dict(rows=rows,urls={},verified=[],date=str(date.today()),private=True,vectors=embed(rows))
    engine='\n'.join((here/n).read_text('utf8') for n in ['vector.js','search.js'])
    payload=json.dumps(data,ensure_ascii=False).replace('<',r'\u003c')
    html=(here/'template.html').read_text('utf8').replace('/*ENGINE*/',engine).replace('/*DATA*/',payload)
    (root/'private-mentor.html').write_text(html,'utf8')
    print('Local passages:',len(rows))

if __name__=='__main__':build(Path(sys.argv[1]).resolve())
