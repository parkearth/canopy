"""python tools/address.py TaipeiAddress.csv"""
import csv,re,sys,json,unicodedata,collections,pyproj
from pathlib import Path
out=Path('address');out.mkdir(exist_ok=True)
conv=pyproj.Transformer.from_crs(3826,4326,always_xy=True)
rows=collections.defaultdict(dict)
def clean(t):return re.sub(r'\s+','',unicodedata.normalize('NFKC',t)).replace('台','臺').replace('-','之')
bad=0
with open(sys.argv[1],encoding='utf-8-sig') as f:
 c=csv.reader(f);next(c)
 for total,r in enumerate(c,1):
  try:
   i=int(r[1][-3:])//10;road=clean(r[4] or r[5]);num=clean(''.join(r[6:9])).split('號')[0]
   if not num or not road or i not in range(1,13):raise ValueError()
   xy=(float(r[-2]),float(r[-1]))
   if not (290000<xy[0]<320000 and 2750000<xy[1]<2800000):raise ValueError()
   rows[road].setdefault((i,num),xy)
  except (IndexError,ValueError):bad+=1
index={};files=collections.defaultdict(dict);stats=collections.Counter()
for k,road in enumerate(sorted(rows)):
 b=k%96;index[road]=b;data=[]
 for (i,n),(x,y) in rows[road].items():
  a,c=conv.transform(x,y);data.append([i,n,round((a-121.53)*100900,1),round((25.03-c)*110800,1)]);stats[i]+=1
 files[b][road]=data
def write(k,v):(out/(str(k)+'.json')).write_text(json.dumps(v,ensure_ascii=False,separators=(',',':')),encoding='utf8')
assert len(stats)==12 and sum(stats.values())>150000
write('roads',index)
for k,v in files.items():write(k,v)
print(total,bad,len(index),sum(stats.values()),stats)
