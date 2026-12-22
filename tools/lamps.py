import json,csv,pyproj,math,collections,pathlib,sys
conv=pyproj.Transformer.from_crs(3826,4326,always_xy=True)
tiles=collections.defaultdict(list);bad=0
for r in csv.DictReader(open(sys.argv[1],encoding='utf-8-sig'),skipinitialspace=True):
 lon,lat=conv.transform(float(r['TWD97X']),float(r['TWD97Y']))
 if not 121.4<lon<121.7 or not 24.9<lat<25.3:
  bad+=1;continue
 x,z=round((lon-121.53)*100900,2),round((25.03-lat)*110800,2)
 lamps=[[r['LightKind'+str(i)],float(r['LightWatt'+str(i)] or 0)] for i in range(1,6) if r['LightKind'+str(i)]]
 tiles[f'{math.floor(x/2000)}_{math.floor(z/2000)}'].append([x,z,r['SerialNumber'],r['Dist'],int(r['Quantity'] or 1),float(r['LightHeight'] or 0),lamps,r['LightYear'],r['UpdDate']])
pathlib.Path('lamps').mkdir(exist_ok=True)
for k,a in tiles.items():json.dump(a,open('lamps/'+k+'.json','w'),ensure_ascii=False,separators=(',',':'))
json.dump(list(tiles),open('lamps/index.json','w'))
print(sum(map(len,tiles.values())),bad,len(tiles))
