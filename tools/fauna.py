import csv,collections,json,sys
groups={
 'egret':'中白鷺 埃及聖䴉 夜鷺 大白鷺 小白鷺 牛背鷺 白琵鷺 蒼鷺 黑冠麻鷺 黑面琵鷺 高蹺鴴 青足鷸 鸕鷀',
 'duck':'小水鴨 尖尾鴨 琵嘴鴨 白胸苦惡鳥 白骨頂 紅冠水雞 綠頭鴨 花嘴鴨 赤頸鴨',
 'hawk':'松雀鷹 蛇鵰 遊隼 魚鷹 鳳頭蒼鷹 黑翅鳶 黑鳶 黃嘴角鴞 領角鴞',
 'bird':'五色鳥 八哥 南亞夜鷹 台灣竹雞 喜鵲 大卷尾 大彎嘴 家八哥 岩鴿 棕背伯勞 灰樹鵲 烏領椋鳥 珠頸斑鳩 田鷸 白尾八哥 白眉鶇 白腰草鷸 白腹鶇 紅嘴黑鵯 紅鳩 綠鳩 臺灣紫嘯鶇 臺灣藍鵲 輝椋鳥 金背鳩',
 'turtle':'紅耳泥龜 斑龜 黃腹彩龜 古巴彩龜 鱉 柴棺龜',
 'snake':'龜殼花 赤尾青竹絲 茶斑蛇 雨傘節 赤背松柏根 白腹遊蛇 泰雅鈍頭蛇 擬龜殼花 草花蛇 大頭蛇 飯匙倩'}
types={n:k for k,v in groups.items() for n in v.split()}
sites=collections.defaultdict(list)
for r in list(csv.reader(open(sys.argv[1],encoding='utf-8-sig')))[1:]:
 if r[2][:4]!='2024' or r[5] not in types or r[4] not in ['鳥綱','爬蟲綱']:continue
 x,z=round((float(r[0])-121.53)*100900,2),round((25.03-float(r[1]))*110800,2)
 sites[x,z].append([r[5],types[r[5]],r[2],int(r[6]),r[9],r[10],r[3]])
print(len(types),len(sites),sum(map(len,sites.values())),sorted((round(((x-310)**2+(z+317)**2)**.5),x,z) for x,z in sites)[:3])
json.dump([[x,z,rows] for (x,z),rows in sites.items()],open('fauna.json','w'),ensure_ascii=False,separators=(',',':'))
