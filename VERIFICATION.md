# HUB 驗收紀錄

本機 Linux、Node 24。尚無 GitHub 驗收資料，進度頁保留離線狀態。

| 範圍 | 本機結果 | 待確認 |
| --- | --- | --- |
| HUB-01 | npm ci、建置、內部連結通過，三倉已初始化 | GitHub 公開倉庫與 CI |
| HUB-02 | Chromium 驗證架構三圖及相依圖 | 真實來源權限在 BE-02、BE-03 驗證 |
| HUB-03 | OpenAPI 3.1、Scalar、26 個 Prism 範例比對及 pgvector 查詢通過 | 容器受磁碟限制分批測試，完整啟動交由 CI |
| HUB-04 | Chromium 點選 Backend 得到 8 筆，模擬 GitHub 重跑仍為 18 個里程碑及 36 張 Issues，模擬 403 保留快照 | GitHub 實際發布、跨倉唯讀授權、同步核對 |

## 重現
在 Hub 執行 npm ci、npm run build、npm test。設定 .env 後執行 docker compose up -d --wait，待 4010 啟動後執行 node scripts/mock.test.mjs。連到 4321 點選 Backend 篩選、展開任務、檢視相依圖與架構圖，再開啟 API 參考搜尋健康檢查。CI 另驗證 pgvector。
