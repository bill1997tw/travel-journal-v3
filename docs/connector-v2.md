# Collection Connector v2 ??QA handoff

Production is disabled by default and must not be activated without release approval. See [production release gates](connector-release-gate.md) for separate settings and rollout. The existing public Muse gateway still exposes only the six v1 reads. Never send a v2 key there or loosen Preview Protection. Before live QA, verify the linked QA Vercel project, QA Supabase ref and dedicated connector role. Enable CONNECTOR_V2_QA only in the pinned QA Preview. Do not repoint either QA gateway at production. If any gate fails, stop.

## Separate v2 QA gateway

The gateway packages only its function and the shared v2 contract. Run `node scripts/pack-qa-v2-gateway.cjs NEW_STAGING_DIRECTORY`. Verify that the staging directory contains no website files, Git metadata, project linkage or credentials. Link only to the dedicated gateway project; never to the website or the v1 gateway. Configure Vercel Trusted Sources on the existing QA website project for only this gateway's project identity and its designated environment ??QA Preview. Do not share a static bypass credential. The gateway pins a single QA Preview deployment, forwards only the application key and the gateway's server-side OIDC, and has no database credentials.

Verified [public OpenAPI](https://voyage-book-muse-v2-gateway.vercel.app/openapi.json) and [API base](https://voyage-book-muse-v2-gateway.vercel.app/api/v2): deployment dpl_x7Katkhqq1mjxSwLeitkGj36F2ER. Run the deployment command from the isolated staging directory and explicitly select its vercel.json; otherwise the CLI may pick up the application config. Only the independent QA gateway uses the approved Production target. Keep the protected QA URL for browser-only approval and key management.

## BB smoke test on a separately approved QA deployment

1. In the isolated website use **AI ?拍???API 蝞∠? ???嗉?撖怠嚗??Ｘ葫閰佗?**. Choose a disposable collection and explicitly opt in to the desired scopes. The key is displayed once and expires in 24 hours. Store it only in the connector's X-API-Key secret field. External QA access needs a separately approved protected transport; don't reuse the public v1 gateway.
2. API base: QA origin + /api/v2. OpenAPI: QA origin + /api/v2/openapi.json. The spec intentionally excludes management. Read GET /favorites; verify only the selected collection is returned. Include a second test account and other collection for negative checks.
3. POST /favorites/duplicates:check or /favorite-imports/preview with an items array. Warnings are advisory; the batch must be 1??0 items. Content is unchanged until commit. Individual creation uses POST /favorites; edits and ratings use PATCH /favorites/{id} and PATCH /favorites/{id}/rating with the returned version. Ratings require separate permission and only an explicitly supplied user rating or null.
4. Submit only the preview ID to the website owner. In management review the shown collection and exact payload and approve it; the website supplies the bound digest. Pending previews expire after 15 minutes. POST /favorite-imports/commit with previewId and a fresh UUID idempotencyKey; retry with that same UUID. A stale edit returns 409 and requires a new preview. Do not retry by issuing a new key for the same commit.
5. Check unapproved and expired previews, cross-account rejection, conflicts, no-store, and 429 after ten write requests in a minute. Last, revoke the key from the website and retry the same API call (401).

Audit stores timestamp, account/key ID, allowlisted operation type and HTTP status, not user payloads or credentials. Cleanup of expired preview payloads and audit rows over 30 days runs opportunistically on management activity in QA, and on a daily scheduled job (`/api/v2/maintenance`, CRON_SECRET) in Production, where writes fail closed if no complete run exists within 48 hours. Audit rows carry the response `X-Request-Id`.

## Local evidence and rollback

Run `node --test test/connector-v2.test.js` for PGlite fixture migration and role checks, `npm test` for all regression tests, and the browser/mobile scripts. No test should point at production. For an isolated rollback, turn off the v2 flag and revoke QA keys; no public-table columns or existing favorites need to be dropped. Any database rollback must be reviewed separately; do not remove existing Phase 1 functions, policies or data.
