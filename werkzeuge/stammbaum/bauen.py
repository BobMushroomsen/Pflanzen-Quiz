import json,re,os,html
from dig import clean; import tags as T
P=T.P;I=T.I;H=T.H;F=json.load(open('data/wp_fam.json'));TH=json.load(open('data/thome.json'))
IDS=json.load(open('data/ids.json')) if os.path.exists('data/ids.json') else {}
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../stammbaum/')
def txt(s):
    s=html.unescape(clean(s)); s=re.sub(r'\{\|.*?\|\}|\{\{.*?\}\}','',s,flags=re.S); s=re.sub(r'^[\*#:;|!].*$|^=+.*=+$','',s,flags=re.M)
    s=re.sub(r'\(\s*[,;]*\s*\)','',s); s=re.sub(r'\s+([,.;)])',r'\1',re.sub(r'\s+',' ',s)); return re.sub(r'\(\s+','(',s).strip()
AB=r'(?<!\bca)(?<!\bz\. B)(?<!\bbzw)(?<!\bsubsp)(?<!\bvar)(?<!\bSt)(?<!\bNr)(?<!\bet al)(?<! [A-Z])(?<!\d)'
def kurz(s,n):
    out=''
    for x in re.split(AB+r'\. +(?=[A-ZÄÖÜ])',s):
        x=x.strip(); x=x if x.endswith('.') else x+'.'
        if out and len(out)+len(x)>n: break
        out+=(' ' if out else '')+x
        if len(out)>n*.75: break
    return out if 20<len(out)<=n*1.7 else ''
def sec(t,pat):
    m=re.search(r'\n(=+) *[^=\n]*(?:'+pat+r')[^=\n]*=+ *\n(.*?)(?=\n=|\Z)',t,re.S)
    return txt(m.group(2)) if m else ''
# --- Baum ---
L=[l.rstrip('\n') for l in open('rueckgrat.txt')]
root=dict(r='kingdom',n='Plantae',d='Pflanzen',k=[]); st=[(-1,root)]
have={p['familieLat']:p['familieDe'] for p in P}
for l in L:
    ind=len(l)-len(l.lstrip()); a=l.strip().split('|')
    while st[-1][0]>=ind: st.pop()
    nd=dict(r=a[0],n=a[1],d=a[2],k=[])
    if a[0]=='order': nd['alle']=a[3].split(); nd['k']=[dict(r='family',n=f,d=have[f],k=[]) for f in a[3].split() if f in have]
    st[-1][1]['k'].append(nd); st.append((ind,nd))
def prune(n):
    if n['r']=='family': return n
    k=[c for c in (prune(c) for c in n['k']) if c]; n['k']=k
    if not k: return None
    if n['r']=='clade' and len(k)==1:
        # Von zwei Kladen gleichen Inhalts bleibt der gebräuchlichere Name.
        if k[0]['r']=='clade' and ' + ' not in n['n'] and (' + ' in k[0]['n'] or n['n']=='Lamiidae'): k[0].update(n=n['n'],d=n['d'])
        return k[0]
    return n
# Kronengruppen, die nach dem Kürzen nur noch einen Ast haben, fallen weg.
prune(root)
UF={'Acer':'Hippocastanoideae','Aesculus':'Hippocastanoideae','Koelreuteria':'Sapindoideae','Betula':'Betuloideae','Alnus':'Betuloideae','Corylus':'Coryloideae','Carpinus':'Coryloideae','Fagus':'Fagoideae','Quercus':'Quercoideae','Castanea':'Quercoideae','Juglans':'Juglandoideae','Lythrum':'Lythroideae','Oenothera':'Onagroideae','Epilobium':'Onagroideae','Fuchsia':'Onagroideae','Philadelphus':'Hydrangeoideae','Hydrangea':'Hydrangeoideae','Vitis':'Vitoideae','Parthenocissus':'Vitoideae','Viola':'Violoideae','Daphne':'Thymelaeoideae','Bryonia':'Cucurbitoideae','Deschampsia':'Pooideae','Avenella':'Pooideae','Triticosecale':'Pooideae','Sinapis':'Brassicoideae','Rosa':'Rosoideae'}
NICHT={'Petunia × atkinsiana','Rosa × hybrida','Iris × germanica','Viola cornuta','Papaver somniferum','Castanea sativa','Pinus nigra','Pyrus communis','Crocus vernus'}
MEHR={'Persicaria maculosa'}
KEINOBST={'Ginkgo biloba','Prunus laurocerasus','Fagopyrum esculentum','Solanum nigrum','Sambucus racemosa','Viburnum opulus','Juniperus communis'}
KEINGEM={'Pteridium aquilinum','Tilia platyphyllos','Papaver rhoeas'}
WILDX={'Robinia pseudoacacia','Galinsoga parviflora','Datura stramonium','Oenothera biennis'}
fam={}
def walk(n):
    if n['r']=='family': fam[n['n']]=n
    for c in n['k']: walk(c)
