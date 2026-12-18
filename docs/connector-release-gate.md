# VB-20261216-01 — Release package and stop conditions

> **Status update 2026-12-18 (Claude Code).** fa111bf is live on main (website only, v1/v2 return 503 DISABLED); migrations ①②③ applied to production after a manual dump and disposable restore rehearsal (ledger 47→50). See PROGRESS.md. The Phase 2 activation prerequisites below ("Production v2 activation runbook") were added afterwards and are **not** applied to production.

Status: production-build candidate, not deployed or authorized for activation. BB passed a real QA read, create preview, human approval, commit, idempotent replay and readback. The owner additionally relayed BB's remote stale-version and replay-conflict 409 passes; record these separately from Codex fixture results and from any unverified BB cases.

## Evidence and BB retest

Run `node --test test/connector-v2.test.js test/qa-v2-gateway.test.js` against disposable PGlite data. It checks a real handler through the gateway as well as the same-account/different-collection boundary. Use the existing QA gateway and its OpenAPI only for BB's remote tests; use the patched protected QA Preview at `https://voyage-book-muse-dke3jq11o-bill1997tws-projects.vercel.app/` for key issuance, approval and revocation. Never use production accounts or keys. Record status, request ID if available and Taiwan timestamp; do not include credentials.

| Case | Isolated expectation and BB's remote procedure |
| --- | --- |
| Read-only | Issue a separate key with only favorites:read. Confirm GET 200 first, then POST /favorites with a QA title → 403 SCOPE_REQUIRED. |
| Collection isolation | Create test folders A and B under the same QA user. Put a disposable item in B; use B's key to obtain its ID and version. A's GET must omit it; PATCH /favorites/{B ID} with A's write-enabled key and B's version → 404. Re-read with B key to prove no change. No guessing identifiers. |
| Stale version | Read A's disposable item and record its current version. Create an edit preview, then edit the same item in the QA website. Verify the version changed. Approve the original preview without regenerating it, then try commit → 409; verify the newer website edit remains. |
| No approval | Create a new preview, never approve it, then POST /favorite-imports/commit with its previewId and fresh idempotencyKey UUID → 409; GET must show no created item. Do not reuse the successful preview. |
| Rate limit | Prefer isolated evidence. If BB explicitly retests, use a spare QA key only: send up to 11 low-cost POST duplicate-check requests in one server minute, no commit. Stop on 429; check Retry-After and avoid hammering or retry loops. A window boundary may reset the count. |
| Revocation | Last, confirm a disposable key GET 200, revoke it in the QA manager, and retry GET with that exact same saved key → 401. |

## Production commit and build gate

Production main observed at `5f9b6aa44faa8465465ec8e4248bafb48b5d01da`; previous QA branch remote `cec8190b13486d6284e6a918e79837bd29be0264` does not contain the later JSONB fix or v2 gateway. The local candidate captures those changes and the production build gate; use its exact commit from the Notion handoff. No deployed release SHA is assigned.

The allowlisted site build now handles both modes: Preview emits only its isolated settings; the canonical Production site emits the existing live public client configuration without publishing connector secrets or a static spec. Production v2 is disabled by default; missing or mismatched settings fail closed. v1 remains QA-only, and the old QA gateways remain pinned to QA. Do not simply merge and allow Git to auto-deploy before approval. Stage the website with v2 off first; opt in through a separate production-scoped setting change only after the gates below. Never point the public QA gateway at production.

## Migrations — package inventory, not an apply list

| Repository migration | Effect and dependency |
| --- | --- |
| 20261215031407_favorite_personal_rating.sql | Nullable 1–5 star field and constraint; preserve NULL for legacy rows. |
| 20261215085302_voyage_connector_v1.sql | Private schema, connector/projection roles, v1 metadata/audit/limits and scoped projections; requires rating column and existing cloud tables/RLS. |
| 20261217121900_voyage_favorites_v2.sql | Private v2 keys, previews, events and role-scoped favorites functions; requires v1 and baseline collection ownership policies. QA records it as 20261217124647 (MCP timestamp); reconcile by migration body and schema, not version numbers alone. The JS JSONB fix requires no SQL. |

