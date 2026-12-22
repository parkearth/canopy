# 森境臺北 · Taipei Canopy v2.5.0

## v2.5 動物觀察

右上角點鳥形圖示，搜尋「臺灣藍鵲」，選取調查點。按卡片上的「3D 觀察」旋轉模型、切換展翼。試看「斑龜」與「雨傘節」對照步態和鱗紋。點物種實拍可放大照片。動物位置依 2024 調查點模擬，請勿作為即時追蹤資訊。

每種動物由 catalog.js 的獨立設定與 specimen.js 的共用形體、材質及關節程式生成，屬自然圖鑑風格，未逐種手雕或掃描。動態由 wild.js 控制。測試使用桌面 Chromium 模擬 393 × 852 的觸控視窗，尚無 iPhone 15 Pro 實機效能數據。植物照片仍有缺口，逐項狀態見 tools/photo-audit.csv。
 
操作與地面燈篩選詳見 [v2.5 驗收紀錄](CHECK.md)。使用「視角」展開近看與圖層，使用「日照」調整時間與天氣。

這是 GitHub Pages 靜態專案。內含臺北市兩類樹木、去重樹穴、路燈及街廓資料、Three.js 與離線快取。沒有建置步驟或執行期 API 金鑰。請勿直接雙擊 index.html。

首次部署請閱讀 [Windows 版 GitHub Desktop 部署步驟與驗收](DEPLOY.md)。

## v2.5 近景

- 在 3D 按「近看」對準已選取或畫面中心附近的樹木。「返回」拉高鏡頭。也可在圖層 ☷ 按「近看附近外牆」，或點建物後選「近看立面」。自動選取較開闊的角度，密集街區仍可能遮擋，請用雙指旋轉調整。
- 立面接縫、窗框、窗簾、反射與分戶窗光依幾何與材質演算。枝幹、樹皮、葉片與背光為程序生成，未逐棟或逐株攝影還原。夜晚可關閉路燈圖層，比較窗光和路面光暈。畫面亮度不能換算成現地照度。
- 觸控裝置或窄螢幕移動時降低解析度，停下後恢復至最高 1.7 倍像素比。視距小於 64 公尺且停止移動時，手機最多細化 8 株近樹，桌機 14 株。遮蔭取樣保留每公尺 2 格，單張遮蔭查詢資料從每格 4 位元組縮為 1 位元組。
- 大安森林公園開場兩類 JSON 共 653,807 bytes，取代原先 13,688,269 bytes 的全市樹籍及四區燈籍。未含建物、道路、程式與快取流量。請勿刪除 trees.json、start.json 或 lamps/start.json。每次更新樹籍或完成燈籍篩選後須在網站根目錄執行 python tools/startup.py，再以 node tools/check.mjs 驗證。


## 上線

1. 先解壓縮。將 index.html、.nojekyll、city、lamps、vendor 及其餘檔案原樣放在 GitHub 儲存庫根目錄。勿只傳 ZIP，勿把整包再套一層資料夾。內含數百個分區檔，建議使用 GitHub Desktop 提交及推送整個資料夾，避免網頁上傳漏檔。
2. 在儲存庫 Settings → Pages → Build and deployment 選 Deploy from a branch，選 main 和 /(root)，按 Save。分支若不同請選實際分支。
3. 開啟 Pages 顯示的 HTTPS 網址。若帳號為 parkearth，儲存庫叫 canopy，網址通常為 https://parkearth.github.io/canopy/ 。這是範例，未代為建立儲存庫。
4. iPhone 可從 Safari 分享選單加入主畫面，Android 可從瀏覽器的安裝選單加入。鏡頭與 GPS 需使用者授權。資料與程式版本更新時，修改 sw.js 中 cache 的版本尾碼並關閉舊分頁重開。
5. 本機試用可在解壓目錄執行 python -m http.server 8080 ，瀏覽 http://localhost:8080/ 。手機從區網 HTTP 網址連入時可能無法取得感測器或安裝 PWA。

GitHub Pages 文件 https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## v2.5 操作與驗收