walk(root)
HERK={'Salix fragilis':'Europa bis Westasien, durch Anpflanzung weit verbreitet.','Pyrus communis':'Kulturform; weltweit in gemäßigten Zonen angebaut, Ausgangsformen aus Europa und Westasien.','Prunus domestica':'Kulturform mit vermutlichem Ursprung in Westasien; weltweit in gemäßigten Zonen angebaut.','Quercus rubra':'Heimisch im östlichen Nordamerika, in Mitteleuropa gepflanzt und eingebürgert.','Acer campestre':'Europa bis Kleinasien und Kaukasus, auch Nordwestafrika.','Malus domestica':'Kulturform, Hauptvorfahr ist der Asiatische Wildapfel aus Zentralasien; weltweit in gemäßigten Zonen angebaut.','Pinus sylvestris':'Europa bis Ostsibirien, eine der am weitesten verbreiteten Kiefern.','Pinus mugo':'Gebirge Mittel- und Südosteuropas, vor allem Alpen, Karpaten und Balkan.','Philadelphus coronarius':'Südeuropa bis Kaukasus; in Mitteleuropa Gartenpflanze.','Humulus lupulus':'Gemäßigtes Eurasien und Nordamerika; in Bayern (Hallertau) großflächig angebaut.','Brassica napus':'Kulturform, entstanden aus Kohl und Rübsen; weltweit in gemäßigten Zonen angebaut.','Vicia faba':'Alte Kulturpflanze aus dem Nahen Osten, Wildform nicht sicher bekannt; weltweit angebaut.','Pisum sativum':'Alte Kulturpflanze aus dem Nahen Osten und Mittelmeerraum; weltweit angebaut.','Urtica urens':'Ursprünglich Eurasien und Nordafrika, heute in gemäßigten Zonen fast weltweit.','Linum usitatissimum':'Kulturpflanze aus dem Nahen Osten; weltweit in gemäßigten Zonen angebaut.','Papaver somniferum':'Kulturpflanze, vermutlich aus dem westlichen Mittelmeerraum.','Zea mays':'Kulturpflanze aus Mexiko; weltweit angebaut.','Triticum aestivum':'Kulturpflanze aus Vorderasien; weltweit angebaut.','Hordeum vulgare':'Kulturpflanze aus Vorderasien; weltweit angebaut.','Secale cereale':'Kulturpflanze aus Vorderasien; Anbau vor allem in Mittel- und Osteuropa.','× Triticosecale':'Kreuzung aus Weizen und Roggen, nur in Kultur; Anbau vor allem in Europa.','Crocus vernus':'Gebirge Mittel- und Südosteuropas; in Gärten gepflanzt und verwildert.','Viola × wittrockiana':'Gartenhybride, nur in Kultur.','Tulipa gesneriana':'Gartentulpen mit Vorfahren aus West- und Zentralasien.','Petunia × atkinsiana':'Gartenhybride, Elternarten aus Südamerika.','Rosa × hybrida':'Sammelname für Gartenrosen, nur in Kultur.','Begonia × semperflorens-cultorum':'Gartenhybride, Elternarten aus Südamerika.','Chrysanthemum × morifolium':'Gartenhybride aus Ostasien.','Tropaeolum majus':'Stammt aus Südamerika (Andenraum); weltweit als Zierpflanze.','Begonia × tuberhybrida':'Gartenhybride, Elternarten aus den Anden.'}
ART={};GDE=dict(Aegopodium='Geißfuß',Agrostemma='Kornraden',Ailanthus='Götterbäume',Alliaria='Knoblauchsrauken',Ammophila='Strandhafer',Anemone='Windröschen',Apera='Windhalme',Arnica='Arnika',Asarum='Haselwurzen',Calluna='Besenheide',Chelidonium='Schöllkräuter',Chrysanthemum='Chrysanthemen',Conium='Schierlinge',Consolida='Feldrittersporne',Cosmos='Schmuckkörbchen',Fagopyrum='Buchweizen',Ficaria='Scharbockskräuter',Frangula='Faulbäume',Fuchsia='Fuchsien',Hamamelis='Zaubernüsse',Hyacinthus='Hyazinthen',Jacobaea='Jakobskräuter',Koelreuteria='Blasenbäume',Matteuccia='Straußenfarne',Metasequoia='Urweltmammutbäume',Molinia='Pfeifengräser',Phacelia='Phazelien',Pisum='Erbsen',Prunus='Steinobst-Gattung Prunus',Rudbeckia='Sonnenhüte',Secale='Roggen',Symphyotrichum='Herbstastern',Thlaspi='Hellerkräuter',Triticosecale='Triticale',Zea='Mais')
GDE['Prunus']='Kirschen, Pflaumen und Verwandte'
GU={}
for p in P:
    h=I[p['id']]['hit']; gen=p['lat'].replace('× ','',1).split()[0] if p['lat'].startswith('×') else p['lat'].split()[0]
    for a in (h[0]['a'] if h else []):
        if a in H and H[a]['r']=='subfamily': GU.setdefault(gen,[]).append(H[a]['n'])
GU={g:max(set(v),key=v.count) for g,v in GU.items()}
for g in T.G.values(): 
    if g['de'] and g['n'] not in GDE: GDE.setdefault(g['n'],g['de'])
