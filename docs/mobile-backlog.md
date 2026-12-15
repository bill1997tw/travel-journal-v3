# 手機需求保留紀錄 · 2026-12-15

此分支從正式基準 5f9b6aa 開出，沒有把其他工作樹的整套修改併入。以下為盤點，不是上線聲明。

| 項目 | 來源與進度 |
|---|---|
| 1 彈窗單欄、金額鍵盤與操作按鈕 | codex/mobile-responsive-batch-1 本機草稿，iOS 實機待驗 |
| 2 底部導覽、Home Indicator 留白 | 同上，量測高度及 safe area |
| 3 FAB 避開內容 | 同上，縮窄時新增按鈕移回清單標頭 |
| 4 上方導覽獨立橫滑 | 同上，320/390/430 與桌面須再跑 |
| 5 空狀態 JSON／模板匯入 | 未完成，檢查登入、權限與重繪 |
| 6 取消回到來源 | codex/polish-trip-memory-mobile 局部草稿，待驗匯率→記帳→取消、關閉 |
| 7 未選旅程導覽與提示 | 同上，待驗停用樣式與點擊提示 |
| 8 收藏星級 | 本分支沿用既有評分草稿，僅隔離測試；待雲端驗收 |

Hash 路由另立批次，不能搶走分享與登入回跳。記憶片段／移除作品介面、詳細說明選填仍保留在原工作樹。
合併時逐段比對 account-favorites.js、index.html、cloud-sync.js、sw.js 與各測試的版本號；不要以本分支覆寫原檔。
沿用手機版工作樹 docs/mobile-layout-qa.md 與 scripts/test-mobile-layout.cjs；Connector 的 Chrome 測試不取代整站手機回歸。
