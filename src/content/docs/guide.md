---
title: 開發與維運
---

個人台灣輿情專案。這是文件與進度站，示例全部為合成資料。三倉放在同一層，social-radar-backend 負責收集與分析，social-radar-frontend 負責產品介面，social-radar-docs-hub 管理契約、驗收與排程。

## 快速啟動
使用 Node 24、npm。在 Hub 根目錄執行：

```sh
npm ci
npm run build && npm test
npm run dev
```

開啟 [進度儀表板](http://localhost:4321/) 或 [API 參考](http://localhost:4321/api/)。另開終端執行 `npm run mock`，測試 `curl http://localhost:4010/api/v1/topics`。開發時修改規格後重啟 dev。首次建庫前複製 .env.example 為 .env，填入隨機 POSTGRES_PASSWORD。

## 本機整合
在 Linux 安裝依賴並建置後執行 `docker compose up -d`。其他平台建議使用原生 npm 開啟文件及 Mock，僅執行 `docker compose up -d db`。資料庫 5432，文件 4321，Mock 4010。product profile 待前後端有 Dockerfile 再開啟。Compose 文件服務讀取 dist，更新後重新 build。執行 `docker compose down` 保留資料卷。

## 發布與進度
三倉需已提交 main 且 origin 指向 brionac626 對應 HTTPS 遠端。使用已登入、具建倉與推送 workflow 權限的 gh。設定 Git 的 GitHub 認證後執行 `bash scripts/publish.sh`。它會檢查三個既有公開倉庫、非強制推送、依 ID 補建 18 個里程碑與 36 張 Issues、同步進度。可重跑，勿變更標題 ID。若遠端有不同歷史，先檢查差異。

用 `npm run sync -- --github` 更新本機快照，`npm run sync` 讀取離線時間。失敗保留舊檔。公開倉庫預設使用 Actions 內建 token，亦可設定唯讀 RADAR_READ_TOKEN。每小時第 17 分同步，由內建 token 寫入 Hub，需允許 Actions 寫入 main。不要將正本密鑰提交 Git。拉取快照後重新建置。

Issue 驗收後加 accepted 並以 completed 關閉，兩項任務均通過再關閉 Milestone。進度頁只依遠端驗收計數。各版由 Hub 維護者依產品需求逐項記錄測試證據並手動建立 release。文件用繁體中文，功能分支開 PR 至 main，採 Conventional Commits。修改契約先升版本、更新例子和下游型別，再檢查整合測試。

## 維運
檢查 docker compose ps 及 docker compose logs。資料庫首次建置需載入 vector，既有資料庫用下列首行補建。備份後先還原至新庫驗證，勿覆寫現有資料。

```sh
docker compose exec -T db psql -U postgres radar -f /docker-entrypoint-initdb.d/init.sql
docker compose exec -T db pg_dump -U postgres -Fc radar > radar.dump
docker compose exec -T db createdb -U postgres radar_verify
docker compose exec -T db pg_restore -U postgres -d radar_verify --exit-on-error < radar.dump
```

權杖失效時先以 gh api user 確認登入與三倉存取。連接埠衝突時先停用重複的 dev 或 mock。無 GitHub 時使用最後成功同步的快照。代理開發前先讀各倉 AGENTS.md。收集器用離線樣本與 pytest，前端用 MSW、Playwright 覆蓋空資料、單平台斷線與回復流程。