1. 開啟頁面後，日期與時間跟隨裝置時鐘換算為臺北 UTC+8，每約 12 秒檢查一次分鐘變化。手動操作日期、時間軸或試看按鈕會暫停同步，按「回現在」恢復。時間軸支援 00:00 至 23:59。試看夜景切至 20:00，試看正午切至 12:00。選擇試走範例時若在夜間，會切換至 15:00。
2. 查看左上角資料來源。網路正常時先顯示 OSM 街廓，接著顯示白模分區載入進度，完成後顯示「都發局 2025」及物件數。首訪視連線速度可能需要數十秒。圖層 ☷ 可切換官方白模、路燈、建物、OSM 估高及樹穴。若官方暫時離線，恢復連線後可關閉再開啟官方圖層重試。OSM 與白模分別運算，切換後遮蔭率會改變。
3. 開啟夜景，點燈桿附近查看編號、行政區、燈數、桿高、燈型與估計總瓦數。實際編號可能重複，同號不合併。按圖層開關可比對有無路燈的夜間場景。
4. 點天氣按鈕查看格點時間、雲量、降水、風速和溫度，可手動更新。斷網後若近期紀錄仍可用會標示「快取」，過期後以預設光照取代。離線重開以 OSM 及本機樹木、路燈展示。從先前版本更新時，請關閉所有舊分頁和已安裝的舊版視窗再重開，讓新版快取接手。

## v2.5 資料與畫面處理

- 都發局歷史圖資展示系統 114 年版全市積木模型（LOD1_2025）。white.js 依視窗從 SceneServer 讀取 I3S 節點及 Draco 壓縮幾何，Web Worker 解碼並將原始三角網格置入 Three.js。各物件以自身最低點貼齊平面，省略地形，窗格、材質及窗光為程序生成。投影分析使用每個物件主要閉合外輪廓及高差，略過未能還原輪廓、高差小於 0.5 m 或大於 600 m 的物件。小面、附屬物件及洞可能簡化。同棟可能有多個物件，數量不可當作建築物統計。若少量分區失敗，顯示「部分」，缺區不混入重複的 OSM 建物。若失敗比例高或沒有可用物件，顯示 OSM 備援。官方幾何以線上服務取得，不在 ZIP 內重新散布。國土測繪中心圖臺保留範圍定位，並未內嵌該中心憑證。
- 路燈為工務局公園處 145,919 列，原檔最大 UpdDate 為 2025-10-25，切成 85 個 2 km 分區。燈籍為固定快照，不提供即時亮滅、維修或故障狀態。35,113 列高度空白，另有零值或異常值。採用 2 至 35 m 的桿高，僅排除落在地下路廊且成密集列的 7,313 筆。保留燈具中有 28,294 筆缺可靠桿高，首燈達 130 W 估 9 m，其餘估 5 m。僅讀取有燈種的瓦數欄，依燈數補用首燈功率，缺值以 75 W 估算，單列上限 30 盞。每列使用一組燈桿與合成光源，色溫、光暈及光池依種類、桿高、功率與燈數推估。日落前太陽高度 2° 起漸亮，降至 −4° 全亮。以照明紋理實作地面、外牆及葉片的光衰減，無實測配光曲線或逐燈遮擋，不可視為照度或安全檢核。
- 天氣採 Open-Meteo 臺北中心 25.04°N、121.53°E 格點模式現況。約每 15 分鐘更新，資料時間逾 90 分鐘或請求失敗會標快取，逾 6 小時不再使用。不是中央氣象署測站實測。雲量影響渲染亮度與陰影對比，降水增加反光。模擬其他時刻時保留當前天氣。地理遮蔭率與天氣分離，日照方向依日期、臺北時間及場景中心經緯度計算。API 公共服務有用量及使用條件，大量公開使用前請核對 Open-Meteo 方案。
- 操作時降低樹冠細節與繪圖像素比，停下後恢復近景枝葉。建築及樹冠使用方向光陰影，地面陰影採另行計算的光柵。依渲染裝置效能及網路延遲，流暢度會有差異。原始碼在 render.js、lighting.js、climate.js、white.js 及 terrain.js。
- 重新產生路燈分區時，請在專案備份中執行 python tools/lamps.py TaipeiLight.csv ，接著執行 python tools/surface.py，再執行 python tools/startup.py 及 node tools/check.mjs，並更新 sw.js 快取版本。路燈分區記錄依序是東距、南距、編號、行政區、燈數、原始桿高、燈種與瓦數陣列、使用年、更新日期。不要提交不公開圖資或金鑰。

## 兩分鐘導覽

