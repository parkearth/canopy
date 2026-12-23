"""Run in website root: python tools/districts.py TOWN_MOI_1140318.shp [city]"""
import json,sys,shapefile,shapely as g,numpy as np
from shapely.affinity import affine_transform
from pathlib import Path
from collections import defaultdict
def read(p):return json.loads(Path(p).read_text(encoding='utf8'))
def write(p,a):
 p=Path(p);p.parent.mkdir(exist_ok=True,parents=True);p.write_text(json.dumps(a,ensure_ascii=False,separators=(',',':')),encoding='utf8')
parks='民生公園 象山公園 大安森林公園 榮星花園公園 二二八和平公園 建成公園 青年公園 文山森林公園 南港公園 碧湖公園 士林官邸公園 復興公園'.split()
poly={}
for sr in shapefile.Reader(sys.argv[1]).iterShapeRecords():
 if sr.record[2]!='臺北市':continue
 i=int(sr.record[1][-3:])//10
 p=affine_transform(g.geometry.shape(sr.shape.__geo_interface__),[100900,0,0,-110800,-121.53*100900,25.03*110800])
 poly[i]=(p,sr.record[3])
assert len(poly)==12
Q=range(1,13)
def flatten(line):return [round(x,1) for pt in line.coords for x in pt]
def split(rows,flip=False):
 coords=np.array([[r[0],-r[1] if flip else r[1]] for r in rows])
 out=np.zeros(len(rows),int)
 for i in Q:out[g.intersects_xy(poly[i][0],*coords.T)]=i
 for j in np.where(out==0)[0]:
  pt=g.Point(coords[j]);out[j]=min(Q,key=lambda i:poly[i][0].distance(pt))
 res=defaultdict(list)
 for i,r in zip(out,rows):res[int(i)].append(r)
 return res
d,t=read('trees.json');trees=split(t,True);wild=split(read('fauna.json'))
lights=split([r for k in read('lamps/index.json') for r in read('lamps/'+k+'.json')])
city=Path(sys.argv[2] if len(sys.argv)>2 else 'city')
tiles={k:read(city/(k+'.json')) for k in read(city/'index.json')}
meta=[];names={};places=defaultdict(dict)
for i in Q:
 p,name=poly[i];g.prepare(p)
 folder=Path('zones')/str(i)
 pack=trees[i];ids={};a=[];points=[];park=parks[i-1]
 for r in pack:
  if r[2]!=2:
   points.append([round(r[0]),round(-r[1])])
   if d[r[5]]==park:a.append(points[-1])
   names.setdefault(d[r[6]],defaultdict(int))[i]+=1
   places[d[r[5]]][i]=1
  for j in (4,5,6,9,10,11):r[j]=ids.setdefault(r[j],len(ids))
 center=np.median(a,axis=0)
 anchor=min(a,key=lambda u:sum((u-center)**2))
 write(folder/'trees.json',[[d[k] for k in ids],pack])
 write(folder/'fauna.json',wild[i]);la=defaultdict(list)
 for r in lights[i]:la[str(int(r[0]//2000))+'_'+str(int(r[1]//2000))].append(r)
 for k,r in la.items():write(folder/'lamps'/(k+'.json'),r)
 write(folder/'lamps/index.json',list(la))
 keys=[];seen=set();overview=[[],[],[]]
 for k,tile in tiles.items():
  x,y=[int(n)*1000 for n in k.split('_')]
  if not p.intersects(g.box(x-40,y-40,x+1040,y+1040)):continue
  result=[[],[],[]]
  inner=p.contains(g.box(x,y,x+1000,y+1000))
  for idx,arr in enumerate(tile):
   for r in arr:
    pts=r[-1]
    if not inner:
     b=g.box(min(pts[::2])/10,min(pts[1::2])/10,max(pts[::2])/10,max(pts[1::2])/10)
     if not p.intersects(b):continue
    result[idx].append(r)
    if r[0] in seen:continue
    seen.add(r[0])
    if idx==0:
     overview[0].extend([round(pts[0]/10),round(pts[1]/10)])
    elif idx==2 or r[1]==2:
     line=g.LineString(np.array(pts).reshape(-1,2)/10).simplify(9)
     if line.length>65:overview[idx].append([r[1],[round(v) for v in flatten(line)]])
  if any(result):keys.append(k);write(folder/'city'/(k+'.json'),result)
 write(folder/'city/index.json',keys)
 write(folder/'map.json',overview)
 c=g.maximum_inscribed_circle(p,tolerance=10).coords[0]
 adj=[j for j in Q if j!=i and p.boundary.intersection(poly[j][0].boundary).length>5]
 meta.append(dict(id=i,name=name,park=park,home=anchor,n=len(points),lamps=len(lights[i]),sites=len(wild[i]),adj=adj,center=list(map(round,c)),bounds=list(map(round,p.bounds)),ring=flatten(p.simplify(3).exterior)))
 print(i,name,anchor,len(points),len(lights[i]),len(wild[i]),adj)
write('zones/index.json',meta)
write('zones/find.json',[names,{k:list(v) for k,v in places.items() if k}])
