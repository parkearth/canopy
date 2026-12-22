import osmium,json,sys
ways=[]
class Scan(osmium.SimpleHandler):
 def way(self,w):
  t=w.tags
  h=t.get('highway')
  if not h or h in ('proposed','construction','elevator','platform'):return
  if not (t.get('tunnel') not in (None,'no','culvert') or t.get('location')=='underground' or t.get('level','').startswith('-') or t.get('layer','').startswith('-') or '地下道' in t.get('name','')):return
  if not w.nodes or not w.nodes[0].location.valid():return
  n=w.nodes[0]
  if not(121.42<n.lon<121.71 and 24.92<n.lat<25.25):return
  pts=[[round((q.lon-121.53)*100900,2),round((25.03-q.lat)*110800,2)] for q in w.nodes if q.location.valid()]
  if len(pts)>1:ways.append([w.id,h,t.get('name',''),t.get('tunnel',''),t.get('layer',''),t.get('level',''),t.get('location',''),pts])
Scan().apply_file(sys.argv[1],locations=True,idx='flex_mem')
json.dump(ways,open('tools/underground.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(ways))
