import wp,json,re
P=json.load(open('data/app.json')); f=json.load(open('data/wp_fam.json'))
T={}
alt={'Epilobium angustifolium':'Epilobium angustifolium'}
for p in P:
    n=p['lat'].replace('× ','')
    for s in('0','','1'): T[f"File:Illustration {n}{s}.jpg"]=p['id']
names=list(T);out={}
for i in range(0,len(names),50):
    r=wp.api("commons.wikimedia.org",tries=15,action="query",prop="imageinfo",iiprop="url|size|extmetadata",iiurlwidth=500,iiextmetadatafilter="LicenseShortName|Artist|LicenseUrl",titles="|".join(names[i:i+50]))
    for p in r['query']['pages']:
        if p.get('missing') or not p.get('imageinfo'): continue
        ii=p['imageinfo'][0]; m=ii.get('extmetadata',{}); g=lambda k:re.sub('<[^>]+>','',m.get(k,{}).get('value','')).strip()
        out.setdefault(T[p['title']],[]).append(dict(t=p['title'],u=ii['thumburl'],w=ii['thumbwidth'],h=ii['thumbheight'],s=ii['descriptionurl'],l=g('LicenseShortName'),a=g('Artist')[:120]))
json.dump(out,open('data/thome.json','w'),ensure_ascii=False)
fam={p['familieLat'] for p in P}; h={p['familieLat'] for p in P if p['id'] in out}
print(len(out),'Arten',len(h),'Familien; ohne:',fam-h); print(list(out.values())[0]); import collections; print(collections.Counter((x['l'],x['a']) for v in out.values() for x in v).most_common(12))
