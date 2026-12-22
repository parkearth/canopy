"""Run on unfiltered official lamp tiles, before startup.py."""
import json,collections,pathlib,math
import shapely as geo
import numpy as np
from scipy.spatial import cKDTree
def read(n):return json.loads(pathlib.Path(n+'.json').read_text('utf8'))
def write(n,a):pathlib.Path(n+'.json').write_text(json.dumps(a,ensure_ascii=False,separators=(',',':')),encoding='utf8')
tiles=read('lamps/index')
raw=[(k,r) for k in tiles for r in read('lamps/'+k)]
if len(raw)<145919:raise SystemExit("Restore raw tiles with lamps.py first")
xy=np.array([r[:2] for k,r in raw])
def point(x,y):
 try:
  x,y=float(x),float(y)
  if 121.42<x<121.71 and 24.92<y<25.25:return ((x-121.53)*100900,(25.03-y)*110800)
 except (TypeError,ValueError):pass
def width(w,default):
 try:return min(20,max(3,float(w)/2+3))
 except:return default
shapes=[];log=[]
def add(name,pts,w,L,center):
 pts=[p for p in pts if p]
 line=geo.LineString(pts) if len(pts)>=2 else None
 if line and line.length>0 and .45*L<=line.length<=1.6*L+15:
  shapes.append(line.buffer(w));log.append([name,'入口連線',round(line.length),w])
 else:
  log.append([name,'點位核對',len(pts),w])
  for p in pts+([center] if center else []):shapes.append(geo.Point(p).buffer(w))
for a in read('tools/passages'):
 pts=[point(i.get('Longitude_exit'),i.get('Latitude_exit')) for i in a.get('Exits') or []]
 add(a['Nether_name'],pts,width(a['MaxWidth'],7),float(a['Length'] or 0),point(a['Obj_Longitude'],a['Obj_Latitude']))
for a in read('tools/taipei-tunnels'):
 for r in a['Lines']:
  pts=[point(r['Longitude_'+k],r['Latitude_'+k]) for k in ('start','end')]
  add(a['tunnel_name'],pts,width(r['TunnelWidth'],9),float(r['TotalLength'] or 0),point(a['Obj_Longitude'],a['Obj_Latitude']))
def inside(shapes):
 mask=np.zeros(len(raw),bool)
 mask[geo.STRtree(shapes).query(geo.points(xy),predicate='intersects')[0]]=True
 return mask
official=inside(shapes)
ways=[]
for id,h,name,tunnel,layer,level,loc,pts in read('tools/underground'):
 if tunnel=='building_passage':continue
 if not(tunnel in ('yes','1','y') or loc=='underground' or level.startswith('-') or '地下道' in name or '隧道' in name or (layer.startswith('-') and h in ('footway','steps','corridor'))):continue
 w=6 if h in ('footway','steps','path','corridor','pedestrian','cycleway') else 12
 ways.append(geo.LineString(pts).buffer(w))
mapped=inside(ways)
zone=official|mapped
tree=cKDTree(xy)
def bulb(i):
 r=raw[i][1]
 return r[6][0] if r[6] else None
def series(i):
 # Only consider rows of nearby lamps of the same fixture type and wattage.
 adj=[j for j in tree.query_ball_point(xy[i],18) if j!=i and zone[j] and bulb(i) and bulb(i)==bulb(j) and np.linalg.norm(xy[j]-xy[i])>.35]
 if len(adj)<2:return False
 d=xy[adj]-xy[i]
 lengths=np.linalg.norm(d,axis=1)
 if (lengths<=12).sum()>=3:return True
 # A straight run, including endpoints. Avoid unrelated crossing pairs.
 for k in range(len(adj)):
  lateral=abs(d[:,0]*d[k,1]-d[:,1]*d[k,0])/lengths[k]
  gaps=np.diff(sorted([0]+list((d@d[k]/lengths[k])[lateral<1.9])))
  if (gaps>0.35).sum()>=2 and gaps.max()<=10.5:return True
 return False
out={k:[] for k in tiles};stats=collections.defaultdict(collections.Counter);site=collections.Counter();hidden=[]
for i,(k,r) in enumerate(raw):
 x,z,serial,district,n,h,kinds,year,updated=r
 if zone[i] and series(i):
  reason='路廊密集列';hidden.append([x,z,serial,district,int(official[i]),int(mapped[i])])
 else:
  reason='保留' if 2<=h<=35 else '保留估高'
  out[k].append(r)
 stats[district][reason]+=1
 if abs(x-3525.9)<=525 and abs(z+694.34)<=525:site[reason]+=1
total=sum(stats.values(),collections.Counter())
print(total,site,collections.Counter(x[1] for x in log))
for k in tiles:write('lamps/'+k,out[k])
write('tools/report',dict(treeArea=site,total=total,districts=dict(stats),segments=len(ways),official=int(sum(official)),mapped=int(sum(mapped)),union=int(sum(zone)),geometry=log))
write('tools/omitted',hidden)
