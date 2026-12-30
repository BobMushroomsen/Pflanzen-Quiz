import json,urllib.request,urllib.parse,time,sys
UA={"User-Agent":"PflanzenStammbaum/0.1 python-urllib"}
def api(host="de.wikipedia.org",tries=8,**p):
    p.update(format="json",formatversion=2,maxlag=5)
    u=f"https://{host}/w/api.php?"+urllib.parse.urlencode(p)
    for a in range(tries):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=40))
        except urllib.error.HTTPError as e:
            w=int(e.headers.get('retry-after') or 5); 
            print(e.code,w,file=sys.stderr); time.sleep(min(w,20)+1)
    raise RuntimeError(u)
