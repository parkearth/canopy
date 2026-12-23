# 森境臺北 v3.1.0 ｜ Windows 與 GitHub Desktop

已在 GitHub 建好 canopy 就直接使用原儲存庫。首次發布前請確認儲存庫與網站的公開範圍符合機關需求。此版採一般靜態網站，不需要安裝 Node、Python 或 Docker。

1. 從 https://desktop.github.com/ 安裝 GitHub Desktop。用 File → Options → Accounts 登入有權限寫入 canopy 的 GitHub 帳號。
2. 按 File → Clone repository → GitHub.com，選 parkearth/canopy（若擁有者不同，以實際帳號為準），確認 Local path，按 Clone。若找不到，從網頁開啟該儲存庫，在 Code 選 Open with GitHub Desktop。空白儲存庫也可在 Clone 的 URL 頁籤貼上儲存庫 HTTPS 網址。
3. 已複製到電腦的儲存庫直接在 Current repository 切到 canopy，不用再 Clone。確認要發布的分支，通常是 main。按 Fetch origin，有 Pull origin 就按下。若有未提交修改先另存備份，避免覆蓋。
4. 在下載的 ZIP 按右鍵 → 解壓縮全部。打開含 index.html 的那層資料夾，Ctrl+A、Ctrl+C。回 GitHub Desktop 按 Repository → Show in Explorer，在開啟的 canopy 根目錄按 Ctrl+V。保留 .git 和原有設定。若已有自行撰寫的 README.md，請先合併內容。
5. 確認 canopy/index.html、canopy/forest.html、canopy/plates、canopy/zones、canopy/address、canopy/.nojekyll、canopy/start.json、canopy/trees.json、canopy/city、canopy/lamps、canopy/vendor、canopy/photos、canopy/photos.json、canopy/catalog.js 和 canopy/tools 都存在。不要再多套一層版本資料夾，不必上傳 ZIP。
6. 回到 Changes，核對沒有無關檔案，選取全部網站檔案。Summary 輸入 Deploy Taipei Canopy v3.1.0。按 Commit to main，再按 Push origin。首次若顯示 Publish branch，按它將分支推上去。
7. 按 Repository → View on GitHub，確認網頁 Code 的分支根目錄看得到 index.html。開啟 Settings → Pages → Build and deployment，將 Source 選 Deploy from a branch，Branch 選步驟 6 的分支與 /(root)，按 Save。看不到 Settings 請確認儲存庫管理權限。若方案不支援私人儲存庫 Pages，請先確認機關公開政策。
8. 在 Actions 觀察 pages build and deployment 成功後，回 Settings → Pages 按 Visit site。網址預期為 https://parkearth.github.io/canopy/ ，以頁面實際顯示為準。
9. iPhone 用 Safari 開啟網站。等待首次載入完成，按分享 → 加入主畫面。需要 AR 或定位時再允許權限。

## 驗收

- 入口顯示 3.1。選擇大安區後應進入大安森林公園。都發局模型須連線，暫時只能看到 OSM 時，從圖層關閉再開啟白模重試。
- 按「視角」再按「近看」，雙指轉動觀察枝葉，按返回。從「視角」的 ☷ 選近看附近外牆，按「日照」→「試看夜景」，觀察窗戶及路面光影。按回現在恢復時間同步。
- 搜尋青年公園檢查全市資料。若首次搜尋緩慢，請等待下載。首次完成快取後可離線重開預設範圍。天氣與都發局串流等外部服務需要網路。
- 404 請確認來源分支、/(root)、index.html 大小寫和 Actions 結果。若仍顯示舊版，先連網重整，再關閉本網站所有分頁與已安裝的 PWA 視窗後重開。不要輕易清除網站資料，以免遺失收藏。
- 後續更新重做步驟 3 至 6 即可。自訂程式或更換資料時請同步更新 sw.js 快取版本。第一次部署不必修改程式。

[複製儲存庫](https://docs.github.com/en/desktop/adding-and-cloning-repositories/cloning-a-repository-from-github-to-github-desktop) · [GitHub Pages 設定](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
