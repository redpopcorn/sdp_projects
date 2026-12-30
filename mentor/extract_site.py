import json,re
from pathlib import Path
from bs4 import BeautifulSoup

def clean(text):
    text=re.sub(r'\s+',' ',text).strip()
    return re.sub(r'\b[6-9]\d{9}\b','[phone omitted]',text)

def site_records(folder,existing):
    folder=Path(folder)
    pages=json.loads((folder/'pages.json').read_text('utf8'))
    for name,url in sorted(pages.items()):
        if url in existing: continue
        s=BeautifulSoup((folder/name).read_text('utf8'),'html.parser')
        start=s.select_one('.body-overlay') or s.header
        if not start: continue
        title=clean((s.h1 or s.title).get_text(' ',strip=True))
        if url.endswith('/academics/team/'):
            for byline in s.select('blockquote i'):
                parts=byline.get_text(' ',strip=True).split(',')
                if len(parts)==2 and parts[1].strip()=='Director Academics':
                    yield ['office','Director Academics',clean(parts[0]),url]
            for row in s.select('tbody tr'):
                cells=[clean(x.get_text(' ',strip=True)) for x in row.select('td')]
                if len(cells)>=3 and cells[-2].startswith(('Dr.','Mr.','Ms.','Prof.')):
                    role=re.sub(r'Academics\d+$','Academics',cells[-3])
                    yield ['office',role,cells[-2]+' · '+cells[-1],url]
        if url.endswith('/executive-leadership/leadership/'):
            for node in s.select('.content p:first-child'):
                person=clean(node.get_text(' ',strip=True))
                role=node.find_next_sibling('p')
                if role and re.match(r'^(Dr|Mr|Ms|Prof)\.',person):
                    yield ['office',clean(role.get_text(' ',strip=True)),person,url]
        if '/academics/faculty/' in url and s.select('tbody tr'):
            for row in s.select('tbody tr'):
                cells=[clean(x.get_text(' ',strip=True)) for x in row.select('td')]
                if len(cells)>=3:yield ['faculty',url.split('/')[-2],' — '.join(cells[1:3]),url]
            continue
        content=[]
        for block in start.find_next_siblings():
            if block.name=='footer':break
            if block.name not in ('div','section','main','article'):continue
            for tag in block.select('script,style,nav,form,svg,noscript'):tag.decompose()
            content.append(clean(block.get_text(' ',strip=True)))
        words=' '.join(content).split()
        for i in range(0,len(words),84):
            passage=' '.join(words[i:i+110])
            if len(passage)>45:yield ['web',title,passage,url]
            if i+110>=len(words):break
