import csv,json,pyproj,math,collections
conv=pyproj.Transformer.from_crs(3826,4326,always_xy=True)
idx={}; rows=[]; seen=set()
def key(x):return idx.setdefault(x,len(idx))
for i,f in enumerate(['TaipeiTree.csv','TaipeiParkTree.csv','TaipeiTreeHole.json']):
 for r in (json.load(open(f)) if i==2 else csv.DictReader(open(f))):
  x,y=map(float,[r['TWD97X'],r['TWD97Y']]);lon,lat=conv.transform(x,y)
  id=r.get('TreeID',r.get('TreeHoleID'))
  if (id,x,y) in seen:continue
  seen.add((id,x,y))
  rows.append([round((lon-121.53)*100900,2),round((lat-25.03)*110800,2),i,id,key(r.get('Dist',r.get('Region'))),key(r.get('ParkName',r.get('Region','')) if i!=2 else '樹穴'),key(r.get('TreeType',r.get('ShapeType'))),float(r.get('TreeHeight',r.get('Length',0)) or 0),float(r.get('Diameter',r.get('Area',0)) or 0),key(r.get('SurveyDate','')),key(r['UpdDate']),key(r.get('RegionRemark',r.get('Remark','')))])
print("Records:",len(rows),"Dictionary:",len(idx))
json.dump([list(idx),rows],open('trees.json','w'),separators=(',',':'),ensure_ascii=False)