Do not query the production DB in this task. All three unchanged migration files run in filename order on a disposable baseline in the tests. Later, after approval, inventory the production migration ledger and RLS, compare definitions/hashes, verify prerequisites and select only verified pending migrations for the approved scope. V1 creates shared roles and schema required by v2 even when the Production v1 endpoint is off. Provision the dedicated runtime login separately from migration SQL, with membership in voyage_connector only; never grant bypass RLS or use the service role. Do not run an unreviewed bulk push or history repair. If releasing only the website/rating with connector disabled, review applying the rating migration alone; hold connector-role migrations until needed and approved.

## Backup and rollback

Follow [Supabase backups](https://supabase.com/docs/guides/platform/backups) and [CLI backup/restore](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore). Before approved changes record the current production deployment/alias and an approved timestamped database restore point; confirm the plan actually provides restore/PITR, or prepare encrypted schema/data/custom-role dumps. Separately preserve private Storage objects (database backups include metadata, not file contents). Use approved encrypted storage and access controls; no dumps or credentials in Git/Notion. Test recovery in a disposable environment, including cloud auth/profile access, role/password reprovisioning, RLS, ratings, uploads and links. Record acceptable RPO/RTO and cutoff; currently unknown/not rehearsed.

If rollout fails, disable new connector entrypoints and return the app alias to the saved known-good deployment. Prefer leaving compatible additive schema in place (preserves ratings and completed writes); investigate or use an approved forward fix. For a necessary data restore, stop writes, preserve the post-failure state and assess data created after the restore point, then get specific approval before restoring. Never drop rating data or roll back production in this task.

## Environment, security and formal-site QA

- QA only: verify VERCEL_ENV/VERCEL_URL/VERCEL_PROJECT_ID, CONNECTOR_VERCEL_PROJECT_ID, CONNECTOR_PROJECT_REF, CONNECTOR_DB_URL, CONNECTOR_PEPPER, CONNECTOR_PUBLISHABLE_KEY and deployment-scoped CONNECTOR_V2_QA. Verify project/ref match and TLS certificate validation, no QA fallback, no service-role/cron variables in the connector QA build, pins/OIDC only to protected QA. Never copy QA secrets or print values. Gateway has no DB credentials and allowlists v2 paths/methods; approval and key management stay on the protected app.
- Production build requires VERCEL_ENV=production, the Vercel system project ID and VERCEL_PROJECT_PRODUCTION_URL=travel-journal-v3.vercel.app. For an approved v2 activation only, set CONNECTOR_V2_PRODUCTION=enabled, CONNECTOR_PROD_PROJECT_ID (must match the system project ID), CONNECTOR_PROD_ORIGIN=https://travel-journal-v3.vercel.app, CONNECTOR_PROD_PROJECT_REF (must be the existing live ref), CONNECTOR_PROD_DB_URL (TLS-verified dedicated transaction pool login containing the same ref), CONNECTOR_PROD_PEPPER (independent random secret, never reuse QA), CONNECTOR_PROD_PUBLISHABLE_KEY (same production project; not a service/secret key). No legacy QA connector settings in Production, no production connector settings in Preview. Activation failure stops the build when opted in. Preserve the existing website public config, Auth callback URLs, account recovery/cron config and private Storage. Production environment values were not read here.
- Permissions: retain no-bypass RLS for connector/projection roles, owner/collection checks, deny direct anon/authenticated access to private routines/tables, separate scoped 24-hour keys, HTTPS/no-store, no tokens or payloads in logs, human approval, stale-version/idempotency checks, immediate revoke. Retention: migration 20261218090000 adds `voyage_private.v2_maintain` (security invoker, batched, records every run in `v2_maintenance`) and a daily Vercel Cron `/api/v2/maintenance` (04:41 UTC) authenticated by the existing `CRON_SECRET`. Production writes fail closed with 503 RETENTION_UNVERIFIED unless a complete run exists within 48 h; reads continue. QA keeps opportunistic pruning (Vercel Cron runs only on Production). Every response carries `X-Request-Id`, and every v2 audit row stores the same `request_id`. QA fixed-window limit is 10 writes/key/minute; shared gateway egress may also share a QA IP bucket.
- Pre-cutover: exact production candidate SHA, branch/diff review, clean reproducible website and connector artifacts as applicable; confirm QA negative evidence, same-origin auth, security and backup restore rehearsal. If public production writes are in scope, complete release-specific gates first. No release approval inferred from BB's QA success.
- After separately approved cutover: confirm intended Production project/domain/deployed SHA; smoke landing and assets/cache update, sign-in/out, existing trips and sync, ratings including old NULL/clearing, mobile layout/keyboard, read-only share and private media, expenses/tickets, and connector disabled unless explicitly enabled. Use isolated staging for destructive or volume tests. In production use only approved disposable account/content if a write smoke is authorized. Roll back on failed core flows or environment/permission drift. iOS actual device, remote negative cases and ratings via BB remain separately tracked.

## Production v2 activation runbook (prepared, NOT executed — requires explicit owner approval)

Order: ① QA migration + BB retest → ② owner approval → ③ production migration → ④ runtime login → ⑤ env → ⑥ deploy → ⑦ first maintenance run → ⑧ BB production smoke. Stop at any failure.

1. **Migration 20261218090000_voyage_v2_retention.sql.** Additive: one nullable column, one index, one private table, one invoker function. Apply to QA first, then (after approval) to production with the ledger entry. Code that writes `request_id` must not be enabled before this migration (v2 is disabled in production, so the website is unaffected).
2. **Dedicated runtime login** (run by the owner in the SQL editor; the password is generated locally and never stored in Git, Notion or chat):
   ```sql
   create role voyage_runtime login noinherit nobypassrls nocreatedb nocreaterole password '<generated>';
   grant voyage_connector to voyage_runtime;              -- PG16+: with inherit false, set true
   alter role voyage_runtime set statement_timeout = '5s';
   ```
   Verify: `select rolbypassrls, rolinherit, rolcreaterole, rolcreatedb from pg_roles where rolname='voyage_runtime'` → all false; `voyage_runtime` is a member of `voyage_connector` only; it owns no objects; `set role voyage_connector; select * from public.favorite_items` returns only RLS-visible rows (none without a JWT subject).
3. **Production environment (Production scope only, never Preview):** `CONNECTOR_V2_PRODUCTION=enabled`, `CONNECTOR_PROD_PROJECT_ID` (= system project ID), `CONNECTOR_PROD_ORIGIN=https://travel-journal-v3.vercel.app`, `CONNECTOR_PROD_PROJECT_REF` (live ref), `CONNECTOR_PROD_DB_URL` (transaction pooler, `voyage_runtime.<ref>`, port 6543, `/postgres`, URL-encoded password), `CONNECTOR_PROD_PEPPER` (new `openssl rand -base64 48`, never the QA value), `CONNECTOR_PROD_PUBLISHABLE_KEY`. Confirm the existing `CRON_SECRET` is ≥ 32 characters (otherwise maintenance stays 401 and writes stay blocked). No `CONNECTOR_*` QA variables in Production.
4. **Deploy and first maintenance.** Deploy the approved SHA. In Vercel → Cron Jobs trigger `/api/v2/maintenance` once; expect 200 `{complete:true}`. Management (website) now shows `retention.fresh=true`; before that, connector writes return 503 RETENTION_UNVERIFIED by design.
5. **Smoke (BB, approved disposable collection only):** read → preview → website approval → commit → idempotent replay → readback; negative 403/404/409/429/401 as in the QA table. Record request IDs, not keys.

**Cost:** no new paid service. Vercel Cron (2 jobs, daily) is within the current plan; Supabase usage is a few bounded deletes per day. **Rollback:** remove `CONNECTOR_V2_PRODUCTION` and redeploy (all v2 routes return 503), revoke keys in the website, optionally `alter role voyage_runtime nologin`. Keep the additive schema; no data restore needed.
