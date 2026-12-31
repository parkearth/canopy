# 森境臺北 v3.15.1 ｜ Windows 與 GitHub Desktop

請將壓縮檔內容放在 canopy 儲存庫根目錄，保留 .nojekyll。確認 city315.js、zones/relief315.webp、zones/plan315.webp、sw.js 與其他變更一同發布。更新後重新開啟，進入任一區按「全市」應看見 12 區。

新增 path314.js、atlas314.js、sun314.js、各區 walk314.json 及新版 sw.js，請先確認都在 GitHub Desktop 的變更清單。操作及驗收見 WALK314.md。

本版請在網站根目錄保留 layers313.js 與 zones/1 至 zones/12 各區 dtm313.bin、valid313.bin、net313.json。第三人稱頂端應出現 DTM 讀數。點選可切換地下道透視，詳見 DTM313.md。

已在 GitHub 建好 canopy 就直接使用原儲存庫。首次發布前請確認儲存庫與網站的公開範圍符合機關需求。此版採一般靜態網站，不需要安裝 Node、Python 或 Docker。

1. 從 https://desktop.github.com/ 安裝 GitHub Desktop。用 File → Options → Accounts 登入有權限寫入 canopy 的 GitHub 帳號。
2. 按 File → Clone repository → GitHub.com，選 parkearth/canopy（若擁有者不同，以實際帳號為準），確認 Local path，按 Clone。若找不到，從網頁開啟該儲存庫，在 Code 選 Open with GitHub Desktop。空白儲存庫也可在 Clone 的 URL 頁籤貼上儲存庫 HTTPS 網址。
3. 已複製到電腦的儲存庫直接在 Current repository 切到 canopy，不用再 Clone。確認要發布的分支，通常是 main。按 Fetch origin，有 Pull origin 就按下。若有未提交修改先另存備份，避免覆蓋。
4. 若已設定金鑰，請先保留儲存庫中的 config.js，複製時略過同名檔案。在下載的 ZIP 按右鍵 → 解壓縮全部。打開含 index.html 的那層資料夾，選取要更新的檔案後 Ctrl+C。回 GitHub Desktop 按 Repository → Show in Explorer，在開啟的 canopy 根目錄按 Ctrl+V。保留 .git 和原有設定。若已有自行撰寫的 README.md，請先合併內容。
5. 確認 canopy/index.html、canopy/forest.html、canopy/ink.css、canopy/metal33.css、canopy/ecology.js、canopy/habitat.js、canopy/rhythm.js、canopy/street.webp、canopy/canopy330-180.png、canopy/canopy330-192.png、canopy/canopy330-512.png、canopy/config.js、canopy/traits.js、canopy/plates、canopy/zones、canopy/address、canopy/.nojekyll、canopy/start.json、canopy/trees.json、canopy/city、canopy/lamps、canopy/vendor、canopy/photos、canopy/photos.json、canopy/catalog.js 和 canopy/tools 都存在。不要再多套一層版本資料夾，不必上傳 ZIP。
6. 回到 Changes，核對沒有無關檔案，選取全部網站檔案。Summary 輸入 Deploy Taipei Canopy v3.15.1。按 Commit to main，再按 Push origin。首次若顯示 Publish branch，按它將分支推上去。
7. 按 Repository → View on GitHub，確認網頁 Code 的分支根目錄看得到 index.html。開啟 Settings → Pages → Build and deployment，將 Source 選 Deploy from a branch，Branch 選步驟 6 的分支與 /(root)，按 Save。看不到 Settings 請確認儲存庫管理權限。若方案不支援私人儲存庫 Pages，請先確認機關公開政策。
8. 在 Actions 觀察 pages build and deployment 成功後，回 Settings → Pages 按 Visit site。網址預期為 https://parkearth.github.io/canopy/ ，以頁面實際顯示為準。
9. iPhone 用 Safari 開啟網站。等待首次載入完成，按分享 → 加入主畫面。需要 AR 或定位時再允許權限。

## 驗收
 
- 3.15.1 請先確認 EQUIPMENT.md 所列檔案均已加入，並確認有 sylvan.js、sw.js 與 zones/1 到 zones/12 各自的 cover.bin、canopy.bin。更新後以 Safari 連線重新開啟，確認頁尾為 3.15.1。男探險家的雙指移動回歸步驟見 README.md。
 
