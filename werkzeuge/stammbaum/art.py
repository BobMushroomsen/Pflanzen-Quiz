import json,urllib.request,urllib.parse,time,sys
UA={"User-Agent":"PflanzenStammbaum/0.1"}
def get(u):
    for a in range(6):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60))
        except Exception as e: time.sleep(4*(a+1))
P=json.load(open('data/app.json')); out={}
for p in P:
    q=p['lat']
    r=get("https://api.inaturalist.org/v1/taxa?"+urllib.parse.urlencode(dict(q=q,taxon_id=47126,locale='de',per_page=8,is_active='true')))['results']
    s=lambda x:x.replace('×','').replace('  ',' ').strip().lower()
    ex=[t for t in r if s(t['name'])==s(q)] or [t for t in r if s(t.get('matched_term') or '')==s(q)]
    out[p['id']]=dict(q=q,hit=[dict(id=t['id'],n=t['name'],r=t['rank'],a=t['ancestor_ids'],de=t.get('preferred_common_name'),m=t.get('matched_term')) for t in ex[:3]],alt=[(t['name'],t.get('matched_term')) for t in r[:4]] if not ex else [])
    time.sleep(.6)
json.dump(out,open('data/art_inat.json','w'),ensure_ascii=False)
for k,v in out.items():
    if not v['hit'] or v['hit'][0]['n']!=v['q']: print(v['q'],'->',v['hit'][:1],v['alt'])
