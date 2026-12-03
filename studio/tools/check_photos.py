"""Measure every shortlist photo (cached by URL in data/photo-sizes.json) and mark photo_ok (shorter side >= 500 px)."""
import json, os, subprocess, tempfile, concurrent.futures as cf
WF=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T=json.load(open(f'{WF}/data/top-500.json')); cache_f=f'{WF}/data/photo-sizes.json'
cache=json.load(open(cache_f)) if os.path.exists(cache_f) else {}
tmp=tempfile.mkdtemp()
def size(u):
    o=os.path.join(tmp,str(abs(hash(u))))
    subprocess.run(['curl','-sL','--max-time','25','-A','Mozilla/5.0 (Macintosh) AppleWebKit/537.36 Chrome/130 Safari/537.36','-o',o,u])
    out=subprocess.run(['sips','-g','pixelWidth','-g','pixelHeight',o],capture_output=True,text=True).stdout
    v=[l.split(':')[1].strip() for l in out.split('\n') if 'pixel' in l]
    try: return u,min(int(v[0]),int(v[1]))
    except Exception: return u,0
todo=[p['img'] for p in T['products'] if p['img'] not in cache]
with cf.ThreadPoolExecutor(16) as ex:
    for u,s in ex.map(size,todo): cache[u]=s
json.dump(cache,open(cache_f,'w'))
for p in T['products']: p['img_px']=cache.get(p['img'],0); p['photo_ok']=p['img_px']>=500
json.dump(T,open(f'{WF}/data/top-500.json','w'),ensure_ascii=False,indent=1)
print('photo ok',sum(p['photo_ok'] for p in T['products']),'of',len(T['products']))
