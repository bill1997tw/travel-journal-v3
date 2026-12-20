# Trip & Itinerary Connector (Phase 3) — QA handoff

Status: **enabled in isolated QA only** (2026-12-19). QA Supabase `agbetfwlvfqrkdkkvyoz` has `20261218090000_voyage_v2_retention.sql` and `20261218100000_voyage_v2_trips.sql`; QA Preview `voyage-book-muse-bdnvbqtit` (dpl_GjyiA5UCqHT4e5EaLAgVJQdc1eDD) runs with `CONNECTOR_V2_QA` and `CONNECTOR_V2_TRIPS_QA` on; the public QA gateway `https://voyage-book-muse-v2-gateway.vercel.app/api/v2` is pinned to it. BB remote acceptance passed (12/13, #2 NOT TESTED) on 2026-12-19. Production switch (owner approved 2026-12-20): `CONNECTOR_PROD_TRIPS=enabled` (exact value, Production scope only) together with the complete `CONNECTOR_V2_PRODUCTION` configuration; production still requires both migrations above, and writes stay behind the retention guard and website approval. Not yet set in production. `CONNECTOR_V2_TRIPS_QA` in Production, or `CONNECTOR_PROD_TRIPS` in Preview, disables v2 there (see `test/connector-prod-trips.test.js`).

## Model (same guarantees as Phase 2 favorites)

- **Separate trip keys**: issued only from the verified website session (Management → 行程編輯). 1–20 explicitly chosen trips, scopes `trips:read` and/or `itinerary:write`, 24 hours, shown once. A trip key cannot touch favorites and a favorites key cannot touch trips. Existing v1/v2 keys gain nothing.
- **Membership re-checked on every call** through RLS-bound functions (`v2_trip_role`). Writes require the caller to be owner/editor of the trip at preview, review and commit time; losing access returns 404/403.
- **Exact approval**: `POST /trips/{id}/change-previews` validates the whole batch (1–50 operations) against the current document revision, assigns ids, and stores nothing in the trip. The owner reviews the human summary + exact operations in the website and approves; only then `POST /trip-changes/commit` applies them.
- **No overwrite**: commit re-reads the document; if the revision changed since the preview (website edit, another member, another commit), it returns 409 and the assistant must make a new preview. The save goes through the website's own `save_trip_document` (revision check, `can_edit_trip`, change log, realtime refresh).
- **Idempotent**: retry commit with the same `idempotencyKey`; a different key for a committed preview is 409.
- **Allowlisted fields only**: reads return days/items (time, title, type, address, maps link, hours, highlight), alternatives (備案), guides (攻略庫), to-do and packing lists. Never ledger, tickets, repayment details, media storage paths or the free-text item `content`.
- **No deletion** of days, items, alternatives, guides or list rows. Supported: addDay, updateDay, addItem, updateItem, moveItem (re-order or change day), addAlternative, updateAlternative, addGuide, updateGuide, addListItem, updateListItem (incl. checking off).
- Audit (`v2_events` with request ID), rate limits (10 writes/min/key), retention guard and `no-store` apply unchanged.

## Assistant (Muse) usage rules

1. Never hard-code a trip name. Call `GET /trips` first. If zero trips match the user's words, say so; if more than one could match, list the candidates and ask. Do not guess.
2. Call `GET /trips/{id}/plan` and use its `revision` and item ids. Build one preview per user request; show the returned `summary` to the user and give them the `previewId` to approve on the website.
3. After the user approves, commit with a fresh UUID `idempotencyKey`; on network error retry with the same key. On 409, re-read the plan and make a new preview; never retry blindly.

## BB QA checklist (after QA migration + flag)

| Case | Expected |
| --- | --- |
| Key for a viewer-only trip with itinerary:write | 403 TRIP_EDIT_REQUIRED |
| GET /trips with a 2-trip key | only those 2 trips |
| GET /trips/{other}/plan | 404 |
| Plan contains no ticket URLs, ledger, repayment, notes content | PASS by inspection |
| Preview → commit without approval | 409 |
| Approve in website → commit → replay same key | 200, identical body |
| Edit the trip in the website, then commit an older approved preview | 409, website edit kept |
| 51 operations / unknown op / delete attempt / `javascript:` link | 400, no preview stored |
| Remove BB from trip, then plan/commit | 404 |
| Favorites key on /trips, trip key on /favorites | 403 |
| Revoke key, retry | 401 |

## Decisions recorded for owner review (implemented conservatively, adjustable)

- Editors (not only owners) may issue write keys for shared trips — mirrors the website's edit permission. Other members see the change after approval.
- Item free-text `content` is excluded from both read and write (may contain booking references).
- No delete operations.
# 新增支出

新的旅程金鑰可勾選 `expenses:write`，既有金鑰的授權維持原樣。透過 `trips:read` 取得要記帳的旅程與目前的 `revision`，以 `POST /trips/{id}/expenses/preview` 送出 `revision`、台幣整元 `amount`、`category`、位於旅程期間的 `date`（YYYY-MM-DD）與選填的 `notes`。可用類別為住宿、交通、餐飲、景點、購物、雜支。

由網站帳號查看、批准後，以同一把金鑰呼叫 `POST /expenses/commit`，送出 `previewId` 和 UUID 格式的 `idempotencyKey`。重試使用同一個冪等鍵。若旅程版本已變動，回 409 並重新產生預覽。提交成功後支出進入旅程的記帳與預算分析。

## 修改或刪除支出

用原本的 `expenses:write` 金鑰和最新旅程 revision，呼叫 `POST /trips/{id}/expenses/edits/preview`。傳入 `expenseId`、`action`（`update` 或 `delete`）及 `revision`。修改時以 `fields` 傳要改的金額、類別、日期或備註，刪除時省略 `fields`。可以從新增預覽或網站支出編輯視窗的「支出編號」取得 ID。既有支出內容只在本人批准頁可見。

網站收到並批准預覽後，使用既有 `POST /expenses/commit` 和同一冪等鍵提交。若有連動代墊，請在網站處理。API 不修改外幣支出的金額或原匯率。
