"""Public student-facing pages from KIET's sitemap. No login, query strings or off-site redirects."""
import json, re, time
from pathlib import Path
from urllib.robotparser import RobotFileParser
from xml.etree import ElementTree
import requests

BASE='https://www.kiet.edu/'
SECTIONS=set('academics about admissions campus-life student-welfare programs placements industry-readiness industry-connect research international faq library grievance equal-opportunity-cell contact-us bus-routes announcements doctoral-program post-doc-program tbi'.split())
def fetch_site(folder):
    folder=Path(folder)
    folder.mkdir(parents=True,exist_ok=True)
    session=requests.Session()
    session.headers['User-Agent']='KIET-Mentor/1.0 (student research)'
    def get(url):
        r=session.get(url,timeout=16,allow_redirects=False)
        if r.status_code!=200: raise ValueError(r.status_code)
        return r.content
    robots=RobotFileParser()
    robots.parse(get(BASE+'robots.txt').decode().splitlines())
    urls=[e.text for e in ElementTree.fromstring(get(BASE+'sitemap.xml')).findall('.//{*}loc')]
    pages={}
    for url in sorted(set(urls),key=lambda x:x!=BASE+'academics/team/'):
        path=url.removeprefix(BASE)
        if not url.startswith(BASE) or not re.fullmatch(r'[\w/-]+',path) or path.split('/')[0] not in SECTIONS:continue
        if not robots.can_fetch('*',url):continue
        time.sleep(max(.65,robots.crawl_delay('*') or 0))
        try:
            body=get(url)
            if b'<html' not in body.lower(): continue
            filename=path.strip('/').replace('/','--')+'.html'
            (folder/filename).write_bytes(body)
            pages[filename]=url
            if len(pages)%25==1: print(len(pages),url,flush=True)
        except (requests.RequestException,ValueError) as e:
            print('Unavailable',url,str(e)[:60],flush=True)
            if str(e) in ('429','503'):break
    if not pages:raise RuntimeError('Empty website crawl')
    (folder/'pages.json').write_text(json.dumps(pages,indent=2),'utf8')
    print('Fetched',len(pages))
if __name__=='__main__':fetch_site('site')