- 左鍵或單指平移，右鍵拖曳調俯仰及旋轉，雙指縮放旋轉。點 N 回北、☷ 開圖層。無 WebGL2 時可平移及按加減縮放，略過立體功能。點樹冠可開啟資料卡，點調查紀錄可開 Google Maps。街景選取鄰近全景，未必拍到該樹。國土 3D 會將附近範圍送至官方圖臺，建物圖層請在圖臺開啟。
- 追逐樹蔭 → 試走大安森林公園。選白天，拖動時間軸，點三種路線切換。自訂時先點選起點，再依提示點終點。結果僅供比較。
- 森林透視 → 方位預覽。預覽使用地圖中心。手機開啟鏡頭後以 GPS 與羅盤估算 90 m 內前方樹木，無方向權限可用校正滑桿。名稱按方位水平排列，垂直位置按順序避讓，沒有使用影像辨識、深度追蹤或遮蔽判定。精度不足時應核對編號。鏡頭影像不儲存、不上傳。
- 四季時光 → 點月份。切換至所選月 15 日，部分樹種變色、落葉或花瓣及選用合成風聲。模型以簡化物候營造季節感，非花況預報。
- 植樹模擬 → 選樹種、高度 → 點地植樹。點既有樹冠可替換或移除，植樹後會顯示鄰樹間距。建物內拒絕新增。可復原、重設或匯出 JSON 編輯紀錄。管線僅支援手動匯入 WGS84 GeoJSON FeatureCollection 的 LineString / MultiLineString，座標為經度、緯度。線距新增位置不足 2 m 提醒，無埋深和管徑判定。匯入資料只在這一頁記憶體內，請勿將非公開圖資提交至 Pages。
- 森林脈動 → 平移地圖，在半徑 200 m 內看各樹種、逾 5 年的調查與幹材碳量估算。40 m 方格越綠表示株數越多。無資料處不代表無樹。
- 樹木獵人 → 點樹、加入收藏，完成樹種、行政區與季節任務。收藏可遠端完成，不採集行程。說明面板可清空收藏。
- 手機工具卡可上下捲動並按 ✕ 收合。GPS、攝影機、方位感測器、實機顯示速度及外站畫面須於目標裝置覆核。收藏與植樹編輯存於瀏覽器 localStorage，時間、管線及成長年數不跨次保留。重新載入仍會套用已編輯的樹木，請重設方案再看現況。

## 資料邊界

樹籍版本來自原檔 UpdDate 最大值。行道樹 89,626 筆（2026-12-21）、公園樹 85,181 筆（2026-11-13）、樹穴 2,261 列（2026-12-17）。同樹穴編號與座標取首列，留下 1,310 點，沒有強制配對樹籍。TWD97 TM2 121 轉 WGS84，再以經度 121.53、緯度 25.03 為局部原點。X 向東每度 100900 m，Z 向南每度 110800 m。小範圍近似，不能用於界址測量。

備援建物由 OSM 真實輪廓拉伸，窗戶、立面及平頂為視覺示意。Geofabrik 來源時間 2026-12-21 21:22:51 UTC。按 OSM way ID 去重，共 100,551 個建物輪廓，包含臺北樹籍範圍周邊的鄰市部分區域，不代表全市建物總數。6,166 筆帶高度標記（不保證實測），28,187 筆按樓層 × 3.2 m，其餘 66,198 筆預設 9 m，可由 ☷ 關閉。只處理簡單封閉 way，未重建多重面洞、立面或建物部件。國土測繪中心 3D Tiles 未打包或直接渲染。OSM 涵蓋可能不完整，圖資日期及樹籍日期不同。

每次載入以中心約 1,050 m 見方的場景，平移後自動載入相鄰區塊。首次讀取開場範圍的樹籍與燈籍。跨區或全市查詢時才讀取約 12 MB 全市樹籍。Service Worker 首次完成後快取程式、樹籍、四塊預設區域及之後成功取用的街區。未曾載入的街區沒有離線保證。Google Maps、街景、國土圖臺必須連線。私人位置不送往自建伺服器，點外站會送出該選點或範圍。

## 計算方式

- 臺北 UTC+8，近似赤緯、均時差與當地太陽時，平坦地面，0.5 m 光柵。建物屋頂及牆面沿日照反向投影。樹冠以高約 0.75 倍樹高的球體投影，冠半徑依 0.31 倍樹高及部分樹種修正。缺值、非正值或大於 50 m 的樹高以 5 m 示意，不計樹影。胸徑按 cm、樹高按 m，樹穴周長和面積按 m 與 m² 暫讀。胸徑大於 300 或非正值不納入碳量。
- 低太陽角度以垂直分量最小 0.12 截短長影，日落後不計。以 75 m 半徑每米取樣，統計投影聯集比例，含建物和非步行面積，非人行道有效遮蔭率。場景外物件的長影可能漏算，未納入地形、氣象、落葉透光、修剪、冠下淨高。模擬每年統一增高 0.28 m 屬情境假設。
- 步行路網從 highway way 篩選，排除部分高速、限制通行與隧道等。座標四捨五入至 0.1 m 後建圖。起終點各吸附 60 m 內最近節點，接路段未計。每段約每 2 m 取樣，A* 權重為長度 × [1 + w × (1 − 遮蔭比例 + 0.045 × 道路級別)]。w 分別為 0、1.4、5。步速 75 m/min。三個權重可能選出相同路線。未完整建模路權、號誌、通行方向、坡度、施工及無障礙條件。路線僅作同一街區方案比較。
- 樹幹碳量估算以 π × 胸徑半徑平方 × 高 × 0.45 幹形係數 × 0.55 t/m³ 假設乾密度 × 0.47 碳比例計算。未計枝葉根系，非碳盤查、工程查估或安全判定依據。

