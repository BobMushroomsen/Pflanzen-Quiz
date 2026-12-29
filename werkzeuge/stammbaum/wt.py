import wp,json,urllib.parse,time
P=json.load(open('data/app.json'))
def fetch(titles,out):
    res={}
    for i in range(0,len(titles),50):
        c={}
        while 1:
            r=wp.api(tries=15,action="query",prop="revisions|categories",rvprop="content|timestamp",rvslots="main",titles="|".join(titles[i:i+50]),redirects=1,cllimit="max",clshow="!hidden",**c)
            q=r['query']; m={x['to']:x['from'] for x in q.get('redirects',[])}; m2={x['to']:x['from'] for x in q.get('normalized',[])}
            for p in q['pages']:
                e=res.setdefault(p['title'],dict(von=[],cat=[]))
                e['miss']=p.get('missing',False)
                if p.get('revisions'): e['t']=p['revisions'][0]['slots']['main']['content']; e['ts']=p['revisions'][0]['timestamp']
                e['cat']+=[c['title'][10:] for c in p.get('categories',[])]
            for x in q.get('redirects',[]):
                if x['to'] in res and x['from'] not in res[x['to']]['von']: res[x['to']]['von'].append(x['from'])
            if 'continue' not in r: break
            c={k:v for k,v in r['continue'].items()}
        print(i,len(res),flush=True)
        json.dump(res,open(out,'w'),ensure_ascii=False)
fetch(sorted({p['familieLat'] for p in P}|{p['ordnungLat'] for p in P}|{'Araucariales'}),'data/wp_fam.json')
fetch(sorted({urllib.parse.unquote(p['quelle'].split('/wiki/')[1]).replace('_',' ').split('#')[0] for p in P}),'data/wp_art.json')
