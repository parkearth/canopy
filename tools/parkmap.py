import json,math,shapely as S
from pathlib import Path
from functools import lru_cache
parks=json.loads(Path('parks.js').read_text()[12:-1])
@lru_cache(48)
def tile(i,j):
 f=Path('city/%s_%s.json'%(i,j))
 return json.loads(f.read_text()) if f.exists() else [[],[],[]]
def context(a):
 x,y=a['c'];points=[a['c']]+[r[:2] for k in 'gmbk' for r in a[k]]
 X,Y=zip(*points)
 x=(min(X)+max(X))/2;y=(min(Y)+max(Y))/2
 w=max(110,(float(a['a'] or 0)/3.14)**.5*1.45,(max(X)-min(X))*.62,(max(Y)-min(Y))*.62)
 w=min(w,1800);x=round(x);y=round(y);w=round(w)
 area=S.box(x-w*1.55,y-w*1.25,x+w*1.55,y+w*1.25)
 keys=set();data=['']*6
 for i in range(math.floor(area.bounds[0]/1000),math.floor(area.bounds[2]/1000)+1):
  for j in range(math.floor(area.bounds[1]/1000),math.floor(area.bounds[3]/1000)+1):
   for t,ar in enumerate(tile(i,j)):
    if t==0:continue
    for id,k,*_,p in ar:
     if id in keys:continue
     keys.add(id)
     if min(p[::2])>area.bounds[2]*10 or max(p[::2])<area.bounds[0]*10 or min(p[1::2])>area.bounds[3]*10 or max(p[1::2])<area.bounds[1]*10:continue
     pts=list(zip(p[::2],p[1::2]))
     if t==2 and len(pts)<4:continue
     shape=(S.Polygon if t==2 else S.LineString)([(a/10,b/10) for a,b in pts])
     try:g=S.clip_by_rect(shape,*area.bounds).simplify(w/185)
     except:continue
     for r in S.get_parts(g):
      if r.is_empty or r.geom_type not in ('Polygon','LineString'):continue
      q=r.exterior if t==2 else r
      data[k if t==2 else k+2]+='M'+' '.join('%s,%s'%(round(a-x),round(b-y)) for a,b in q.coords)+('Z' if t==2 else '')
 return [x,y,w,*data[:5]]
Path('parkmap.js').write_text('const maps='+json.dumps([context(a) for a in parks],separators=(',',':'))+';')
