# 悠遊小本本 Voyage Book｜工程交接

## Google 地圖連結帶入重修（2026-12-25）

- 不再抓 Google 網頁。`/api/google-maps-place` 只對 `maps.app.goo.gl`、`goo.gl/maps` 送 HEAD 跟轉址，從最終網址解析；解析規則在 `daily-tools.js` 的 `parseMapsLink`，伺服器、行程卡、備案卡和分享頁共用。
- 座標只採網址裡的 `!3d!4d` 或明確的座標文字。`@lat,lng` 是畫面中心，實測可差到約 17 公里，有店名時不使用。
- 手機分享的連結沒有座標，但帶有名稱和地址文字：格式明確才拆開，拆不開就整段放地址、店名留空。
- 有座標才向 Nominatim 反查（zh-TW，每個執行個體每秒最多一次，記憶體快取 200 筆）。附近物件的名稱不採用，門牌只在 20 公尺內或同名時採用，查不到就留空。
- 短連結展開後有座標時，連結欄會存完整網址，導航由網址即時取得座標，沒有新增資料欄位。導航順序：韓國走 NAVER、座標、地址、名稱加旅程地點。
- 自動帶入只有一份流程（`runMapsAutofill`）。手填內容不覆蓋；換連結時只收回自己帶入的內容。
- 測試入口為 `test/google-maps-link.test.js` 和 `node scripts/test-maps-autofill.cjs`，快取 shell v122（深色返回鈕尚未上線；之後要以 v123 以上、`index.css` v62 以上併入，不可再用 v121 發佈）。
- AI API：`mapsUrl` 欄位、scope 與 OpenAPI 契約不變，資料庫無變更。

## 日常好用批次

- 行程卡以景點既有地址優先，也能從同旅程唯一同名項目補地址。韓國使用 NAVER 地圖，其他地區開 Google Maps 路線。
- 費用頁分類快捷預選分類、聚焦小數金額，沿用原本的帳本與幣別流程。行李內建三種範本，套用保留原項目與勾選，自訂範本由本機帳號保管。
- 封面置中裁切為 16:9，最寬 1280 px，JPEG 上限 240 KiB，原圖不覆寫。照片處理或儲存失敗時保留表單。
- 測試入口為 `node scripts/test-daily-tools.cjs`，快取版本見上一節。資料庫和 Connector 契約無變更。

## 風格擴充、旅伴邀請與收藏串接（2026-12-20）

- 風格層獨立於原有四種色票與明暗。經典預設保留，另有 2D-HD 像素、日本手帳、歐式日記。Chrome 四尺寸、四色票、風格持久化、收藏文字對比及 44px 選項通過。截圖在使用者 Documents/Voyage-Book/style-layer。
- 旅程擁有者可建 24 小時一次性「可看／可改」連結。新連結取代同旅程未使用舊連結；朋友登入後檢視並確認，既有旅伴角色不被改寫。網址片段移除後暫存同分頁。唯讀接受後顯示行程。資料庫只新增邀請表與三個網站 Auth RPC，RLS 已開、anon 與 Connector 角色沒有授權。
- 收藏頁可開啟 AI 管理的收藏金鑰設定，補上各用途 scope 與安全欄位文字。僅一趟可編輯旅程時一鍵加入 DAY 1，複製卡片名稱、類型與地點；多趟仍選擇。重按不重複，邊界重新檢查編輯權限。
- 正式資料庫與角色加密備份為本機使用者目錄 voyage-prod-backups/pre-invites-20261220-235235，核對解密與資料庫 TOC。QA 完成 schema 前置備份及新增物件驗證。Connector OpenAPI 無變更。

## 體驗優化批次（2026-12-20）

- npm test 363/363、Chrome Connector、手機、主題 40 組、帳號與工作區還原、新手上手、離線 shell v114、語法、Graft 和 diff 通過。隔離 Preview 8l1vej8z0，gateway nqsnixjfi，OpenAPI 13 路徑 14 操作及 401 回歸通過。無 migration。

- T1/T2 收藏卡與控制項改用主題色。Chrome 四款明暗與五尺寸驗證實際卡片文字對比 4.5:1；截圖在本機 Documents/Voyage-Book/experience-contrast。
- 建金鑰錯誤就地提示與聚焦漏勾欄位。AI 管理頁頂部顯示本人待批准的有效預覽，手動輸入折疊。第一趟旅程只需名稱、目的地、起訖，建立後直接進入原工作區，儲存規則沿用現行本機流程。
- 手機底欄高亮跟隨實際分頁，還原清單時正確反映。支出修改及刪除走現有 scope 與既有 commit，新增編輯預覽路徑。既有支出內容限本人審核，不做 schema 變更。不得對正式資料做 QA 寫入。

## 工作區開啟與回到頁面的雲端同步（2026-12-20）

- 開啟連結雲端的旅程、回到分頁及在工作區收到即時通知時，檢查當前旅程 revision。本機乾淨才套用新版，保留旅程身份、當前分頁與舊草稿備份。畫面顯示同步中、已同步、離線與讀取或寫入失敗。
- 兩邊都有修改時啟用原有差異比較和兩個選擇。保留草稿不寫雲端；選雲端沿用可還原草稿備份。表單編輯時暫緩，切換帳號會丟棄前次讀取結果。讀入新版不觸發回傳。
- scripts/test-workspace-auto-sync.cjs 模擬 rev2 到旅伴 rev40、焦點恢復到 BB rev41、rev42 本機衝突與連線錯誤。既有 rev2/rev40 復原、手機和跨帳號回歸保留。shell v113。無 schema 或 Connector 契約異動。

## 同步更新失敗修正（2026-12-20）

- 隔離 Chrome 重現本機 rev2、雲端 rev40。衝突確認和新版匯入都更新原本的本機旅程並開啟工作區，不新增副本。已有同版或較新版時直接開本機。
- 更新只備份要替換的旅程，容量不足時清理既有舊備份快取，重試仍需空間時先用帳號隔離的 IndexedDB 存草稿。其他旅程與離線草稿不刪除。新版若仍無法寫入，保留本機 rev2 並分別說明雲端讀取、權限、版本或儲存問題。
- 兩條路徑、4 本全部保留、草稿可還原、以及硬性儲存上限皆有本機 Chrome 測試。快取 shell v112。網站修改不影響 Connector 契約或 schema。

## BB 派工｜同步整理與支出 API（2026-12-20）

