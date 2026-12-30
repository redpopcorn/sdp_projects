"""Build a self-contained, searchable student guide from public KIET records."""
import json, re, time, sys, os, unicodedata, hashlib
from datetime import date
from pathlib import Path
from bs4 import BeautifulSoup
import requests, pypdf
from moodle import collect
from website import fetch_site
from extract_site import site_records
from vectors import embed
from concurrent.futures import ThreadPoolExecutor

here=Path(__file__).resolve().parent
cache=Path(os.environ.get('KIET_CACHE',here/'cache')).resolve()
cache.mkdir(exist_ok=True)
os.chdir(cache)
sources=json.loads((here/'sources.json').read_text())
labels={'ord0':'Autonomous V1.2','ord1':'University • 2026 intake onward','ord2':'PhD ordinance','ord3':'Postdoc ordinance',
        'hand0':'Student manual 2025','cal0':'First year calendar 2026–27','cal1':'Autonomous calendar 2026–27',
        'cal2':'Final year calendar 2026–27','syll0':'BTech I syllabus','syll1':'MTech CSE I syllabus',
        'syll2':'MBA I syllabus','syll5':'MTech CSE II syllabus'}
records=[]

def refresh():
    for name,url in sources.items():
        time.sleep(.7)
        try:
            r=requests.get(url,timeout=45,allow_redirects=False)
            if r.status_code!=200 or (name.endswith('.pdf') and not r.content.startswith(b'%PDF')):
                print('Unavailable',url)
                continue
            Path(name).write_bytes(r.content)
            Path(name+'.txt').unlink(missing_ok=True)
        except requests.RequestException:
            print('Fetch failed',url)
    with ThreadPoolExecutor(2) as pool:
        list(pool.map(collect,['lms','moodle']))

def faculty(name,url):
    dept=url.rstrip('/').split('/')[-1]
    if dept=='faculty': dept=url.split('/')[-3].upper()
    s=BeautifulSoup(Path(name).read_bytes(),'html.parser',from_encoding='utf8')
    rows=[[x.get_text(' ',strip=True) for x in tr.select('td')][1:3] for tr in s.select('tbody tr')]
    rows.extend([h.get_text(strip=True),h.find_next_sibling('p').get_text(' ',strip=True)]
                for h in s.select('.card-body h2') if h.find_next_sibling('p'))
    for row in rows:
        if len(row)==2 and row[0]:
            records.append(['faculty',dept.replace('_',' '),' — '.join(row),url])

def document(name,url):
    key=Path(name).stem
    path=Path(name+'.txt')
    if not path.exists():
        path.write_text('\f'.join(' '.join(p.extract_text().split()) for p in pypdf.PdfReader(name).pages),'utf8')
    for i,page in enumerate(path.read_text('utf8').split('\f'),1):
        page=re.sub(r'^Academic Rules and Regulations Governing .*?Programs \d+ ','',page)
        page=unicodedata.normalize('NFKC',page).replace('\x00','�')
        page=page.replace('Ins�tute','Institute').replace('�me','time').replace('a�endance','attendance')
        page=re.sub(r'\b[6-9]\d{9}\b','[phone omitted]',page)
        words=page.split()
        for start in range(0,len(words),98):
            chunk=' '.join(words[start:start+125])
            if len(chunk)<45: continue
            records.append([key,labels[key]+' · PDF '+str(i),chunk,url+'#page='+str(i)])
            if start+125>=len(words): break

if '--offline' not in sys.argv:
    fetch_site('site')
    if '--site-only' not in sys.argv: refresh()
site_cache=Path('site/records.json')
if '--offline' not in sys.argv or not site_cache.exists():
    site_cache.write_text(json.dumps(list(site_records('site',set(sources.values())))),'utf8')
records.extend(json.loads(site_cache.read_text('utf8')))
records.append(['conduct','Student Discipline Policy 2026–27 · Appendix A, item 29 · PDF 5',
    'For public displays of affection, the listed measures include notifying parents, suspension from classes, suspension or removal from the hostel, and exclusion from placements.',
    'https://www.kiet.edu/assets/docs/governance/Student%20Discipline%20Policy.pdf#page=5'])
for name,url in sources.items():
    if not Path(name).exists(): continue
    (document if name.endswith('.pdf') else faculty)(name,url)
for host in ['lms','moodle']:
    for folder,title,teachers,url in json.loads(Path(host+'.json').read_text('utf8')):
        if re.fullmatch(r'http://'+host+r'\.kiet\.edu/moodle/course/(index\.php\?categoryid=|view\.php\?id=)\d+',url):
            records.append(['course' if 'view.php' in url else 'folder',folder or 'Moodle',title+(' · '+', '.join(teachers) if teachers else ''),url])
reviewed=json.loads((here/'reviewed.json').read_text())
verified=[Path(n).stem for n,digest in reviewed.items() if Path(n).exists()
          and hashlib.sha256(Path(n).read_bytes()).hexdigest()==digest]
data=dict(rows=records,vectors=embed(records),urls={k:v for k,v in sources.items() if Path(k).exists()},
          verified=verified,date=str(date.today()))
payload=json.dumps(data,ensure_ascii=False).replace('<',r'\u003c')
engine='\n'.join((here/n).read_text('utf8') for n in ['vector.js','search.js'])
html=(here/'template.html').read_text('utf8').replace('/*ENGINE*/',engine).replace('/*DATA*/',payload)
out=here.parent/'frontend/public/mentor.html'
out.parent.mkdir(exist_ok=True)
out.write_text(html,'utf8')
(here/'index.json').write_text(payload,'utf8')
from collections import Counter
print(Counter(r[0] for r in records))
