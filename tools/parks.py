# python tools/parks.py source_directory (d0...d4) from the website root
import json,csv,sys,math,re,collections,pyproj,unicodedata
from pathlib import Path
root=Path(sys.argv[1])
def read(i):return json.loads((root/f'd{i}').read_text('utf-8-sig'))
def norm(n):return re.sub(r'\s','',unicodedata.normalize('NFKC',n)).replace('台','臺')
def key(d,n):return re.sub(r'\(.*?\)','',norm(d)).rstrip('區')+'區',norm(n)
def pos(lon,lat):
 lon,lat=float(lon),float(lat)
 if lon<50:lon,lat=lat,lon
 assert 121.4<lon<121.7 and 24.94<lat<25.25,(lon,lat)
 return [round((lon-121.53)*100900,1),round((25.03-lat)*110800,1)]
conv=pyproj.Transformer.from_crs(3826,4326,always_xy=True)
P={};other={};logs=[];counts=[]
for a in read(0):
 def f(k):return str(a['pm_'+k] or '').strip()
 d,n=key(f('regions'),f('name'))
 P[d,n]=dict(d=d,n=f('name'),c=pos(f('Longitude'),f('Latitude')),a=f('LandPublicArea'),t=f('type'),s=f('service'),h=[f('opening_stime'),f('opening_etime')],l=f('location'),u=f('unit'),tel=f('phone'),play=f('playtype'),g=[],m=[],b=[],k=[])
assert len(P)==812
for i,k in enumerate('mbkg',1):
 src=read(i) if i<4 else list(csv.DictReader(open(root/'d4',encoding='cp950')))
 seen=set();matched=0
 for r in src:
  sig=tuple(r.values())
  if sig in seen:continue
  seen.add(sig)
  d,n=key(r['行政區'],r['公園名稱'])
  if r['行政區']=='園(信義)' and n=='園(信義)16':d='信義區'
  x,y=('X坐標','Y坐標') if i<4 else ('TW97座標X','TW97座標Y')
  try:p=pos(*conv.transform(float(r[x]),float(r[y])))
  except Exception:logs.append([k,d,n,'座標異常',r[x],r[y]]);continue
  alias=re.sub(r'^\d+號','',n)
  alias={'?公圳公園':'瑠公圳公園','萬慶公園':'景美公園(原萬慶公園)'}.get(alias,alias)
  a=P.get((d,n))
  if not a and (d,alias) in P and math.dist(P[d,alias]['c'],p)<450:a=P[d,alias]
  if not a:
   logs.append([k,d,n,'獨立列示',*p])
   a=other.setdefault((d,n),dict(d=d,n=n,c=p,t='獨立點位',g=[],m=[],b=[],k=[],a='',s='',l='',u='',h=['',''],tel='',play=''))
  if a['t']!='獨立點位' and math.dist(a['c'],p)>1500:logs.append([k,d,n,'距參考點超過1500m',*p]);continue
  val=[r['無障礙出入口名稱'],r['人行道寬度'].strip(),r['坡度'].strip()] if i==4 else [[j[:-2],int(v)] for j,v in r.items() if j.endswith('數量') and int(v or 0)>0]
  a[k].append([*p,*val]);matched+=1
 counts.append([k,len(src),len(seen),matched])
P.update(other)
print(len(P))
print(counts,len(logs),collections.Counter(r[3] for r in logs))
print(collections.Counter((x[1],x[2]) for x in logs).most_common(12))
print([(k,sum(bool(p[k]) for p in P.values())) for k in 'mbkg'])
print('gates',sum(len(set(tuple(x[:2]) for x in p['g'])) for p in P.values()))
print([(k,P['大安區','大安森林公園'][k][:3]) for k in 'mbk'])
with open('tools/parks-review.csv','w',encoding='utf-8-sig') as o:csv.writer(o).writerows([['分類','區','名稱','原因','X','Y']]+logs)
Path('parks.js').write_text('const parks='+json.dumps(list(P.values()),ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')+';')