for p in P:
    lat=p['lat']; h=I[p['id']]['hit']; h=h[0] if h and lat!='Rosa × hybrida' else None
    gen=lat.replace('× ','',1).split()[0] if lat.startswith('×') else lat.split()[0]
    an=[H[a] for a in h['a'] if a in H] if h else []
    uf=GU.get(gen) or UF.get(gen); tr=next((a['n'] for a in an if a['r']=='tribe'),None)
    akz=T.FIX.get(lat) or (h['n'] if h else None)
    t=T.tags(p)
    if lat in NICHT: t-={'heimisch'}; t-=({'wild'} if lat not in{'Castanea sativa','Papaver somniferum'} else {'wild'})
    if lat in MEHR: t|={'heimisch','wild'}
    if lat in KEINOBST: t-={'obst'}
    if lat in KEINGEM: t-={'gemuese'}
    if lat in WILDX: t|={'wild'}
    if lat=='Platanus × hispanica': t|={'zier'}
    ti,w=T.wp(p); w0=w['t']; ids=IDS.get(ti,{}); g1=lambda k:(ids.get(k) or [None])[0]
    a=dict(g=gen,uf=uf,tr=tr,t=sorted(t),wt=ti,ws=w['ts'][:10],v=kurz(sec(w0,'Verbreitung|Vorkommen'),420),i=h['id'] if h else None)
    s=kurz(sec(w0,'Standort'),300)
    if s and s!=a['v']: a['s']=s
    n=kurz(sec(w0,'Nutzung|Verwendung'),330)
    if n: a['n']=n
    c=kurz(sec(w0,'Inhaltsstoff|Giftigkeit|Toxikologie'),260)
    if c: a['c']=c
    if akz and akz!=lat and akz.replace('× ','')!=lat.replace('× ',''): a['akz']=akz
    for k in('powo','wfo','gbif','col','fw'):
        if g1(k): a[k]=g1(k)
    if p['id'] in TH: x=TH[p['id']][0]; a['z']=[x['u'].split('?')[0],x['s'],x['w'],x['h']]
    if not a['v'] and lat in HERK: a['v']=HERK[lat]; a['vr']=1
    ART[p['id']]={k:v for k,v in a.items() if v}
    f=fam[p['familieLat']]; par=f
    if uf:
        par=next((c for c in f['k'] if c['n']==uf),None)
        if not par: par=dict(r='subfamily',n=uf,d=(next((x['de'] for x in H.values() if x['n']==uf),None) or ''),k=[]); f['k'].append(par)
    gn=next((c for c in par['k'] if c['r']=='genus' and c['n']==gen),None)
    if not gn: gn=dict(r='genus',n=gen,d=GDE.get(gen,''),k=[]); par['k'].append(gn)
    gn['k'].append(dict(r='species',n=lat,d=p['de'],id=p['id']))
for f in fam.values():
    f['k'].sort(key=lambda c:(c['r']!='subfamily',c['n']))
    for u in f['k']:
        u['k'].sort(key=lambda c:c['n'])
        for g in u['k']:
            if g['r']=='genus': g['k'].sort(key=lambda c:c['n'])
FAM={}
for fn in('fam1.txt','fam2.txt'):
    for l in open(fn):
        l=l.rstrip()
        if l.startswith('# '): n,ga,ar,fo=l[2:].split('|',3); cur=FAM[n]=dict(ga=ga,ar=ar,fo=fo)
        elif l: cur[l[0]]=l[3:].strip()
for n,d in FAM.items():
    e=next(((k,v) for k,v in F.items() if (n in v['von'] or k==n) and not v.get('miss')),None)
    if e:
        d['wt']=e[0]; d['ws']=e[1]['ts'][:10]; ids=IDS.get(e[0],{})
        if (ids.get('n') or [''])[0]==n:
            for k in('powo','wfo','gbif','col'):
                if ids.get(k): d[k]=ids[k][0]
META=dict(stand='2026-12-29')
j=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':'))
with open(OUT+'daten.js','w') as o:
    o.write('// Erzeugt mit werkzeuge/stammbaum/bauen.py. Quellen stehen in README.md und in der Anwendung.\n')
    o.write('window.STAMMBAUM = {\nmeta: '+j(META)+',\nbaum: '+j(root)+',\nfamilien: {\n'+',\n'.join(j(k)+': '+j(v) for k,v in FAM.items())+'\n},\narten: {\n'+',\n'.join(j(k)+': '+j(v) for k,v in ART.items())+'\n}\n};\n')
if __name__=='__main__':
    print(os.path.getsize(OUT+'daten.js'),'ohne v',sum(1 for a in ART.values() if not a.get('v')),'ohne uf',sorted({k for k,f in fam.items() if any(c['r']=='genus' for c in f['k'])}))
    print('gemischt',[(f['n'],[c['n'] for c in f['k']]) for f in fam.values() if len({c['r'] for c in f['k']})>1])
    print('ohne v',[p['lat'] for p in P if not ART[p['id']].get('v')])
