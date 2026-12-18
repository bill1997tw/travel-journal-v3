-- Phase 2 production prerequisites: request correlation and scheduled retention.
-- Additive only. QA/isolated first; production requires separate owner approval.
begin;
alter table voyage_private.v2_events add column request_id uuid;
create index v2_events_request on voyage_private.v2_events(request_id) where request_id is not null;

create table voyage_private.v2_maintenance (
  id uuid primary key default gen_random_uuid(),
  request_id uuid,
  ran_at timestamptz not null default now(),
  events_deleted integer not null,
  previews_deleted integer not null,
  previews_scrubbed integer not null,
  complete boolean not null
);
create index v2_maintenance_date on voyage_private.v2_maintenance(ran_at);
revoke all on voyage_private.v2_maintenance from public,anon,authenticated;
grant select,insert,delete on voyage_private.v2_maintenance to voyage_connector;

-- Security invoker: runs with the caller's (voyage_connector) existing grants only.
create function voyage_private.v2_maintain(req uuid, batch integer default 500, rounds integer default 20)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  events integer := 0; removed integer := 0; scrubbed integer := 0;
  n1 integer; n2 integer; n3 integer; i integer := 0; finished boolean := false;
begin
  if batch is null or rounds is null or batch not between 1 and 1000 or rounds not between 1 and 100 then
    raise exception using errcode = '22023';
  end if;
  loop
    i := i + 1;
    delete from voyage_private.v2_events where id in
      (select id from voyage_private.v2_events where at < now() - interval '30 days' order by at limit batch);
    get diagnostics n1 = row_count;
    delete from voyage_private.v2_previews where id in
      (select id from voyage_private.v2_previews where expires_at < now() - interval '24 hours' limit batch);
    get diagnostics n2 = row_count;
    update voyage_private.v2_previews set payload = '{}' where id in
      (select id from voyage_private.v2_previews where expires_at < now() and payload <> '{}' limit batch);
    get diagnostics n3 = row_count;
    events := events + n1; removed := removed + n2; scrubbed := scrubbed + n3;
    if n1 < batch and n2 < batch and n3 < batch then finished := true; end if;
    exit when finished or i >= rounds;
  end loop;
  delete from voyage_private.v2_maintenance where ran_at < now() - interval '90 days';
  insert into voyage_private.v2_maintenance(request_id,events_deleted,previews_deleted,previews_scrubbed,complete)
    values (req, events, removed, scrubbed, finished);
  return jsonb_build_object('complete',finished,'eventsDeleted',events,'previewsDeleted',removed,'previewsScrubbed',scrubbed);
end $$;
revoke all on function voyage_private.v2_maintain(uuid,integer,integer) from public,anon,authenticated;
grant execute on function voyage_private.v2_maintain(uuid,integer,integer) to voyage_connector;
commit;