- 359/359 npm test，Chrome Connector 與手機版、離線訪客 shell v111、帳號／支出同步進預算分析通過。QA Preview bdnvbqtit、gateway 1d46fggsh，OpenAPI 12 路徑 13 操作，無效與缺金鑰 401。QA schema 先備份被更新的 CHECK 定義，再驗證金鑰筆數不變。
- 正式回切點 dpl_H6pJLgtbkbyoFM5jfsfqaTRi5SB5。先匯出正式庫及角色，資料與角色檔皆有驗證過的本機 DPAPI 加密副本，位於使用者 voyage-prod-backups/pre-expenses-20261220-161754。拋棄式 PostgreSQL 還原旅程、收藏、金鑰與旅程政策成功，僅 Vault 擴充依賴無法在本機還原。新增 scope CHECK 後金鑰筆數不變。正式有效金鑰驗收仍由 BB 執行。

- 本機乾淨時自動用雲端更新同一筆。版本不同可看差異並選用雲端版（必須先成功存下復原備份），或保留草稿、稍後處理。使用雲端版會重新確認版本、帳號、本機草稿與單一連結。可匯出草稿；不產生額外旅程。原有四本未修改或刪除，保全方案已寫在 BB 辦公室。
- expenses:write 為新選項，不擴權現有金鑰。POST /api/v2/trips/{id}/expenses/preview 以目前 revision 預覽旅程日期內的台幣整元支出，網站批准後 POST /api/v2/expenses/commit。提交使用原子版本檢查及冪等鍵。支出走既有 ledger，預算分析跟著雲端同步。OpenAPI 增為 12 路徑 13 操作。
- 隔離測試用虛構旅程與帳號。正式已有金鑰須由 BB 透過安全欄位取得另授權的支出金鑰，避開既有旅程資料。

## 正式部署＋v2 啟用｜正式旅程開關（2026-12-20，Claude Code，Codex 待命）

- 老闆裁決「今天加旅程開關」。connector/environment.js 的 production() 新增 CONNECTOR_PROD_TRIPS（必須完全等於 enabled，其他值一律關閉）→ tripsEnabled；仍須搭配完整的 CONNECTOR_V2_PRODUCTION 設定才會生效，寫入照舊受 retention guard、網站批准與每次呼叫重查成員權限保護。正式環境帶 CONNECTOR_V2_TRIPS_QA、或 Preview 帶 CONNECTOR_PROD_TRIPS 時，v2 照舊整個關閉。v2-contract 的正式說明文字在開啟旅程時改成「collection or trip key」。
- 測試先行：新增 test/connector-prod-trips.test.js 4 案例（實作前 3 項失敗），內容涵蓋開關只認完全相符的 enabled、開關不能單獨啟用 v2、QA／正式開關互不外洩、configuration 傳出 tripsEnabled 且 retentionGuard 仍為 true、正式 OpenAPI 關閉時 6 路徑 7 操作、開啟時 10 路徑 11 操作（swagger-parser 驗證通過）。全站 npm test 345/345，git diff --check 通過。
- 文件：connector-trips.md 的狀態與正式開關、connector-release-gate.md 的正式環境變數清單。
- 未做（BLOCKED／待老闆）：正式庫備份（缺 pg_dump 與老闆密碼檔）、正式庫套 20261218090000 retention＋20261218100000 trips、合併 main、部署、runtime 登入、正式環境變數、首次清理。正式站與正式庫未動，只在本機 commit，未推送。

## VB-20261218-02｜四主題全站與設定（2026-12-19）

- QA Preview https://voyage-book-muse-4m38pulli-bill1997tws-projects.vercel.app（dpl_BBQbc2qTgS7y9fdpa9EUpdp5gR1L，網站 5a9fd20）。獨立 QA gateway 2scb7n1eb 釘選至此。OpenAPI 10 路徑 11 操作與本機一致，無效與缺金鑰 401、未開放路徑 404、未允許方法 405。正式站與資料庫未異動。有效金鑰與實機尚未重驗。

- 帳號設定可即時切換經典旅遊手帳、極簡旅行、薄荷手帳、日系旅行日記。本機保存，初次預設經典，原有深色模式獨立。共用色票用於全站元件及收藏。票根齒孔、紙膠帶、編號與貼紙樣式由 token 控制。
- 主要小字配色與按鈕 token 對比 4.5:1。Chrome 依四款、明暗、320/360/390/430/1280 驗各頁水平溢出、切換、重整與設定控制尺寸。40 組驗收用虛構旅程與收藏。截圖在 Windows Documents/Voyage-Book/VB-20261218-02-Themes。
- HTML、SW 同步更新，shell v109。AI 契約、操作與資料存取未改。npm ci、341/341、Chrome Connector、手機版面、清單、離線訪客通過。未測實機與有效金鑰。

## VB-20261218-02｜四主題骨架（2026-12-19）

- QA 固定在 3ee4447、gateway 釘選 commit b1bc1c6。後續骨架只推開發分支。index.css 沿用樣張四組品牌色與紙色，暗色先用暫定色。app.js 的 window.VoyagePalette.preview(name) 接受 classic、minimal、mint、japan，reset() 移除預覽。未設預設、未持久化、不改既有日夜模式或各頁。CSS v54、app v57、shell v108，無 AI API 或資料庫異動。
- test-driven-development 先驗證缺少 preview，再跑 node scripts/test-palette.cjs，Chrome 四色各明暗與重設 PASS。341/341、test:browser、test:mobile、test-workspace-memory、test-checklists、離線訪客、語法、Graft 與 diff 檢查 PASS。未驗每頁對比或實體手機。待老闆選預設、BB 取得 K1/K2 後驗收。未改正式環境。

