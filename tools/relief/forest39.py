"""Run from the parent of v390, with tw.pbf, Pillow and osmium installed."""
import osmium,json,math
from PIL import Image, ImageDraw
X,Z=-17000,-24000
cover=Image.new("L",(17000,18000));draw=ImageDraw.Draw(cover)
def point(n):return (round(((n.lon-121.53)*100900-X)/2),round(((25.03-n.lat)*110800-Z)/2))
def ring(r):return [point(n)for n in r]
wood=[];exclude=[];roads=[]
class Land(osmium.SimpleHandler):
 def area(self,a):
  t=a.tags
  kind=255 if t.get('natural') in ('wood','scrub') or t.get('landuse')=='forest' else 50 if t.get('natural') in ('water','bare_rock','scree','wetland') or 'building' in t or t.get('landuse') in ('residential','industrial','commercial','farmland','cemetery','quarry','orchard') or t.get('leisure') in ('pitch','stadium') else 0
  if not kind:return
  for outer in a.outer_rings():
   n=outer[0]
   if not(121.34<n.lon<121.73 and 24.88<n.lat<25.28):continue
   p=ring(outer)
   if len(p)>2:(wood if kind==255 else exclude).append((p,[ring(r) for r in a.inner_rings(outer)]))
 def way(self,w):
  if 'highway' not in w.tags or w.tags.get('tunnel')=='yes':return
  try:
   n=w.nodes[0]
   if 121.34<n.lon<121.73 and 24.88<n.lat<25.28:roads.append((ring(w.nodes),2 if w.tags['highway'] in ['path','steps','footway','track','cycleway','bridleway'] else 4 if w.tags['highway'] in ['residential','service','living_street'] else 7))
  except osmium.InvalidLocationError:pass
Land().apply_file('tw.pbf',locations=True)
for group,col in [(wood,255),(exclude,50)]:
 for p,holes in group:
  draw.polygon(p,fill=col)
  for h in holes:
   if len(h)>2:draw.polygon(h,fill=50)
for p,w in roads:draw.line(p,fill=50,width=w)
print(len(wood),len(exclude),len(roads))
for d in json.load(open('v390/zones/index.json')):
 path='v390/zones/%s/'%d['id']
 x,z,w,h,_=json.load(open(path+'grade.json'))
 i,j=round((x-X)/2),round((z-Z)/2)
 crop=cover.crop((i,j,i+10*w,j+10*h))
 crop.save(path+'cover.png',optimize=True)
 print(d['name'],crop.histogram()[255]*4)
