from pathlib import Path
from collections import Counter,defaultdict
from scipy.spatial import cKDTree
from shapely.geometry import Polygon,Point
import csv,json,math,re
base=Path(__file__).resolve().parent
root=base.parents[1]; zones=root/'zones'
def save(path,data):path.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf8')
def read(path):return json.loads(path.read_text(encoding='utf8'))
districts=read(zones/'index.json')
geom=[Polygon(list(zip(d['ring'][::2],d['ring'][1::2]))).buffer(0) for d in districts]
alias={'榕':'榕樹','樟':'樟樹','亞歷山大椰子':'亞力山大椰子','垂葉榕':'垂榕','月橘 (七里香)':'月橘','七里香':'月橘','臺灣朴':'朴樹','光臘樹':'光蠟樹','緬梔 (雞蛋花)':'雞蛋花','日本黑松':'黑松','臺東蘇鐵':'臺灣蘇鐵','芒果樹':'芒果'}
def norm(n):
 n=n.strip().replace('台','臺')
 return alias.get(n,n)
trees=[]
for d in districts:
 D,R=read(zones/str(d['id'])/'trees.json')
 for r in R:
  if r[2]!=2:trees.append((r[0],-r[1],d['id'],r[3],norm(D[r[6]]),r[8],D[r[5]],r[7]))
 d['n']=sum(r[2]!=2 for r in R)
index=cKDTree([t[:2] for t in trees])
header,*records=csv.reader((base/'source.csv').open(encoding='utf-8-sig'))
assert len(set(a[0] for a in records))==len(records)
groups=Counter(tuple(a[6:8]) for a in records)
candidates=defaultdict(list);reverse=defaultdict(list);points=[];near=[]
for i,a in enumerate(records):
 x=round((float(a[7])-121.53)*100900,2);z=round((25.03-float(a[6]))*110800,2)
 p=Point(x,z);d=next(d['id'] for d in districts if d['name'] in a[5][:6])
 if geom[d-1].distance(p)>15:d=min(range(1,13),key=lambda j:geom[j-1].distance(p))
 points.append((x,z,d))
 name=norm(a[1]);diam=float(a[3])*100
 nearest=index.query([x,z])[0];same=999
 for j in index.query_ball_point([x,z],65):
  X,Z,zone,tid,n,db,place,h=trees[j]
  distance=math.hypot(X-x,Z-z)
  if n!=name:continue
  same=min(same,distance)
  if distance>24:continue
  error=abs(db-diam)/max(db,diam,1) if db>0 and diam>0 else .38
  loc=place.replace('台','臺') in a[5].replace('台','臺') and len(place)>=3
  score=distance+error*26-3*loc
  candidates[i].append((score,j,distance,error,loc))
  reverse[j].append((score,i))
 candidates[i].sort();near.append((float(nearest),same))
out=defaultdict(list);audit=[];used=set();counts=Counter()
for i,a in enumerate(records):
 x,z,d=points[i];c=candidates[i];tid='';delta=None
 status='review';reason='鄰近樹籍待確認'
 if c:
  sc,j,ds,e,loc=c[0];rev=sorted(reverse[j]);t=trees[j]
  unique=(len(c)==1 or c[1][0]-sc>=3) and rev[0][1]==i and (len(rev)==1 or rev[1][0]-sc>=2)
  if unique and ((ds<=10 and e<=.35) or (ds<=15 and e<=.23) or (loc and ds<=21 and e<=.14)):
   assert t[3] not in used;used.add(t[3])
   x,z,d,tid=t[:4];delta=round(ds,2);status='match';reason='同種、距離及胸徑相符'
  else:reason='候選競合或差異較大'
 if not tid and groups[tuple(a[6:8])]>1:reason='同座標多筆'
 elif not tid and near[i][0]>10 and near[i][1]>55:
  tid='TP-P-'+a[0];status='new';reason='附近未見相符樹籍'
 counts[status]+=1
 out[d].append(dict(a=a,x=x,z=z,id=tid,status=status,delta=delta,name=norm(a[1])))
 best=trees[c[0][1]] if c else None
 audit.append([a[0],a[1],a[5],*a[6:8],districts[d-1]['name'],status,reason,tid,delta,round(near[i][0],2),best[3] if c else '',round(c[0][2],2) if c else '',best[5] if c else '',a[3],len(c)])
for d in districts:
 group=out[d['id']]
 d['protected']=len(group);d['extra']=sum(v['status']=='new' for v in group)
 save(zones/str(d['id'])/'protected.json',group)
save(zones/'index.json',districts)
with (root/'protected-audit.csv').open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.writer(f);w.writerow('保護編號 樹種 地址 緯度 經度 載入區 處理 依據 套用ID 配對距離m 最近樹距m 首選候選ID 候選距離m 候選胸徑cm 保護胸徑m 24m同種候選數'.split());w.writerows(audit)
print(counts,len(trees),len(groups));print([(d['name'],d['protected'],d['extra']) for d in districts])
save(zones/'protected-index.json',{p['a'][0]:[i,p['x'],p['z'],p['a'][1],p['id']] for i,group in out.items() for p in group})
