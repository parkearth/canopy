import osmium,json,re,sys,collections,math,pathlib
cells=collections.defaultdict(lambda:[[],[],[]])
counts=collections.Counter()
def num(x):
 m=re.match(r'^(\d+(?:\.\d+)?)',x or '')
 return float(m[1]) if m else 0
class City(osmium.SimpleHandler):
 def way(self,w):
  if not w.nodes or not w.nodes[0].location.valid():return
  lon=w.nodes[0].lon;lat=w.nodes[0].lat
  if not 121.44<lon<121.68 or not 24.96<lat<25.22:return
  t=w.tags;b=t.get('building');h=t.get('highway')
  if b and b!='no' and w.is_closed() and len(w.nodes)>3:
   z=num(t.get('height'));l=num(t.get('building:levels'))
   source=2 if 2<=z<=600 else 1 if 0<l<=120 else 0
   data=[round(z if source==2 else 3.2*l if source else 9,1),source];i=0
  elif h and h not in ['construction','proposed','raceway','platform','services','rest_area','elevator','abandoned']:
   foot=t.get('foot');walk=h not in ['motorway','motorway_link','trunk','trunk_link','cycleway','busway','bridleway','corridor'] and t.get('access') not in ['private','no','customers','military'] and foot not in ['no','private'] and t.get('indoor')!='yes' and not t.get('tunnel') and not t.get('area')=='yes'
   kind=0 if h in ['footway','pedestrian','path','steps'] else 1 if h in ['residential','living_street','service','unclassified','track','cycleway'] else 2
   data=[kind,int(walk),t.get('name','')];i=1
  elif w.is_closed() and (t.get('leisure') in ['park','garden'] or t.get('natural') in ['water','wood'] or t.get('landuse') in ['forest','grass']):
   data=[int(t.get('natural')=='water'),t.get('name','')];i=2
  else:return
  p=[]
  for n in w.nodes:
   if not n.location.valid():return
   p.extend([round((n.lon-121.53)*1009000),round((25.03-n.lat)*1108000)])
  if len(p)<4:return
  counts[(i,data[1] if i==0 else '')]+=1
  key=(min(p[::2])//10000,min(p[1::2])//10000)
  record=[w.id,*data,p]
  for x in range(key[0],max(p[::2])//10000+1):
   for y in range(key[1],max(p[1::2])//10000+1):
    if -9<=x<=14 and -21<=y<=8:cells[x,y][i].append(record)
City().apply_file(sys.argv[1],locations=True,idx='sparse_mem_array')
pathlib.Path('city').mkdir(exist_ok=True)
for (x,y),c in cells.items():json.dump(c,open(f'city/{x}_{y}.json','w'),ensure_ascii=False,separators=(',',':'))
json.dump([f'{x}_{y}'for x,y in cells],open('city/index.json','w'))
print(counts)
