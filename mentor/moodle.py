"""Collect anonymous Moodle catalogue entries only. No cookies, logins or personal profiles."""
import re, time, requests, json
from bs4 import BeautifulSoup
from pathlib import Path
from urllib.robotparser import RobotFileParser
from urllib.parse import urljoin
from concurrent.futures import ThreadPoolExecutor

def collect(host,limit=250):
    base='http://'+host+'.kiet.edu/'
    root=base+'moodle/'
    rules=requests.get(base+'robots.txt',timeout=12,allow_redirects=False)
    rp=RobotFileParser()
    if rules.status_code not in (200,404): return []
    rp.parse(rules.text.splitlines() if rules.ok else [])
    queue={root:''}
    if host=='moodle':
        queue[root+'course/index.php?categoryid=2']='INFORMATION TECHNOLOGY'
    courses={}
    seen=set()
    delay=max(1,rp.crawl_delay('*') or 0)
    while queue and len(seen)<limit:
        url=next(iter(queue))
        path=queue.pop(url)
        if url in seen or not rp.can_fetch('*',url): continue
        seen.add(url)
        time.sleep(delay)
        try:
            r=requests.get(url,timeout=12,allow_redirects=False)
            if r.status_code in (429,403,503): break
            if r.status_code!=200: continue
            soup=BeautifulSoup(r.content,'html.parser',from_encoding='utf-8')
            area=soup.select_one('[role="main"]') or soup
            for a in area.select('a[href]'):
                link=urljoin(url,a['href'])
                title=' '.join(a.stripped_strings).strip()
                if re.fullmatch(re.escape(root)+r'course/index\.php\?categoryid=\d+(?:&(?:browse=(?:categories|courses)|page=\d+|perpage=\d+))+',link):
                    if link not in seen and 'page=' in link:queue[link]=path
                    continue
                if not title or not re.fullmatch(re.escape(root)+r'course/(index\.php\?categoryid=|view\.php\?id=)\d+',link): continue
                cat='categoryid=' in link
                if link in courses: continue
                teachers=[]
                box=a.find_parent(class_='coursebox')
                if box and not cat:
                    teachers=[' '.join(t.stripped_strings) for t in box.select('.teachers a')]
                courses[link]=[path,title,teachers,link]
                if cat: queue[link]=(path+' / '+title).strip(' /')
            if len(seen)%10==1: print(host,len(seen),len(courses),flush=True)
            if courses:
                Path(host+'.partial').write_text(json.dumps(list(courses.values())),encoding='utf8')
        except requests.RequestException: continue
    if courses:Path(host+'.partial').replace(host+'.json')
    return list(courses.values())
if __name__=='__main__':
    with ThreadPoolExecutor(2) as pool: list(pool.map(collect,['lms','moodle']))
