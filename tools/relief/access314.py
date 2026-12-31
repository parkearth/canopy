import sys,json,osmium
ways=[]
for w in osmium.FileProcessor(sys.argv[1]).with_locations('flex_mem').with_filter(osmium.filter.EntityFilter(osmium.osm.WAY)).with_filter(osmium.filter.KeyFilter("highway")):
 if len(w.nodes)<2 or not w.nodes[0].location.valid():continue
 a=w.nodes[0]
 if not 121.43<a.lon<121.68 or not 24.95<a.lat<25.23:continue
 t=w.tags;h=t.get('highway')
 if h in ('construction','proposed','motorway','motorway_link','trunk','trunk_link','platform','elevator','raceway','busway') or t.get('access') in ('private','no','customers') or t.get('foot') in ('private','no','use_sidepath') or t.get('indoor')=='yes':continue
 if h not in ('footway','path','steps','pedestrian','living_street','track') and t.get('foot') not in ('yes','designated','permissive'):continue
 pts=[[round((n.lon-121.53)*100900,1),round((25.03-n.lat)*110800,1)] for n in w.nodes if n.location.valid()]
 if len(pts)>1:ways.append([w.id,h,t.get('name',''),t.get('step_count',''),pts])
print(len(ways))
json.dump(ways,open(sys.argv[2],'w'),ensure_ascii=False)
