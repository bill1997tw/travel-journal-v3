---
name: verify
description: 旅遊小本本（travel-journal-v3）的完整自測。每次改完小本本、提交或交 BB 驗收之前都要先執行，並把結果附在回報裡。涵蓋單元測試、瀏覽器回歸、本機與正式站端到端檢查、API 檢查，以 PASS／FAIL／BLOCKED／NOT TESTED 回報。
---

# 小本本自測

改版後先跑這份自測，再提交、再交 BB 驗收。自測只找問題：發現 FAIL 時先記錄，要不要修依原任務範圍決定。

## 安全界線

- 正式站只讀。只送 GET，不登入、不建立分享、不寫入、不部署。
- **本機站不是隔離環境**：`supabase-config.js` 連的是正式後端。手動開本機站時不要登入、不要按同步。`e2e.cjs` 會擋掉所有後端請求，只用虛構旅程。
- 技能檔、報告、截圖都不得出現金鑰、密碼、個人路徑或真實旅程內容。

## 1. 執行

需要 Node 與本機 Chrome。第一次或 `package-lock.json` 有變時先跑 `npm ci`。

```
node .claude/skills/verify/verify.cjs
```

約需一到兩分鐘。最多同時跑 4 個工作；記憶體不足時設 `VERIFY_JOBS=2`。結束碼 0 表示沒有 FAIL 也沒有 BLOCKED。

輸出在系統暫存區的 `voyage-verify/<時間>/`，可用 `VERIFY_OUT` 改位置，不要放進 repo：

- `summary.md`：版本、統計、分類結果
- `*.log`：各項完整輸出
- `local-*.png`、`prod-*.png`：端到端截圖。頁面停止回應時無法截圖，以 log 為證據

修正期間可只跑一部分，例如 `--only unit,e2e`。群組有 `unit`、`static`、`browser`、`e2e`、`api`、`prod`。**交付前一定要不帶 `--only` 完整跑一次。**

### 手動看畫面

腳本會自己開關本機站。要手動看時，用環境變數 `PORT` 指定空閒的埠再執行 `node local-server.js`，預設是 `http://127.0.0.1:4173`。看完只關自己開的那個程序。

`local-server.js` 只實作 `/api/google-maps-place`。`/api/v1`、`/api/v2`、`/s/` 和分享內容 API 在本機回 404 是正常的，不算 FAIL。

正式站是 https://travel-journal-v3.vercel.app/ ，它可能比工作目錄舊。`summary.md` 會列出兩邊的 shell 版本；**本機 PASS 不等於正式站 PASS**，正式站的結果只代表已部署的版本。

## 2. 測試

| 群組 | 內容 | PASS 條件 |
| --- | --- | --- |
| `unit` | `npm test` | 結束碼 0、fail 0、測試數大於 0。2026-12-24 的基準是 400 項；數量變少要說明原因 |
| `browser` | `scripts/connector-browser.cjs` 與所有 `scripts/test-*.cjs` | 每支結束碼 0 |
| `static` | 全部 JS 語法檢查、`git diff HEAD --check` | 沒有錯誤 |

新的 `scripts/test-*.cjs` 會自動納入。

跑不過時：

1. 從 log 記下失敗的測試名稱、第一行錯誤、檔案與行號。
2. 單獨重跑一次，例如 `node --test test/<檔名>` 或 `node scripts/<檔名>`。
3. 兩次都失敗記 FAIL。第二次通過也要記為「不穩定」，附兩次結果，不能只寫 PASS。
4. 不要為了通過而刪測試、放寬斷言或加 skip。

## 3. 端到端檢查清單

由 `e2e.cjs` 在本機與正式站各跑一次，每項使用全新的瀏覽器環境。分享頁分手機（390px）與桌面（1280px）兩種寬度。未捕捉的頁面錯誤、頁面停止回應都算 FAIL。

| 項目 | 怎麼驗 | PASS | FAIL |
| --- | --- | --- | --- |
| 首頁載入 | 開首頁，按訪客入口 | HTTP 200，主畫面出現 | 白畫面、入口沒反應 |
| 旅程列表 | 放一筆虛構旅程，切到旅程頁，點開卡片 | 剛好 1 張卡片，看得到 DAY 1 行程 | 卡片缺少、重複或打不開 |
| 費用預算頁 | 用快捷分類新增餐飲 235，再開預算總覽 | 旅程內、帳本、總覽都是 235 | 金額不符或沒存下 |
| 分享頁：無效連結 | 開 `/?share=invalid` | 顯示失效訊息，看不到本機旅程 | 露出私人畫面、一直載入或停止回應 |
| 分享頁：唯讀內容 | 只在本機，用攔截的假資料 | 標題與行程正確，沒有編輯欄位 | 內容缺少或可以編輯 |
| 主題切換 | 切深色與日系色票，重新載入 | 畫面顏色改變，重載後保留 | 沒變化或設定遺失 |

跑完後打開截圖看一遍。本機截圖右上角的「雲端設定未完成」是因為後端被擋掉，屬正常。版面破掉、文字看不清楚，即使腳本 PASS 也要記 FAIL。

「正式站有效分享連結」腳本不測，固定列為 NOT TESTED。只有負責人提供測試用連結時才手動檢查，連結本身等同憑證，不寫進報告。假資料通過不能當成正式分享通過。

如果改動的功能不在上表，另外補驗那個功能，並寫進回報。

## 4. API 檢查

全部是對正式站的 GET，不帶任何金鑰：

| 請求 | 預期 |
| --- | --- |
| `/api/v2/openapi.json` | 200，是有效的 OpenAPI 規格，沒有 management 或 maintenance 路徑 |
| `/api/v2/favorites`、`/api/v2/trips` | 401，內容為 `UNAUTHORIZED` |
| `/api/v1/trips` | 503，內容為 `DISABLED`。v1 在正式站停用是設計如此 |
| `/s/invalid` | 200，通用站名卡片，不含旅程資料 |

只看到 401 還不夠，主機的登入保護頁也會回 401，所以要核對內容。手動檢查：

```
curl -s -w "\n%{http_code}\n" https://travel-journal-v3.vercel.app/api/v2/trips
```

需要有效金鑰的測試不在這裡做，依 `docs/connector-v2.md` 在 QA 環境進行。

## 5. 回報

| 狀態 | 意思 |
| --- | --- |
| PASS | 這次實際執行，而且符合預期 |
| FAIL | 實際執行，不符合預期 |
| BLOCKED | 環境問題導致跑不了，例如沒有 Chrome、網路不通。寫出原因 |
| NOT TESTED | 沒有執行。寫出原因 |

沒測的不要寫通過，也不要沿用上次的結果。

```
### 自測結果｜<任務 ID>
版本：<commit>，未提交項目 <n> 個｜shell：本機 <v>，正式站 <v>
統計：PASS <n>｜FAIL <n>｜BLOCKED <n>｜NOT TESTED <n>

FAIL：<項目、錯誤第一行、log 檔名、是否重跑>
BLOCKED：<項目、原因>
NOT TESTED：<項目、原因>
PASS：<項目、輸出摘要或截圖檔名>
```

路徑只寫到 `voyage-verify/<時間>/`，不寫使用者資料夾。
