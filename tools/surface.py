"""Screen the full set of original lamp tiles. Run only after lamps.py."""
import json,collections,pathlib
import shapely as geo
import numpy as np
from scipy.spatial import cKDTree
def read(n):return json.loads(pathlib.Path(n+'.json').read_text('utf8'))
def write(n,a):pathlib.Path(n+'.json').write_text(json.dumps(a,ensure_ascii=False,separators=(',',':')),encoding='utf8')
tiles=read('lamps/index')
raw=[(k,r) for k in tiles for r in read('lamps/'+k)]
if all(2<=r[5]<=35 for _,r in raw):raise SystemExit("Already filtered. Rebuild original tiles with tools/lamps.py before screening.")
xy=np.array([r[:2] for k,r in raw])
ways=[w for w in read('tools/underground') if w[3]!='building_passage' and
 (w[3] in ('yes','1','y') or w[6]=='underground' or w[5].startswith('-') or '地下道' in w[2] or w[4].startswith('-'))]
lines=geo.STRtree([geo.LineString(w[-1]) for w in ways])
idx,dist=lines.query_nearest(geo.points(xy),return_distance=True,all_matches=False)
near=np.full(len(raw),np.inf)
near[idx[0]]=dist
height=np.array([2<=r[5]<=35 for k,r in raw])
dense=np.zeros(len(raw),bool)
dense[height]=cKDTree(xy[height]).query(xy[height],k=5)[0][:,4]<9
out={k:[] for k in tiles}
stats=collections.defaultdict(collections.Counter)
case=collections.Counter()
treesite=collections.Counter()
for i,(k,r) in enumerate(raw):
 x,z,serial,district,n,h,kinds,year,updated=r
 if not height[i]:reason='無可靠桿高'
 elif near[i]<=15 and (dense[i] or not year or h<=2.5 or (kinds and kinds[0][1] in (37.5,235))):reason='地下路廊疑似燈具'
 elif dense[i]:reason='密集燈列'
 else:
  reason='保留'
  out[k].append(r)
 stats[district][reason]+=1
 if abs(x-3525.9)<=525 and abs(z+694.34)<=525:treesite[reason]+=1
 if 3000<x<3650 and -1400<z<-600:case[reason]+=1
total=sum(stats.values(),collections.Counter())
print(total,case)
for k in tiles:write('lamps/'+k,out[k])
write('tools/report',dict(treeArea=treesite,total=total,districts=dict(stats),sample=case,segments=len(ways),near15=int(sum(near<=15)),invalidNear15=int(sum((near<=15)&~height))))
