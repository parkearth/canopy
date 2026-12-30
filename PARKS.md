# 森境臺北 3.10.0 ｜ 公園指南

從首頁「公園指南」開啟，或在 3D 地圖點搜尋 → 公園指南，由目前行政區開始。3D 連結指向所選入口或設施原始位置，未列點位時只顯示公園參考點。不推算可通行路徑，不對安全或開放情形作保證。圖上鄰近點可能因防重疊而省略，可用下方清單逐一定位。同座標按圓點可循環切換。圖底採既有 © OpenStreetMap contributors 道路與綠地資料，簡化繪製，並非地籍界線。首次開啟指南需連線，該頁資料與地圖合計約 3 MB，原首頁與 3D 場景不預載。

## 臺北市政府資料開放授權條款第 1 版 · 2026/12/30 匯入

[基本資料](https://data.taipei/dataset/detail?id=ea732fb5-4bec-4be7-93f2-8ab91e74a6c6) 提供 603 個公園、180 處綠地、29 處廣場。華江二號公園原經緯度欄位互換，依範圍對調。服務文字按原檔，沒有服務點座標。面積由平方公尺轉公頃。

[公園設施](https://data.taipei/dataset/detail?id=68afe2b1-fe17-45a7-a9c9-d8b4919b32c0) 依檔名區分機械體健、固定體健、兒童遊戲。原始 489、1040、972 列，逐檔完整欄位相同僅顯示一次，餘 201、448、520 列。各欄正數代表該列登載數量，卡片統計相異欄名，含原檔「其他」。同位置可有多個項目。未列不表示現場沒有。

[無障礙入口](https://data.taipei/dataset/detail?id=5a7258c2-5ded-4149-8664-ae10903fe372) 依欄位說明採人行道最小淨寬（公尺）與坡度（%）。745 筆中保留 736 筆，共 731 組場域內座標。3 筆座標超出合理範圍，6 筆與同名參考點相距逾 1500 公尺，暫不顯示。1500 公尺為人工複核門檻，並非官方判定。無障礙入口資料頁標示 2026/03/16 更新。

設施與入口以 TWD97 TM2 121 分帶轉 WGS84，再依專案比例轉換。以行政區及正規化名稱比對，另針對前置編號、瑠公圳與原萬慶等名稱在 450 公尺內比對。園(信義)16 依座標區界歸信義區。434 列無法確認基本資料對應，按原區、名整理為 170 組獨立點位，未計為新增公園。詳見 tools/parks-review.csv，分類 g 入口、k 遊戲、b 固定、m 機械。

## 重建

依序存為 d0 至 d4，放在網站目錄外。以下指令於網站根目錄執行，需 Python、pyproj、Shapely 2 及 Node。
~~~sh
curl -fLsS 'https://parks.gov.taipei/parks/api/' -o ../d0
curl -fLsS 'https://tppkl.blob.core.windows.net/blobfs/TaipeiParkFacility_Fitness_Mech.json' -o ../d1
curl -fLsS 'https://tppkl.blob.core.windows.net/blobfs/TaipeiParkFacility_Fitness_Fixed.json' -o ../d2
curl -fLsS 'https://tppkl.blob.core.windows.net/blobfs/TaipeiParkFacility_Arcade.json' -o ../d3
curl -fLsS 'https://data.taipei/api/frontstage/tpeod/dataset/resource.download?rid=70defec1-fd51-471b-89fa-5c7636150e6a' -o ../d4
python tools/parks.py ..
python tools/parkmap.py
node tools/parkzones.mjs
~~~
更新資料後請同步檢查匹配清單與統計、更新 sw.js 快取版本。
