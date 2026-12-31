"""Build OSM structure and entrance overlays. python tools/relief/net313.py taiwan.osm.pbf roads.json"""
import osmium,sys,json,re,collections,math
from shapely import Polygon,Point,LineString
from pathlib import Path
from shapely.prepared import prep
districts=json.load(open('zones/index.json'))
zones=[prep(Polygon(list(zip(d['ring'][::2],d['ring'][1::2]))).buffer(170)) for d in districts]
city=prep(Polygon([(-10100,-22000),(15000,-22000),(15000,9000),(-10100,9000)]))
data=[[] for _ in zones]
counts=collections.Counter()
roadlines=[];levees=[]
def xy(n):return [round((n.lon-121.53)*100900,1),round((25.03-n.lat)*110800,1)]
def within(n):return 121.43<n.lon<121.68 and 24.95<n.lat<25.23
def store(kind,geom,row):
 found=False
 for i,p in enumerate(zones):
  if p.intersects(geom):
   data[i].append(row);found=True
 if found:counts[kind]+=1
def num(s):
 m=re.match(r'^([0-9]+(?:\.[0-9]+)?)',s or '')
 return float(m[1]) if m else 0
f=osmium.FileProcessor(sys.argv[1]).with_locations('flex_mem').with_filter(osmium.filter.KeyFilter('entrance','bridge','tunnel','footway','man_made','embankment','waterway','location','highway'))
for w in f:
 if w.is_node():
  if 'entrance' in w.tags and within(w) and w.tags['entrance'] in ('yes','main','staircase','home','shop'):
   pt=xy(w);store('e',Point(pt),['e',w.id,1 if w.tags['entrance']=='main' else 0,0,pt])
  continue
 if not w.is_way() or len(w.nodes)<2 or not w.nodes[0].location.valid() or not within(w.nodes[0]):continue
 t=w.tags;h=t.get('highway')
 if h in ('construction','proposed','abandoned','elevator','platform'):continue
 walk=h in ('footway','steps','path','pedestrian','cycleway')
 width=num(t.get('width'))
 if h and t.get('bridge') not in (None,'no'):k='b'
 elif h and (t.get('tunnel') not in (None,'no','building_passage','culvert') or t.get('location')=='underground'):k='u'
 elif t.get('man_made') in ('dyke','dike','embankment') or t.get('waterway')=='dyke' or t.get('embankment')=='dyke':k='l'
 elif h=='footway' and t.get('footway')=='sidewalk':k='s'
 elif h in ('primary','secondary','tertiary','residential','unclassified','trunk','motorway'):k='r'
 else:continue
 pts=[xy(q) for q in w.nodes if q.location.valid()]
 if len(pts)<2:continue
 g=LineString(pts)
 if g.length<.5:continue
 width=width or (2.2 if walk else 3.15*(num(t.get('lanes')) or (3 if h in ('primary','trunk','motorway') else 2)))
 layer=min(4,max(1,int(num(t.get('layer','').lstrip('-')))))
 if k=='r': 
  if any(z.intersects(g) for z in zones):roadlines.append(pts)
  continue
 if k=='l':levees.append(pts)
 row=[k,w.id,round(min(20,max(1,width)),1),layer,pts,int(walk),t.get('name','')[:35]]
 store(k,g,row)
print(counts,len(roadlines),flush=True)
for i,d in enumerate(districts):
 Path('zones/%d/net313.json'%d['id']).write_text(json.dumps(data[i],ensure_ascii=False,separators=(',',':')))
Path('zones/structures313.json').write_text(json.dumps(counts))
Path(sys.argv[2]).write_text(json.dumps([roadlines,levees],separators=(',',':')))
