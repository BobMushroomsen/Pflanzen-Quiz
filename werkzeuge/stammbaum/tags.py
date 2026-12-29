import json,re,urllib.parse
P=json.load(open('data/app.json'));A=json.load(open('data/wp_art.json'));I=json.load(open('data/art_inat.json'))
H={t['id']:t for t in json.load(open('data/inat_high.json'))}
G={t['id']:t for t in json.load(open('data/inat_genus.json'))}
nat={t['id'] for t in json.load(open('data/inat_native.json'))}; natn={t['n']:t for t in json.load(open('data/inat_native.json'))}
def wp(p):
    t=urllib.parse.unquote(p['quelle'].split('/wiki/')[1]).replace('_',' ').split('#')[0]
    return next(((k,v) for k,v in A.items() if k==t or t in v['von']),None)
FIX={'Bryonia dioica':'Bryonia cretica','Sinapis arvensis':'Mutarda arvensis','Deschampsia flexuosa':'Avenella flexuosa'}
ACK=set("Triticum aestivum|Triticum spelta|Hordeum vulgare|Secale cereale|Avena sativa|× Triticosecale|Zea mays|Brassica napus|Linum usitatissimum|Helianthus annuus|Vicia faba|Pisum sativum|Fagopyrum esculentum|Papaver somniferum|Humulus lupulus|Phacelia tanacetifolia|Trifolium pratense|Trifolium repens|Lolium perenne|Phleum pratense|Melilotus officinalis|Melilotus albus|Dactylis glomerata|Festuca pratensis".split('|'))
GEM=set("Vicia faba|Pisum sativum|Zea mays|Cichorium intybus|Daucus carota|Brassica napus".split('|'))
KULT=set("Malus domestica|Pyrus communis|Prunus domestica|Prunus cerasus|Prunus avium|Ribes rubrum|Ribes nigrum|Ribes uva-crispa|Rubus idaeus|Rubus fruticosus|Vitis vinifera|Juglans regia|Corylus avellana|Castanea sativa|Hippophae rhamnoides|Sambucus nigra|Vaccinium myrtillus|Humulus lupulus".split('|'))
def tags(p):
    k=wp(p); c=set(k[1]['cat']) if k else set(); h=I[p['id']]['hit']; v=p['verwendung']; T=set()
    n=(h and h[0]['id'] in nat) or FIX.get(p['lat']) in natn or p['lat'] in natn
    if n: T.add('heimisch')
    if p['lat'] in ACK: T.add('acker')
    if p['lat'] in GEM or c&{'Blattgemüse','Wurzelgemüse','Fruchtgemüse','Hülsenfrüchte'}: T.add('gemuese')
    if c&{'Beerenobst','Steinobst','Kernobst','Schalenobst','Wildfrucht'} or p['lat'] in KULT-{'Humulus lupulus'}: T.add('obst')
    if (n or c&{'Wildkraut','Neophyt in Europa'} or 'Wildpflanze' in v) and p['kategorie']!='garten' and p['lat'] not in {'Malus domestica','Triticum aestivum'}: T.add('wild')
    if 'Heilpflanze' in c or re.search(r'Arznei|Heil|Herzmittel|Husten|Beruhig|Gichtmittel|Salbe|Hautpflege|Rotöl',v): T.add('heil')
    if p.get('giftig'): T.add('gift')
    if p['kategorie']=='garten' or c&{'Zierpflanze','Ziergehölz'} or re.search(r'Zier|Fassadengrün|Garten|Parkbaum|Hecken|Schnittblume|Staudenbeet|Bodendecker|Teichpflanze|Stadtbaum|Formschnitt',v): T.add('zier')
    if p['kategorie'] in('laubbaum','nadelbaum','strauch') or p['lat'] in {'Hedera helix','Clematis vitalba','Parthenocissus tricuspidata','Parthenocissus quinquefolia','Vitis vinifera','Wisteria sinensis','Lonicera periclymenum','Solanum dulcamara','Hydrangea macrophylla','Rosa × hybrida','Lavandula angustifolia','Fuchsia × hybrida','Heliotropium arborescens'}: T.add('gehoelz')
    if 'acker' in T or p['lat'] in KULT or 'Acker' in p['lebensraum'] or re.search(r'Futter|Gründüngung|Weidetiere',v) or c&{'Futterpflanze','Getreideart'}: T.add('landw')
    return T
if __name__=='__main__':
    import collections
    R={p['lat']:tags(p) for p in P}
    print('ohne WP',[p['lat'] for p in P if not wp(p)])
    for t in ['acker','gemuese','obst','heimisch','heil','zier','gehoelz','landw','wild']:
        l=[k for k in R if t in R[k]]; print('\n##',t,len(l),', '.join(l) if t in('acker','gemuese','obst') else '')
    print('\nNICHT heimisch:',', '.join(k for k in R if 'heimisch' not in R[k]))
    print('\nweder wild noch zier/acker:',', '.join(k for k in R if not R[k]&{'wild','zier','acker','obst'}))
    print('\nlandw:',', '.join(k for k in R if 'landw' in R[k]))
    print('\ngarten:',', '.join(p['lat'] for p in P if p['kategorie']=='garten'))
    sf=collections.defaultdict(set); 
    for p in P:
        h=I[p['id']]['hit']
        s=[H[a]['n'] for a in (h[0]['a'] if h else []) if a in H and H[a]['r']=='subfamily']; f=[H[a]['n'] for a in (h[0]['a'] if h else []) if a in H and H[a]['r']=='family']
        if h and f!=[p['familieLat']]: print('FAM',p['lat'],f,p['familieLat'])
        sf[p['familieLat']].add((s or ['-'])[0])
    print({k:v for k,v in sf.items()})
