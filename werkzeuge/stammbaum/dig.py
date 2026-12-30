import json,re
def clean(t):
    t=re.sub(r'<!--.*?-->|<ref[^>/]*/>|<ref.*?</ref>|<gallery.*?</gallery>','',t,flags=re.S)
    for _ in range(4): t=re.sub(r'\{\{(?!Blütenformel)[^{}]*\}\}','',t)
    t=re.sub(r'\[\[(?:Datei|File|Bild|Image):(?:[^\[\]]|\[\[[^\]]*\]\])*\]\]','',t)
    t=re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]',r'\1',t); t=re.sub(r"'''?|<[^>]+>|\[https?\S+ ?([^\]]*)\]",r'',t)
    return t
if __name__=='__main__':
    f=json.load(open('data/wp_fam.json')); P=json.load(open('data/app.json'))
    fams=list(dict.fromkeys(p['familieLat'] for p in P))
    for l in fams:
        e=next(((k,v) for k,v in f.items() if l in v['von'] or k==l),None)
        if not e or e[1].get('miss'): print('###',l,'FEHLT'); continue
        t=clean(e[1]['t']); print('###',l,'|',e[0])
        S=re.split(r'(?<=[a-zäöüß0-9)\]])\. +(?=[A-ZÄÖÜ])|\n',t)
        c=[s.strip() for s in S if re.search(r'\d.*Gattungen',s) and re.search(r'Arten',s)][:2]
        print('N:',' // '.join(x[:260] for x in c))
        print('F:',' ; '.join(x.strip()[:170] for x in re.findall(r'\{\{Blütenformel[^}]*\}\}|<math>.*?</math>',e[1]['t']))[:330])
        for tag,pat,n in(('V',r'\n=+ *[^=\n]*(?:Verbreitung|Vorkommen)[^=\n]*=+\n+(.*?)(?=\n=|\Z)',260),('I',r'\n=+ *[^=\n]*(?:Inhaltsstoff|Chemi)[^=\n]*=+\n+(.*?)(?=\n=|\Z)',260)):
            m=re.search(pat,t,re.S); print(tag+':',re.sub(r'\s+',' ',m.group(1))[:n] if m else '-')
        m=[s.strip() for s in S if re.search(r'Laubblätter|Blätter|Wedel',s)][:2]; print('B:',' // '.join(x[:190] for x in m))
