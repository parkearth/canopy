import osmium,json
f=osmium.FileProcessor('tw.pbf').with_locations().with_filter(osmium.filter.EntityFilter(osmium.osm.WAY)).with_filter(osmium.filter.TagFilter(*[('highway',v) for v in ('footway','pedestrian','steps','path','cycleway','track','service','residential')]))
out=[]
for w in f:
 if w.tags.get('tunnel') in ('yes','building_passage') or w.tags.get('access')=='private':continue
 try:
  if not(121.43<w.nodes[0].lon<121.7 and 24.94<w.nodes[0].lat<25.24):continue
  pts=[[round((n.lon-121.53)*100900,2),round((25.03-n.lat)*110800,2)] for n in w.nodes]
 except:continue
 if len(pts)>1:out.append([w.id,w.tags.get('highway'),w.tags.get('step_count'),w.tags.get('width'),w.tags.get('incline'),w.tags.get('ramp'),pts])
print(len(out));json.dump(out,open('ways38.json','w'))