### VB-20261218-02｜QA 換版完成，可建 K1（2026-12-19）
**老闆請只在[新版 QA 網站](https://voyage-book-muse-7r9tc7szy-bill1997tws-projects.vercel.app/)建立一把 K1，通知 BB 開安全欄位。請勿貼到 Notion、對話或舊站。**
- PASS｜5c2c260 清單、3ee4447 記憶已部署 QA Preview。獨立 QA gateway kqf6zsa5b 已釘選 7r9tc7szy，公開 OpenAPI 與程式一致（10 路徑 11 操作）。無金鑰及合成無效金鑰的旅程、收藏及兩項 commit 均 401，有 requestId。管理、維護、v1 均 404，DELETE 405。未動正式站。
- BLOCKED｜有效金鑰與 BB 的 13 項驗收待 K1/K2。

## VB-20261218-02｜旅程記憶與 QA 換版（2026-12-19）

- 延續 5c2c260。v2 記憶依本機 vault 的帳號或訪客分開，保留無法歸屬的 v1 舊值但不讀取。帳號切換不套用舊畫面，雲端旅程等待本帳號的清單確認才自動恢復。清單與匯入草稿只在分頁記憶體暫存，重整不保存表單。無 DB 或 AI API 異動。
- test-driven-development 先重現共用鍵、切換後的分頁與 DAY、權限撤除、匯入框及待辦草稿殘留。node scripts/test-workspace-memory.cjs 於 390/1280 使用本機虛構帳號與權限清單驗收，含重整、所有旅程、儀表板、收藏、刪除。未用真實登入。
- npm ci、341/341、test:browser、test:mobile（首次並行逾時，重跑通過）、清單五尺寸、離線訪客 shell v107、語法、Graft、diff check 通過。已在 BB 辦公室提醒暫停建 K1。

### Codex｜VB-20261218-02 手機清單（2026-12-19）
- 原 Windows 工作樹 codex/voyage-ai-v1 從 b076c10 接手，無未提交變更，未見 Claude 同檔寫入。保留 app.js、workspace-memory.js。修正手機清單超寬、套疊內距、長字串及備註擠壓，清單回頂箭頭移至頂欄。CSS v53、shell v106。無 API、資料庫、權限異動。
- 本機 Chrome 虛構訪客資料，320px 清單由 476px 縮至 288px，360/390/430px 分別 328/358/398px，與行程同寬。1280px 雙欄。node scripts/test-checklists.cjs 可用 VB_SHOTS 指定截圖目錄。15 張截圖存於 Windows 使用者 Documents/Voyage-Book/VB-20261218-02（本機）。
- npm ci、npm test 340/340、test:browser、test:mobile、清單五尺寸、語法、git diff --check、Graft 結構同步通過。離線訪客初次等待不足及並行逾時，單獨重跑通過。test-driven-development 先重現超寬，截圖複驗後修正日期與回頂遮擋。未測實機 Safari。未推送、未部署，正式 v2 維持原狀。額度未知。
- 下一批驗旅程記憶與跨帳號隔離，現有帳號測試通過，尚未驗同一共享旅程切換帳號。

## 老闆品味回饋批次｜旅程狀態記憶（2026-12-18 深夜，Claude Code，額度中止）

- 完成 1b 旅程狀態記憶：新檔 workspace-memory.js（localStorage key voyage_workspace_state_v1，只存本機、不改資料庫）。記住旅程＋功能分頁＋DAY；從其他頁點「我的旅程」或重新整理，回到該旅程該分頁該 DAY；已刪除／無權限旅程不恢復並清除紀錄；旅程內返回鈕改名「所有旅程」，點了清除記憶回列表。未動既有未儲存表單防遺失機制。app.js v55、shell v105。
- 測試先行：test/workspace-memory.test.js 6 案例（先 0/6 失敗，實作後 6/6）。全站 npm test 340/340。
- 未做：1a 清單頁手機版面、2 主題預覽（5 小時額度剩 12%，低於 15% 門檻）；本批未瀏覽器實測、未重新部署 QA（QA 仍為 q0nhsyscr）。

## VB-20261218-02｜收藏日記 v2 實作（2026-12-18 晚，Claude Code）

- 照規格 v2 實作（commit e445141）：新檔 favorites-v2.css（薄荷色票、深色模式、貼紙、票根打孔線與半圓缺口、44px 觸控、focus 外框、減少動態）；account-favorites.js v11（卡片只留「加入行程」＋「⋯ 更多」底部選單；刪除改為先刪、5 秒內可復原，離開頁面或下一次刪除即確定，關閉分頁未送出者下次載入補刪（localStorage，只限同帳號），失敗放回原處；空狀態、載入骨架、錯誤重試；浮動新增鈕移到 body 並避開手機 dock；分頁晶片 sticky 在 app 標頭下方；評分改 --fav-rating，移除 #a66b05）；index.html 與 tag-chips.js 文字圖示改 SVG；scripts/preview.cjs 打包清單加入新 CSS；shell v104。
- 測試先行：test/favorites-v2-behavior.test.js（jsdom＋假 Supabase，10 案例：卡片按鈕、選單順序與 Esc 焦點、復原、5 秒送出、連續刪除、pagehide、失敗放回、跨分頁補刪、他人紀錄忽略、FAB）與 favorites-v2-style.test.js（7 案例）；更新 account-favorites / connector-ui 測試為新結構。npm test 334/334；test:browser 320/390/430/1280 PASS。
- 瀏覽器實測（本機假資料，僅 scratch）：390 與 360 全部按鈕 ≥44×44、無橫向捲動、晶片與按鈕不換行；晶片捲動後固定在標頭下；FAB 在 dock 上方；復原列在 FAB 上方 8px；深色模式計算色與規格一致。截圖：C:\Users\User\Documents\bb-office\deliverables\2026-12-18\favorites-v2-screens\（13 張，假資料）。
- QA Preview 重新部署 dpl_9PuMoyRHZG6HKnCwHnfqozutiC25（voyage-book-muse-q0nhsyscr）；gateway 改釘 q0nhsyscr 並部署 2i8oozxbb（commit de85c99）：OpenAPI 與程式逐字相同 10 路徑 11 操作，授權行為不變。
- 未做／未驗：1280 實際畫面（瀏覽器面板隱藏）、iPhone 實機安全區、真實帳號收藏讀取；編輯表單本身仍為舊暖色（規格必改未含）；app 全域標頭在 390 佔 176px，使一畫面約 1 張卡（非收藏頁範圍）。Phase 4 service 接線因 5 小時額度剩 26% 未開工。

## VB-20261218-02｜QA 安全對齊＋撤銷按鈕文字（2026-12-18 22:00 Claude Code，老闆核准 QA 重新部署）

- 測試先行：test/sql/add-member-grants.sql 在 QA 修正前 FAIL（anon 可執行，只靠函式內 authentication_required 擋），套 20261218130000_add_member_grants（撤銷 public/anon，authenticated 保留，service_role 不動；QA 紀錄 20261218132347）後 PASS：擁有者加成員 OK、自降 owner_role_reserved、未登入 42501 permission denied；整筆回滾、0 殘留。正式庫本來就只有 authenticated，未套。
- 撤銷按鈕：行程金鑰改顯示「撤銷行程金鑰」與「確定撤銷這把行程金鑰？」，收藏金鑰不變；先寫 test/connector-revoke-label.test.js（修正前兩顆都是收藏）；assistant.js v5、shell v103。npm test 317/317；test:browser 320/390/430/1280 PASS。commit e6c7167。
- QA Preview 重新部署：dpl_3FzmvLGxmKC6Egm25pbMGRf86DER（voyage-book-muse-qxo2j1psf）；gateway 改釘並部署 q48nkq0j9（commit 87247f3）：OpenAPI 與程式逐字相同、10 路徑 11 操作；trips/favorites/commit 無金鑰與假金鑰 401（有 requestId）、management/maintenance/v1 404、DELETE 405、no-store。真實金鑰的收藏讀取與權限隔離 NOT TESTED（待 BB）。
- 舊 QA 網址 zgn8rvep2 已不再是 gateway 上游；老闆建 K1/K2 改用 qxo2j1psf。Graft 結構地圖已增量刷新（僅本機、無 --deep；已還原自動加入的 .gitignore 與 .ignore）。

## VB-20261218-02｜Phase 3 隔離 QA 驗收準備（2026-12-18 21:00 Claude Code）

- 核對：HEAD 477db80＝遠端；公開 QA gateway OpenAPI 與 v2Spec(gateway,{tripsEnabled:true}) 逐字相同（2.0.0、10 路徑 11 操作）；gateway 別名＝4we8t8dvc，釘 zgn8rvep2（最新 QA Preview，網站程式＝HEAD）。
- QA 資料（只看數量）：3 帳號（2 個 example.com 隔離帳號 A 有 2 趟、B 有 1 趟；1 個 gmail 不用）、4 趟旅程、0 共享、0 行程金鑰。
- 修正過時文件：docs/connector-trips.md 狀態改為「只在隔離 QA 啟用」；本檔兩處「未套／未部署」加註已過時。
- 發現：管理頁行程金鑰撤銷鈕文字仍為「撤銷收藏金鑰」（純文字，需重部署才修）。BB 建議 QA add_trip_member_by_email 的 anon 權限與正式對齊（需核准）。
- 待：老闆依 Notion 步驟用 A 建 K1、B 建 K2（T1，可編輯）→ BB 跑 13 項（清單、404、409 未批准、批准後 200＋同 ID 重送、另一 ID 409、舊版本 409、降為僅查看 403、移除 404、撤銷 401）。未重部署、未推 main、未動正式。

## VB-20261218-02｜QA v2 上線（2026-12-18 Claude Code，老闆核准）

- QA Supabase（agbetfwlvfqrkdkkvyoz）已套 20261218090000 retention（紀錄 20261218112812）與 20261218100000 trips（紀錄 20261218112826）。驗證：v2_maintain／v2_trip_* 只 voyage_connector 可執行、anon/authenticated 否；v2_trip_* 擁有者 voyage_projection、其 CREATE 已收回；既有 1 把收藏金鑰通過新約束。
- QA Preview dpl_DsBbnGHfRtWVaBDZkdTUtSB9nQN8（voyage-book-muse-zgn8rvep2，CONNECTOR_V2_QA＋CONNECTOR_V2_TRIPS_QA 以部署時變數開啟）：OpenAPI 10 路徑含 4 個旅程操作；無金鑰 401。
- v2 gateway 改釘 zgn8rvep2（qa-v2-gateway/gateway.cjs、測試、release-gate 文件），部署 voyage-book-muse-v2-gateway Production（4we8t8dvc，別名 voyage-book-muse-v2-gateway.vercel.app）：OpenAPI 10 路徑；trips/favorites/commit 無金鑰 401、假金鑰 401 帶 requestId（已達應用驗證）、maintenance 404、v1 404、DELETE 405、private no-store。npm test 316/316。
- 待 BB：以 QA 隔離帳號建行程金鑰，走 docs/connector-trips.md 驗收表。正式未動。

## VB-20261218-02｜正式 Connector 啟用前安全稽核（2026-12-18 Claude Code）

- 以 Supabase 連接器唯讀稽核正式庫 SECURITY DEFINER 函式與 8 張無政策表，結果與風險分級見 Notion。正式權限未改。
- 新增 supabase/migrations/20261218120000_security_definer_hardening.sql（只在物件存在時執行）：撤銷 4 個觸發器／事件觸發器函式對 public/anon/authenticated 的 EXECUTE；add_trip_member_by_email 禁止改動擁有者自己的成員列（修正前實測可把擁有者降成 viewer、旅程失去擁有者）。
- 測試：test/sql/security-definer-hardening.sql（拋棄式 schema-only 還原＋合成帳號，全部 rollback）修正前 FAIL、修正後 PASS、migration 可重跑；npm test 316/316。
- 老闆核准後已套 QA（紀錄 20261218101341，合成帳號實測後回滾、無殘留）：觸發器函式 API 不可執行、擁有者自降被擋、註冊／建旅程／加成員／免登入分享正常。正式庫待核准。

## VB-20261218-02｜Phase 3 旅程／行程 API（2026-12-18，Claude Code）

- 新 migration 20261218100000_voyage_v2_trips.sql（純新增，接在 20261218090000 之後）：v2_keys 允許「行程金鑰」（collection 為 null、trips 1–20、scopes trips:read／itinerary:write），舊收藏金鑰約束原樣保留；RLS 綁定的 v2_trip_role／v2_trip_document／v2_trip_save（透過網站自己的 save_trip_document：revision 檢查、can_edit_trip、change log、realtime）。
- connector/itinerary.js：白名單投影（不回 ledger、票券、還款、content、儲存路徑）＋11 種決定性操作（新增／修改／移動天數、景點、備案、攻略、待辦、打包；不支援刪除），預覽時配 id，提交時重放。
- connector/v2-trips.js：GET /trips、GET /trips/{id}/plan、POST /trips/{id}/change-previews、POST /trip-changes/commit；每次呼叫重查成員與編輯權；revision 變動 409；冪等重送；網站審核顯示旅程名稱與中文摘要。
- 開關：tripsEnabled 預設關；只有 QA 的 CONNECTOR_V2_TRIPS_QA=enabled 能開；正式沒有開關（需另核准）。OpenAPI 僅在開啟時多 4 個操作；QA v2 gateway 已放行固定路徑與方法。
- 網站：assistant.js 管理頁新增「行程編輯」金鑰（僅 tripsEnabled 時顯示）、審核顯示摘要；assistant.js?v=v4、shell v102。
- 測試：新增 test/connector-v2-trips.test.js 10 案例＋gateway 1 案例；全站 316/316；Chrome 管理頁 4 尺寸 PASS（430 走完行程金鑰→預覽→網站批准→提交）；手機回歸 PASS。文件 docs/connector-trips.md（Muse 使用規則、BB 驗收表、待裁決）。
- 未做（當時）：QA／正式都未套 migration、未部署、未開旗標。→ 已過時：QA 已於 2026-12-18 套用並部署，見上方「QA v2 上線」；正式仍未做。

## VB-20261218-02｜Phase 2 正式啟用前置（2026-12-18，Claude Code 接手 Codex）

- 接手核對：原工作樹 C:\Users\User\.codex\worktrees\voyage-ai-v1\travel-journal-v3，HEAD＝origin/main＝origin/codex/voyage-ai-v1＝fa111bf；唯一未提交為上次部署紀錄（已提交 d947f65）。基準 npm test 299/299。
- 新增 migration 20261218090000_voyage_v2_retention.sql（純新增）：v2_events.request_id、v2_maintenance 執行紀錄、security invoker 的 v2_maintain（批次 500×20 輪，記錄 complete）。
- 排程清理：vercel.json 新增每日 Cron /api/v2/maintenance（04:41 UTC），以既有 CRON_SECRET（≥32 字元）驗證，常數時間比較；無密鑰或錯誤一律 401、非 GET 400、不碰資料。QA gateway 不轉送此路徑。
- 正式寫入閘門：production 一律開 retentionGuard；48 小時內沒有 complete 清理就對外部寫入回 503 RETENTION_UNVERIFIED，讀取不受影響；管理 GET 回 retention.lastRun/fresh。
- 追蹤：所有回應加 X-Request-Id，v2 稽核每列寫入同一 request_id（成功、403、401 皆驗）。
- 文件：docs/connector-release-gate.md 新增「Production v2 activation runbook」（runtime 登入 SQL 範本與驗證、正式環境變數、首次清理、BB smoke、費用、回切）；connector-v2.md 更新。Graft build 增量刷新（還原 Graft 自動加入的 .gitignore /graft/ 與 .ignore，避免地圖被忽略）。
- 測試：新增 test/connector-v2-retention.test.js 6 案例；全站 305/305。
- 未做／待核准（當時）：QA 與正式都未套 20261218090000（本工作階段無 Supabase 存取）；未部署 QA Preview（新程式需先有此 migration）→ QA 部分已於 2026-12-18 完成；未建 runtime 登入、pepper、未設正式變數、未啟用 v2。

## VB-20261216-01｜fa111bf 已合入 main（2026-12-18 01:23 台灣，Claude Code）

- 老闆核准後 fast-forward 推送 main 5f9b6aa→fa111bf（force-with-lease 鎖舊值）。Vercel Git 自動正式部署 dpl_BeZ4eeuSn3QRuFFyGD9811trHa8u（ref main、sha fa111bf）READY；主要前端檔與 fa111bf 逐檔相同。v1/v2 仍 503 DISABLED，v2 金鑰 0。之後正式發佈回到正常 main 流程。

## VB-20261216-01｜正式部署完成，v2 關閉（2026-12-18 01:12 台灣，Claude Code）

- 正式 https://travel-journal-v3.vercel.app/ 部署 dpl_6Tr6MNGk9423sB4ayq5mkwQWhk1t，來源 fa111bf 的 git archive（Vercel CLI --prod）；回切點 dpl_FF8EYWGVWXqtinuiYPNuLWAXUfaa。遠端 main 仍 5f9b6aa，推 main 會自動部署舊版，合併需另核准。
- 備份：免費方案無 PITR，手動 pg_dump（PG 17.12）至老闆電腦 C:\Users\User\voyage-prod-backups\20261218（不進 Git），本機拋棄式 PG 還原演練列數／政策／函式／Storage 紀錄全部一致（Vault 除外）。
- Migration ①②③ 先在還原副本試跑，再依序套正式並寫 ledger（47→50）；既有收藏評分全 NULL，私有 schema 與函式 anon/authenticated 無權，收藏表授權不變。未建 runtime 登入／金鑰／pepper。
- 驗證：靜態資產 200、正式 ref、主控台無錯誤；/api/v1、/api/v2 全回 503 DISABLED。待驗：老闆登入後收藏日記與評分畫面。正式 v2 啟用另案核准。

## VB-20261216-01｜Claude Code 接手正式部署：BLOCKED（2026-12-18）

- fa111bf 已在 origin/codex/voyage-ai-v1，工作樹乾淨；遠端 main 5f9b6aa。Vercel CLI 可登入；正式站現行部署 dpl_FF8EYWGVWXqtinuiYPNuLWAXUfaa（2026-10-13，回切點），新版未部署，/api/v2/openapi.json 404。
- 以公開金鑰唯讀查 favorite_items.personal_rating 回 42703：三份 migration 未套用（② ③ 依賴 ①）。
- 停止原因：備份／PITR／Storage／還原演練沒有證據；本工作階段沒有 Supabase 管理權限。網站在缺欄位時會隱藏評分，可只部署網站，但需老闆裁決。詳見 Notion「Claude Code 接手回報」。未套 migration、未部署、未開 v2、未建金鑰、未推 main。

## VB-20261216-01｜正式候選建置，待最終核准

- 在原開發分支封存 BB 驗過的 JSONB／QA gateway 修正與正式建置。正式網站可建置，v2 預設關閉；正式 opt-in 使用獨立 Production 變數與 canonical host、專案／DB 綁定。正式 v1 不開放，QA gateway 繼續固定到隔離 Preview。管理中心不依賴正式 v1。
- 三份遷移原文不改，隔離驗證先評分、再 v1 共用角色、再 v2；無正式 DB 查詢或套用。備份、權限清單、設定與上線 QA 見 [部署指引](docs/connector-release-gate.md)。
- 老闆轉述 BB 遠端舊版本及重送衝突 409 PASS；未覆蓋其他待驗案例。保留正式備份演練、核對正式設定及遷移歷史、正式 v2 啟用全部待批准。本機提交後停止，不推送、不部署。額度未知。

## VB-20261216-01｜BB 真實寫入 PASS，正式上線門檻

- Notion 已確認 BB 以真實 QA 金鑰完成讀取、預覽、人工批准、提交、同冪等 ID 重送及讀回。此輪隔離全站 293/293；v2/Gateway 聚焦 11/11，補同帳號跨資料夾不可讀／改及目標不變；其餘五項負向亦有隔離證據。BB 遠端負向仍待驗，限流建議沿用隔離結果。
- [部署包與驗收指引](docs/connector-release-gate.md) 記錄 migration、備份／還原、環境、權限、已知風險與 QA。現行配置只支援 QA Preview，正式可部署版本尚未產出；待核准後另做 production-safe build 與 scope review。未推送、未部署、不接觸正式庫；額度未知。

## VB-20261216-01｜獨立 v2 QA gateway

- 2026-12-17：老闆核准只在獨立 gateway 專案使用 Production target。第二次嘗試從隔離封包工作目錄顯式指定 gateway 設定，首個成功部署 dpl_x7Katkhqq1mjxSwLeitkGj36F2ER。公開 OpenAPI 200（6 項）；無效金鑰 GET／POST 401、管理 404、DELETE 405、private/no-store，QA 直連仍 302，v1 OpenAPI 200。精準新增 gateway Production → QA Preview OIDC 規則，v1 規則不變，無 bypass。BB 真實寫入待驗；本次未推送、未動正式站或任何資料庫。

- 已完成 gateway、封裝腳本與 4 項測試，沿用 v2 合約及上游權限。僅轉送固定 QA Preview 的收藏操作；不轉送管理端點、Cookie、呼叫者 Authorization/OIDC，不跟隨轉址或快取。沒有資料庫憑證。
- `npm.cmd test` 291/291。以既有 PGlite handler 串接驗證：唯讀禁止寫入、批准前 409、批准後提交、同一冪等值重送、撤銷後拒絕。封包契約測試通過。
- BLOCKED：獨立 Vercel 專案尚不存在，Vercel 新專案首次部署使用 Production target，需明確核准僅獨立 QA gateway 的首次部署；未建立專案、未修改 Trusted Sources、未推 main、未部署、未動資料庫。BB 真實寫入未驗。額度未知。見 [QA 指引](docs/connector-v2.md)。

## 2026-12-17｜VB-20261216-01 Phase 2：收藏寫入 QA 交接

- 沿用家用原工作樹（codex/voyage-ai-v1，起點 f4d5b3e），保留已驗證的手機流程及 QA 草稿。Phase 2 只允許固定隔離 Preview 明確啟用；v1 金鑰和入口不升權。
- 新增 v2 管理介面與獨立 24 小時收藏資料夾金鑰、讀／寫／評分分權。所有寫入由本人檢閱精確預覽後批准，單筆及最多 50 筆整批提交；去重只有提示，重送冪等、版本不符拒絕。維持 RLS、私人回應不快取，限流每把金鑰每分鐘 10 次寫入。稽核只留操作摘要；30 天清理由管理活動觸發，尚非保證定時排程。
- PASS：`npm.cmd test` 287/287、v2 五個 PGlite 整合案例、Chrome 管理表單 320/390/430/1280（含 390 v2 建立→核准→提交→撤銷）、`npm.cmd run test:mobile` 四尺寸。手機測到匯入、取消回來源、未選旅程提示。Graft 0.31.0 結構地圖 86 卡、check 通過；交接只納入 Markdown 卡，不提交原始快取。隔離 Supabase 僅唯讀核對收藏欄位、預設值與 RLS，未套用 Phase 2 SQL。
- 除錯：PGlite 先抓到失敗批次會回滾限流計數；調整為在 SQL 函式內回滾資料，外層仍計次及稽核。瀏覽器共用測試夾具需隨成功新增調整筆數。未重做已有流程；本批用測試先行、Supabase 權限核對、Graft 與 Notion 交接。
- 未驗證／BLOCKED：BB 的遠端 v2 Custom Connector（沒有新部署或 QA migration）、iOS Safari 實機、新版本遠端分享。Vercel CLI 目前無法重查團隊權限；分支靜態設定排除自動部署，未推 main、未修改正式資料庫。下一步按 [v2 QA 指引](docs/connector-v2.md) 確認受保護的入口與隔離 migration，再給 BB 實測。模型精確版本、Token、剩餘額度百分比與恢復時間未知。

## VB-20261216-01｜原工作樹接手與 Phase 2 門檻

- 家用原工作樹 codex/voyage-ai-v1，HEAD 與追蹤分支同 f4d5b3e。保留未提交手機、Connector 及 QA 草稿，未從遠端重做。Graft 結構刷新 83 張卡，僅本機，不使用 deep。
- 第一批：本回合 npm test 282/282、Connector Chrome 四尺寸、手機版 Chrome 320/390/430 與桌面、收藏及分享聚焦測試 29/29。跨旅程媒體、關閉票券區及過期分享拒絕為自動化夾具驗證；有效遠端分享與 iOS 尚待 BB。評分雙瀏覽器 QA 見下（4、2、null），本回合未重新寫入 QA。
- /api/v2 暫等重大裁決：獨立短效且限定收藏的寫入憑證、人工核准如何綁定評分／批次、原子提交及留存／限流。既有 v1 不升權。只跑安全範圍的測試，未開新端點、未部署、未改資料庫、未提交或推送。交接前檢查憑證、自動部署及地圖公開範圍。額度與恢復時間未知。

## P1-B 第二批｜手機匯入、取消、未選旅程

- 儀表板空狀態及預設「我的旅程」新增 JSON 入口，沿用建立本機旅程後的既有匯入流程。範本不覆蓋已輸入內容；唯讀旅程拒絕匯入。建旅程前取消不留新資料，建好旅程後取消 JSON 只關閉匯入，保留已建立的旅程。
- 未選旅程的五個快捷工具呈現未啟用並提示，不換頁；仍可用匯率計算。從匯率帶入記帳再取消／關閉會回到原計算機並保留金額。更新對應資產與快取版本。
- 離線 Chrome 回歸腳本已涵蓋上述流程，測試不連正式環境；iOS 實機及雲端帳號流程另驗。未部署。

## 2026-12-17｜P1-B 第一批：手機版面與表單

- 沿用隔離 worktree，移植先前草稿的窄屏樣式。320px 預算卡原本造成 322/320 溢位；旅程表單的桌面 span 2 又會建立隱含第二欄。已修正、保持桌機兩欄。手機導覽獨立滑動、底部依快捷列高度及安全區留白、新增旅程移回清單標頭、金額使用 decimal inputmode。同步更新快取版本。
- 新增 scripts/test-mobile-layout.cjs，從磁碟提供本機頁面、阻擋外部網路。320×568、390×844、430×932、1280×800 通過版面及七種彈窗按鈕檢查。npm test 282/282、Connector 四尺寸、git diff --check 通過。
- 未部署。下一小批驗匯入按鈕、取消回來源、未選旅程提示；iOS 實體鍵盤及 Home Indicator 另驗。

## 2026-12-17｜P1-A 收藏評分雲端驗證

- 隔離 Preview https://voyage-book-muse-kb14njid8-bill1997tws-projects.vercel.app ，dpl_CLPRCxtKpma1may2BiPgDRxg6tRM，已驗 app.js v52 及 QA 配置，不動正式站、資料庫結構或既有 Muse gateway。
- 實測兩個獨立 Chrome 工作階段，裝置 A 用表單新增 4 星、改 2 星、取消為未評分；裝置 B 每次切回收藏日記顯示正確狀態，隔離唯讀 API 同步回 4、2、null。移除本次假收藏；此為真實隔離雲端與 Chrome，不代表實體 iOS、離線評分或收藏匯入匯出已驗。
- 可交 BB 複驗。待 P1-B 手機操作回歸；正式部署另等核准。

## 2026-12-17｜P1-A 收藏評分重新讀取

- P0 隔離 QA 依 BB 回寫驗收通過：六項 200、既存未授權旅程不在清單且直接查 404、撤銷後同金鑰回 401。整體任務續做 P1。
- P1-A：切回收藏日記之前只重畫記憶體舊資料；app.js 改為觸發既有 reload。index.html、sw.js、cloud-sync.js 與版本測試同步升版。未改評分資料格式、資料庫或 Connector 合約。
- test/connector-ui.test.js 以隔離 PGlite 改已儲存的評分，模擬另一裝置更新，同一頁切回收藏應顯示新星等；舊版未更新而失敗，修後通過。同測試涵蓋 1–5 選項、新增、修改、取消、舊資料及 API 讀回。npm.cmd test 282/282；npm.cmd run test:browser 四尺寸；git diff --check 通過。
- 下一步：隔離 Preview 以兩個獨立瀏覽器工作階段驗證有內容的收藏、重登、切回頁面和 API 讀回。現有收藏日記為登入限定，本機收藏評分與收藏匯入匯出不在此修補內。未部署、未遷移，額度未知。

## VB-20261216-01｜BB 實際串接，旅程權限待補

- BB 回報 OpenAPI 200、capabilities 200（readOnly、只有 favorites:read）、favorites 200（空清單）、trips 403 SCOPE_REQUIRED。表示 Connector 可達、現有金鑰有效、旅程權限按設計被拒；不是 Preview 或登入故障。
- 已在 BB 驗收回覆下補金鑰建立、權限、驗收、撤銷步驟。老闆須用同一隔離 QA 帳號在管理中心至少勾選一趟雲端測試旅程，才會加入 trips:read；收藏視需要另勾。金鑰僅由老闆存入 Muse 安全欄位，不記錄值。BB 待驗勾選旅程、三項詳情、未授權旅程 404、撤銷後 401。未改程式、未部署、未代產或撤銷金鑰。

## VB-20261216-01｜獨立 QA 入口已上線

- 經老闆單獨核准，僅部署 voyage-book-muse-gateway 的 Vercel Production，dpl_DudJFGDs1jJJqRcUbiSek21e6tSh，READY。公開規格 https://voyage-book-muse-gateway.vercel.app/openapi.json；API Base https://voyage-book-muse-gateway.vercel.app/api/v1。未部署正式小本本、未遷移資料庫。
- Trusted Sources 只新增指定 gateway 專案的 production → voyage-book-muse-qa preview；觀測登入保護未變。gateway 固定上游為 bma6pbbv8，沒有任何 Supabase 憑證。直接訪問原 QA Preview 規格仍 302；gateway 規格 200、六項、servers 指向 gateway。無金鑰／格式正確的虛構金鑰均 401，POST 405、management 404；回應均 private, no-store。設定信任前虛構金鑰回 503，設定後回 401，確認已到應用金鑰驗證。
- BB 自行以隔離測試帳號登入受保護原 QA Preview，於 AI 助理與 API 管理建立限指定旅程及（需要時）本人收藏的短效測試金鑰；在 Muse 安全欄位填 X-API-Key。勿用正式帳號資料。驗收以六項 GET、非授權旅程 404、撤銷後 401 為準。尚未以真正 BB Custom Connector 或有效金鑰經 gateway 讀取，不能宣稱 BB PASS。撤回方式：於 QA Trusted Sources 移除 gateway 規則，再撤銷 QA 金鑰。

## VB-20261216-01｜獨立入口設計

- 已新增 qa-gateway（獨立 Vercel 轉接、固定 QA 上游、OpenAPI 用既有合約）與 test/qa-gateway.test.js；先觀察缺實作失敗，再重跑四項通過。部署只暫存入口、共用合約及專案連結；不含原網站及資料庫設定。
- 已建立免費帳戶下的空白專案 voyage-book-muse-gateway（prj_lx0dtaZTdmMd373GSayQhLrqtGaD），未連 Git。首次部署指定 Preview，被 Vercel 以 first_deployment_production 拒絕。未執行 --prod、未修改 Trusted Sources、未開放入口。既有 voyage-book-muse-qa 保護維持。下一步需單獨核准新 QA 轉接專案的首次 Production 部署；正式小本本仍禁止部署。Vercel 路由與 OIDC 端到端未驗，BB BLOCKED。

- 老闆已核准開放隔離入口：獨立 Vercel 專案，只提供六項授權 GET 與 OpenAPI，保留原 QA Preview 登入保護；短效 OIDC 信任只限入口到指定 QA 環境。入口無 Supabase 憑證，不跟隨轉址、不快取、不轉送帳號管理或寫入。遇到需付費或隔離失敗即停。測試拒絕規則後才部署；BB 驗收須另跑。

## 2026-12-17｜VB-20261216-01：驗證及技能效率批次

- 12:48 台灣開始，GPT-6.2-sol；Token、剩餘額度及恢復時間未知。批次範圍：接手、核對 P0 證據、確認對外入口裁決。HEAD 65b4974，codex/voyage-ai-v1；保留 6 個已修改檔及未追蹤的本檔、CA、graft/，不覆蓋、不提交、不部署。Notion 無其他工程師領此任務；無法確認外部程序是否操作同一工作樹。
- 本批 PASS：npm.cmd test 278/278；npm.cmd run test:browser 320×568、390×844、430×932、1280×800 管理表單；git diff --check；隔離 Preview bma6pbbv8 無憑證抓規格回 302。這是 Vercel 登入保護，不是應用 401。
- 上批實測證據（非本批重跑）：[QA Preview](https://voyage-book-muse-bma6pbbv8-bill1997tws-projects.vercel.app) 通過 Vercel 短效 OIDC 後兩份規格皆 200、6 項唯讀端點，無應用憑證的 trips／management 為 401、private/no-store；QA 設定未含已知正式 ref。A/B 隔離、六項 GET、未授權及跨帳號拒絕、雲端評分讀取與調為 5 有 PASS 日誌；評分改回 null／4、金鑰實際撤銷的最後輸出沒有留存，需核對，不能記 PASS。無本次遷移。
- BLOCKED：BB 真實連線。先前已同意 B 架構；依最新指示獨立 QA 對外網址開放前須裁決，不解除原 Preview 登入或交付專案級憑證。建議固定 QA 上游，僅公開規格，六項 GET 帶應用 X-API-Key，短效 OIDC 限同團隊指定入口到 QA Preview，不轉送其他路徑或重新導向。撤回信任即停止。核准後先驗證入口、應用拒絕、快取與測試金鑰狀態，再交 BB 匯入新規格、執行六項讀取及撤銷測試。
- NOT TESTED：使用者瀏覽器跨裝置評分、本機評分及匯入匯出；現有收藏日記要求登入。手機全站、匿名分享完整回歸及 iOS 實機尚未驗；Hash 暫緩。
- 技能：mattpocock grill-me/grilling 用於單一新增安全裁決；obra systematic-debugging 沿 302→路由注入 path→401 分層核對，verification-before-completion 用於重跑本機驗證。Graft 0.31.0 既有 78 張 wiring cards、check 通過，定位 handler、環境、收藏、分享與手機入口，不重建、不用付費 deep；SQL/設定走精準搜尋。anthropics skill-creator 已安裝，未執行：BB 串接未驗收，現有文件足夠，不新建 Skill。技能版本未提供。無節省 Token 的可比較基準。
- 本批未見新的上下文精簡，重讀進度及指引是接手核對；無重複開發、需求或測試失敗重工。上批最初只處理 __route，預覽仍 401，改以受保護的固定診斷旗標確認實際注入 path；下次先比較平台與本機分層輸出。到此使用者回答 0 次，提出 1 題。

## 2026-12-17｜P0 實測定位

- 隔離診斷 Preview 8amynsgo6 證實 Vercel 重寫保留原路徑且注入同值 path，!url.search 因此失敗。規格被送進資料 API 驗證並回 401。已移除臨時旗標，只消除單一且完全相符的 path，補規格、分頁、管理、權限測試。舊測試網址勿交付。

## 2026-12-17｜VB-20261216-01 P0 路由第一批

- 已核准 B：隔離唯讀入口，保留 Vercel 登入保護。未核准正式部署。分支及工作樹見下。connector/handler.js 僅接受與原路徑一致的單一 __route；test/connector.test.js 加入六項 GET、管理與分頁測試；.vercelignore 排除交接檔及獨立入口。
- node --test test/connector*.test.js 21/21、git diff --check 通過。QA f24enc8a6 以專案短效 OIDC 實測仍為靜態 200／動態 401，故 __route 並非完整原因。下一步只對隔離 Preview 比對路由旗標，不記錄參數值。隔離庫起始使用者、旅程、收藏及有效金鑰均為 0，無新遷移。

## VB-20261216-01｜2026-12-16 23:59（台灣）盤點批次

- Codex 進行中，BB 驗收。下列工作樹、分支 codex/voyage-ai-v1、HEAD 65b4974、6 項未提交清單、QA 網址、SQL 狀態仍適用。此次只更新本檔與 BB 辦公室任務，未改程式、未部署、未套 SQL。剩餘額度與回復時間未知。
- 重跑 npm.cmd test 277/277、npm.cmd run test:browser 四尺寸管理表單 PASS、git diff --check 通過（CRLF 提醒）。僅 Chrome，非手機全站或 iOS 實機。
- 使用 scripts/isolated-fixture.cjs 的 fixture().request，以 options.url 比較 GET /api/connector?__route=openapi.json 和 /api/v1/openapi.json 均 200，但 /api/v1/openapi.json?__route=openapi.json 為 401。handler.js 規格分支要求無查詢參數；Preview 內部請求型態仍待確認。外部 GET /openapi.json、/api/v1/openapi.json、/api/v1/trips 不帶憑證且 redirect:manual 皆 302 至 vercel.com，不能以此判定登入後的 API 狀態。
- Grill Me Q1：先決定隔離 QA 對 BB 的存取方式；保留登入保護，不交付專案級密鑰。待決後按下列下一步補測與修正。BB 尚未連線，請勿判定通過。

更新：2026-12-16（台灣）｜[BB 辦公室 #3](https://app.notion.com/p/4383eae9cf448140962dc9c3576675f5)｜交接檔已建立，Connector Phase 1 未驗收。

## 先定位，不換分支

- 在 PowerShell 進入 `C:\Users\User\.codex\worktrees\voyage-ai-v1\travel-journal-v3`，查 `git status -sb`、`git log -3 --oneline`、`git worktree list`。本次分支 `codex/voyage-ai-v1`，基準 5f9b6aa，HEAD 65b4974。不是 ticket_memory 下面同名的舊目錄。
- 先讀 [AGENTS.md](AGENTS.md)、[Connector 操作與驗收](docs/connector.md)、[手機八項與分支對照](docs/mobile-backlog.md)。操作文件的「未部署」是舊標題，以下為本機及 QA 快照。先看 BB 當前派工與進行中狀態，勿與別人平行修改；結束前更新本檔與對應任務。
- 86721ec：唯讀 API、金鑰管理中心、星級、OpenAPI 與隔離測試。65b4974：驅動初始化和打包排除。未提交：`api/connector.js` 動態載入 postgres、TLS 與錯誤分段，`connector/supabase-root.crt` 公開 CA（尚未追蹤），`vercel.json` 打包及 `test/connector-preview.test.js`、`test/connector.test.js`。保留一起審查，不要丟棄憑證檔或重置工作樹。#3 僅新增此交接檔。
- 兩份審核用 SQL：`supabase/migrations/20261215031407_favorite_personal_rating.sql`（可空 1–5 星，舊資料 null）及 `20261215085302_voyage_connector_v1.sql`（私有金鑰、事件、限流、受 RLS 約束的投影）。先前只套用於獨立 QA；不要將這兩份當完整歷史重跑。測試交易已回滾，不能假定已有 Muse 資料。

## 已驗證與重現

- 依 lockfile 安裝（已有依賴可略過）：`npm.cmd ci`。本次 `npm.cmd test` 277/277；`npm.cmd run test:browser` 本機 Chrome 管理表單 320×568、390×844、430×932、1280×800 通過，採隔離資料，非 iPhone 實機。上述三個 JS 逐檔 `node --check` 和 `git diff --check` 通過（僅 CRLF 提醒）。
- QA 專案 voyage-book-muse-qa，僅限該專案 Preview 與同名隔離 Supabase。當次 [Preview](https://voyage-book-muse-7mqt02pvh-bill1997tws-projects.vercel.app)；外部未登入 GET /openapi.json → 302。通過 Vercel 保護後，GET /openapi.json → 200、6 路徑；/api/v1/trips 不帶 X-API-Key → 401、private/no-store，符合預期；/api/v1/openapi.json → 401，不符合預期。本輪臨時自動化授權已撤銷，確認剩餘 0、登入保護未變。不可將密鑰或繞過參數放入網址、文件或紀錄。

## 下一步（非已完成）

1. 先在本機針對 `connector/handler.js` 和 `vercel.json` 補 rewrite 測試：公開路徑與內部 /api/connector、帶單一同值 __route、重複／不符值和正常分頁。懷疑公開路徑附帶內部參數使 !url.search 不成立，尚未確診。要求兩份規格皆 200、servers 同部署、未知參數仍拒絕；不可放寬資料路由權限。
2. 確認 QA 的合法存取方式再讓 Muse 驗收，未取得授權就回報 BLOCKED。依操作文件以獨立 A/B 假資料測建立、指定旅程、每日行程、旅伴、收藏 4 星及 null、跨帳號拒絕與撤銷後 401。尚未驗證真實 Muse、隔離雲端端到端評分及 iOS Safari。
3. 手機八項依 backlog 分開合併與測試，不覆寫其他 worktree。不推送、不動正式站 travel-journal-v3 或正式庫 Travel Bill Cloud Dev；正式遷移、付費、Phase 2 寫入須另核准。
