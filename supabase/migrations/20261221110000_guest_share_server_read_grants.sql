-- Guest share server reads (api/_guest-share-access.js loadShareContext).
-- Production service_role has no SELECT on public tables, so the token-checked
-- share endpoints (voucher/QR/guide/memory media proxy, guest-share-content and
-- the /s/<token> link preview cover) got 403. Grant read access to exactly the
-- columns that flow selects or filters on. No write privileges, no other tables,
-- nothing removed. Undo: revoke the same column lists. Safe to re-run.
grant select (trip_id, token_hash, include_alternatives, include_checklists, include_budget,
              include_ledger, include_vouchers, include_diary, expires_at, revoked_at)
  on public.trip_guest_shares to service_role;
grant select (id, owner_id, archived_at) on public.trips to service_role;
grant select (trip_id, state, revision) on public.trip_documents to service_role;
