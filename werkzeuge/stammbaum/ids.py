import wp,json,tags
P=json.load(open('data/app.json'));f=json.load(open('data/wp_fam.json'))
T=sorted({tags.wp(p)[0] for p in P}|{k for k,v in f.items() if not v.get('miss')}); out={}
for i in range(0,len(T),50):
    r=wp.api("www.wikidata.org",tries=15,action="wbgetentities",sites="dewiki",titles="|".join(T[i:i+50]),props="sitelinks|claims",sitefilter="dewiki")
    for q,e in r['entities'].items():
        if 'missing' in e: continue
        c=e.get('claims',{}); g=lambda p:[s['mainsnak']['datavalue']['value'] for s in c.get(p,[]) if s['mainsnak'].get('datavalue') and s.get('rank')!='deprecated'][:1]
        out[e['sitelinks']['dewiki']['title']]=dict(q=q,n=g('P225'),gbif=g('P846'),powo=g('P5037'),wfo=g('P7715'),col=g('P10585'),fw=g('P6094'))
json.dump(out,open('data/ids.json','w'),ensure_ascii=False); print(len(T),len(out)); print(list(out.items())[:3]); print({k:sum(1 for v in out.values() if v[k]) for k in('gbif','powo','wfo','col','fw')})
