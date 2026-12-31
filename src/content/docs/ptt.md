---
title: PTT 收集與維運
---
## 來源驗證紀錄
BE-02 的離線測試使用合成 HTML、HTTPX MockTransport 與隔離 PostgreSQL。線上收集預設關閉。六個看板都尚未取得本環境的真實樣本或完成線上驗收。

本次只查詢 [PTT 站方存取訊號](https://www.ptt.cc/robots.txt)。通用規則列出 search=yes、ai-train=no、use=reference，ChatGPT-User 禁止存取。沒有以替代身分抓取文章。這些訊號無法證明有權收集和持續保存全文。僅能在確認允許個人收集、保存及刪除條件的環境使用。遇年齡限制、登入或驗證頁立即停止。AI 使用另行評估。

| 範圍 | 狀態 |
| --- | --- |
| Gossiping、HatePolitics、Stock、Tech_Job、Lifeismoney、C_Chat | 合成樣本，線上待驗證 |
| 可收集欄位、站方配額與刪除要求 | 尚未確認，不能由本機限制推定 |
| 待補證據 | 看板、查核時間、允許用途、保留期限、最小樣本統計、重跑差異 |

## 手動操作
在 Backend 工作目錄執行 uv sync --frozen。先填寫本機 .env、啟動 PostgreSQL，備份後執行下列指令。容器安裝已包括 radar，可用 docker compose exec backend radar 執行同一組子命令。

```sh
uv run alembic upgrade head
uv run python -m app.services.seed
uv run radar targets list
uv run radar jobs list --source ptt
uv run radar stats --source ptt
uv run radar retention cleanup --dry-run
```

只有完成站方條件查核的公開目標才可個別啟用。PTT_ENABLED 及目標、來源須同時啟用。targets set 會按已啟用看板同步來源開關。設定 AUTHOR_PSEUDONYM_SECRET 為本機隨機密鑰（至少 32 位元組），不提交至 Git。更換密鑰會改變代碼及推文識別值。

以下以 Tech_Job 作為指令格式範例，該板尚未完成線上查核。先做存取檢查及五篇乾跑，確認結果再執行十篇小量寫入，重跑檢查去重。--all 僅遍歷已啟用看板。乾跑不寫資料庫，仍會發出網路請求。遇限流須遵守等待時間。

```sh
uv run radar targets set Tech_Job --enable
uv run radar collect ptt --check-access --board Tech_Job
uv run radar collect ptt --board Tech_Job --limit 5 --dry-run
uv run radar collect ptt --board Tech_Job --limit 10
uv run radar collect ptt --all
uv run radar targets set Tech_Job --disable
```

## 執行與資料流程
1. Runner 持有 PostgreSQL 來源鎖。驗證開關與冷卻時間，先讀取 robots.txt，再檢查每條路徑。單一工作序列發送，預設至少間隔 3 秒，請求逾時 10 秒。5xx 或傳輸失敗最多退避重試兩次。
2. 由新到舊解析列表，略過置底。首次預設 10 篇，每板每次最多 3 頁及 30 篇。先補未完成路徑，再接續頁面，最後更新到期舊文。游標只記路徑，不含原文。
3. 分離標題、分類、引文、本文與推噓。時間按台北時間判讀後轉 UTC，去除系統簽名與 IP，平台內以 HMAC-SHA256 替換作者。推文識別值包含文章、作者代碼、類型、時間、文字及重複序號。統計依實際互動列計算，文字情緒另行判斷。
4. 每篇文章及推文共同提交，缺漏或解析異常不覆寫既有內容。發文未滿 1、6、24、72 小時分別於 15、30、120、720 分鐘後重查，其餘每日重查。只在下次手動執行時處理到期項目。
5. 可靠刪除標記且有文章識別值才可直接清除。第一次 404 設為待確認，至少五分鐘後於另一批次重新確認，成功讀取會解除。沒有出現在列表不代表刪文。刪除文章連帶清除推文，清理無關聯作者。

## Migration 0002
在 [ERD](/architecture/) 的六表新增欄位。看板目標保存增量游標、上次嘗試與成功時間、下次允許時間。文章新增可空的目標外鍵、分類、內容指紋、更新與檢查時間及首次疑似刪除時間。工作表增加觸發方式、請求與增刪改略過筆數、錯誤代碼。回退至 0001 會失去以上紀錄，回退前停止收集並備份。無 REST 契約異動。

## 復原與保存
- SUCCESS 表示本次預算內成功。PARTIAL 表示部分文章失敗，保留待處理路徑。FAILED 時檢查資料庫與 HTML 樣本，排除原因後重跑。異常結束的 RUNNING 工作在下次正式執行同板時標記 INTERRUPTED。
- BLOCKED 需停止並確認權限。RATE_LIMITED 依 Retry-After 等待，缺少有效值時預設 15 分鐘。LOCKED 表示已有工作執行。INVALID_INDEX 或 INVALID_ARTICLE 時先更新離線樣本，避免盲目重試。
- 保存期限預設 7 天，從文章發布時計算，依授權縮短。正式執行前後清理過期資料。未持續執行時仍須定期執行 radar retention cleanup，先用 --dry-run 確認影響。BE-04 才導入排程。