- 確認 relief.js、footing.js 和 12 區的 terrain.bin、ground312.bin、grade.json 與根目錄的 foundation.js 都已上傳。可在網站根網址後接 forest.html?d=2#x=4171.72&z=1896.36&angle=-0.9254 ，選「視角 → 第三人稱 → 白鹿」驗收信義區階梯。另用 forest.html?d=3#x=635&z=355 驗收金星、樹卡及關閉後原地行走。

- 下載並解壓縮整包。要有 contact.js、micro.js、roam.js、roam.css、players/ 的四個 GLB 與四個 WebP、vendor/GLTFLoader.js 和 vendor/BufferGeometryUtils.js。已使用前一版的裝置，請在連線狀態下重開網頁並確認版本 3.15.1。
- 選「大安區 → 視角 → 第三人稱」，切換角色，慢行、快跑、轉向及靠近樹幹，測試滑動鏡頭。再回地圖按「日照 → 試看夜景」後重進地面視角。

- 右上角動物圖鑑搜尋「白鼻心」，選南港公園。確認照片可放大、授權可查。按 3D 觀察後切換晝夜，關閉再選下一種赤腹松鼠，檢查拖曳、縮放和暫停。

- 入口頁尾顯示 3.15.1。選擇大安區後應進入大安森林公園。都發局模型須連線，暫時只能看到 OSM 時，從圖層關閉再開啟白模重試。
- 按「視角」再按「近看」，雙指轉動觀察枝葉，按返回。從「視角」的 ☷ 選近看附近外牆，按「日照」→「試看夜景」，觀察窗戶及路面光影。按回現在恢復時間同步。
- 搜尋青年公園檢查全市資料。若首次搜尋緩慢，請等待下載。首次完成快取後可離線重開預設範圍。天氣與都發局串流等外部服務需要網路。
- 404 請確認來源分支、/(root)、index.html 大小寫和 Actions 結果。若仍顯示舊版，先連網重整，再關閉本網站所有分頁與已安裝的 PWA 視窗後重開。不要輕易清除網站資料，以免遺失收藏。
- 後續更新重做步驟 3 至 6 即可。自訂程式或更換資料時請同步更新 sw.js 快取版本。第一次部署不必修改程式。

[複製儲存庫](https://docs.github.com/en/desktop/adding-and-cloning-repositories/cloning-a-repository-from-github-to-github-desktop) · [GitHub Pages 設定](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## 外部 Google 街景與選用的內嵌步行路線

預設 config.js 留空即可部署。點樹木或路燈的「步行」，在原圖點選起點或授權定位，終點已鎖定。若起點超出目前街廓或找不到可連通節點，請移近目標另選起點。路線依街廓圖資推估，非即時導航。點「街景 ↗」會直接將卡片座標傳至 Google 地圖，使用外部 App 或瀏覽器開啟附近街景，無須設定金鑰。

若要內嵌跨街廓步行路線，可使用 [Maps Embed API 設定說明](https://developers.google.com/maps/documentation/embed/get-api-key) 與 [嵌入模式說明](https://developers.google.com/maps/documentation/embed/embedding-map)。

1. 在已啟用帳單的 Google Cloud 專案啟用 Maps Embed API。建立獨立瀏覽器金鑰。靜態網站內所有設定均可被讀取，勿放入後端金鑰。
2. 在金鑰設定限制 API 為 Maps Embed API，網站來源限實際部署網域，例如 https://parkearth.github.io/* 。跨站要求可能只傳來源網域，同網域下的其他專案也可能使用此金鑰。
3. 更改 config.js 的 mapsEmbedKey 字串並同步更新 sw.js 快取代號。從 GitHub Desktop 提交及推送。先驗證網站限制生效。
4. 點「步行」→輸入出發地址→「Google 步行路線」。按選用按鈕後才將目標座標及填寫的出發地址送到 Google。關閉對話框即卸載嵌入頁面。Google 圖框本身的連結仍由 Google 控制。

網路斷線、金鑰被拒等情況，可選上方的原圖功能。程式無法讀取跨站圖框內的錯誤內容。部署前未使用正式金鑰測試。