## 原始碼與重建

- index.html、style.css、app.js 負責操作，render.js 負責 Three.js InstancedMesh、輪廓三角化及相機，terrain.js 負責日照遮蔭，util.js 負責太陽位置與路徑搜尋。vendor 內含 Three.js r169 和 OrbitControls，後者改採相對路徑匯入。
- trees.json 為字典及記錄陣列，索引順序為東距、北距、類別（0 行道／1 公園／2 樹穴）、編號、區、地點、名稱、高度或周長、胸徑或面積、調查、更新、備註。區、地點、名稱、日期和備註用字典索引。city 目錄獨立於樹籍，以公里格分檔，座標為 0.1 m。檔案內依序為建物、道路及土地圖層。
- 驗證可執行 node tools/check.mjs。網站本身不需要安裝 Node、Python 或套件。
- 如需日後更新，請在另一個空白工作目錄執行，保留現版備份。安裝 python -m pip install -r tools/requirements.txt 。將來源 CSV 及 JSON 放在工作目錄，執行 python tools/trees.py 。下載 Geofabrik Taiwan PBF，執行 python tools/city.py taiwan-latest.osm.pbf 。只將產出的 trees.json 與 city 替換到本專案，接著執行 python tools/surface.py，再執行 python tools/startup.py 並驗證筆數、更新 app.js 說明及 sw.js 快取尾碼。來源格式如有異動須同步調整。不要將 PBF 或原始檔加入網站。資料沒有排程自動更新。

## 資料來源與授權

- 臺北市政府工務局公園處「臺北市行道樹及公園樹木分布圖」，政府資料開放授權條款第 1 版。已轉換座標、壓縮欄位及合併重複樹穴。https://data.taipei/dataset/detail?id=7a49d00c-a5ff-4a6b-be9e-aaa6dc1ff7e8 及 https://data.gov.tw/license
- https://tppkl.blob.core.windows.net/blobfs/TaipeiTree.csv
- https://tppkl.blob.core.windows.net/blobfs/TaipeiParkTree.csv
- https://tppkl.blob.core.windows.net/blobfs/TaipeiTreeHole.json
- city/ is a derivative database © OpenStreetMap contributors, available under ODbL 1.0. This distribution supplies the machine-readable transformed database and its generation script. https://www.openstreetmap.org/copyright · https://opendatacommons.org/licenses/odbl/1-0/ · https://download.geofabrik.de/asia/taiwan.html
- Three.js MIT 授權見 vendor/THREE-LICENSE.txt。外部連結 https://3dmaps.nlsc.gov.tw/ 及 https://www.google.com/maps/ 的內容不包含在壓縮檔中。


### 新增來源

- 臺北市政府都市發展局歷史圖資展示系統 3D 模型介接說明 https://historygis.udd.gov.taipei/urban/map/doc/臺北市政府都市發展局3D模型介接說明.pdf
- I3S https://www.historygis.udd.gov.taipei/arcgis/rest/services/Hosted/LOD1_2025/SceneServer
- 工務局公園處臺北市路燈位置分布圖，政府資料開放授權條款第 1 版，已轉換座標與分區。https://data.taipei/dataset/detail?id=262e80cf-579c-4bfb-ba73-31621bc84616 及 https://tppkl.blob.core.windows.net/blobfs/TaipeiLight.csv
- Weather data by Open-Meteo，CC BY 4.0。已轉譯狀態名稱並用於視覺化。https://open-meteo.com/ · https://open-meteo.com/en/terms · https://creativecommons.org/licenses/by/4.0/
- Draco 3D compression，Google Draco Authors，Apache 2.0。使用 Three.js r169 所附解碼器。https://github.com/google/draco · vendor/DRACO-LICENSE.txt
