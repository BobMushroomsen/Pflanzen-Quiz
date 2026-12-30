import json,urllib.request,time,sys
UA={"User-Agent":"PflanzenStammbaum/0.1"}
def get(u):
    for a in range(6):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60))
        except Exception as e: print(e,file=sys.stderr); time.sleep(5*(a+1))
    raise SystemExit("fail "+u)
def slim(t):
    p=t.get('default_photo') or {}
    return dict(id=t['id'],n=t['name'],r=t['rank'],a=t['ancestor_ids'],de=t.get('preferred_common_name'),x=t.get('extinct'),obs=t['observations_count'],ph=[p.get('url'),p.get('license_code'),p.get('attribution_name') or p.get('attribution')])
def run(rank,base,out):
    res=[];last=0
    while 1:
        d=get(f"https://api.inaturalist.org/v1/taxa?taxon_id=47126&{base}&is_active=true&per_page=200&locale=de&order_by=id&order=asc&id_above={last}")
        r=d['results']
        if not r: break
        res+=[slim(t) for t in r]; last=r[-1]['id']; time.sleep(.9)
    json.dump(res,open(f"data/{out}.json","w"),ensure_ascii=False); print(out,len(res),flush=True)
run('', "rank=phylum,subphylum,class,subclass,superorder,order,suborder,superfamily,family,subfamily,supertribe,tribe","inat_high")
run('', "rank=genus","inat_genus")
# in Deutschland heimisch laut iNaturalist-Checkliste (place 7207), beobachtet
res=[]
for pg in range(1,20):
    d=get(f"https://api.inaturalist.org/v1/observations/species_counts?taxon_id=47126&place_id=7207&native=true&per_page=500&page={pg}&locale=de")
    for x in d['results']: s=slim(x['taxon']); s['c']=x['count']; res.append(s)
    if len(res)>=d['total_results'] or not d['results']: break
    time.sleep(1)
json.dump(res,open("data/inat_native.json","w"),ensure_ascii=False); print("native",len(res),flush=True)
