-- Phase 3: trip/itinerary connector (QA first; production requires separate owner approval).
-- Additive: a key is either collection-scoped (Phase 2, unchanged) or trip-scoped (new).
begin;
alter table voyage_private.v2_keys alter column collection drop not null;
alter table voyage_private.v2_keys add column trips uuid[] not null default '{}';
do $$
declare c record;
begin
  -- Replace only the Phase 2 scope check; its generated name may differ between databases.
  for c in select conname from pg_constraint
    where conrelid='voyage_private.v2_keys'::regclass and contype='c'
      and pg_get_constraintdef(oid) like '%favorites:read%'
  loop
    execute format('alter table voyage_private.v2_keys drop constraint %I', c.conname);
  end loop;
end $$;
alter table voyage_private.v2_keys add constraint v2_keys_kind check (
  (collection is not null and cardinality(trips)=0 and cardinality(scopes) between 1 and 3
    and scopes <@ array['favorites:read','favorites:write','rating:write'])
  or
  (collection is null and cardinality(trips) between 1 and 20 and cardinality(scopes) between 1 and 2
    and scopes <@ array['trips:read','itinerary:write'])
);

grant voyage_projection to current_user;
grant create on schema voyage_private to voyage_projection;
-- Role on a trip the current subject may access (RLS-bound); null when none or archived.
create function voyage_private.v2_trip_role(tid uuid) returns text
language sql stable security definer set search_path='' set row_security=on as $$
  select t.role from voyage_private.list_trips(array[tid],null,1) t
$$;
-- Server-side only: the handler projects allowlisted fields and never returns this document.
create function voyage_private.v2_trip_document(tid uuid)
returns table(revision bigint, schema_version integer, state jsonb)
language sql stable security definer set search_path='' set row_security=on as $$
  select d.revision,d.schema_version,d.state from public.trip_documents d
  where d.trip_id=tid and voyage_private.v2_trip_role(tid) is not null
$$;
-- Saves through the website's own revision-checked RPC (edit permission, change log, realtime).
create function voyage_private.v2_trip_save(tid uuid, expected bigint, next_schema integer, next_state jsonb)
returns bigint language plpgsql security definer set search_path='' set row_security=on as $$
declare saved bigint;
begin
  if voyage_private.v2_trip_role(tid) not in ('owner','editor') then return null; end if;
  select (public.save_trip_document(tid,expected,next_schema,next_state,'update')).revision into saved;
  return saved;
exception when raise_exception or no_data_found or insufficient_privilege then
  return null;
end $$;
alter function voyage_private.v2_trip_role(uuid) owner to voyage_projection;
alter function voyage_private.v2_trip_document(uuid) owner to voyage_projection;
alter function voyage_private.v2_trip_save(uuid,bigint,integer,jsonb) owner to voyage_projection;
revoke all on function voyage_private.v2_trip_role(uuid),voyage_private.v2_trip_document(uuid),
  voyage_private.v2_trip_save(uuid,bigint,integer,jsonb) from public,anon,authenticated;
grant execute on function voyage_private.v2_trip_role(uuid),voyage_private.v2_trip_document(uuid),
  voyage_private.v2_trip_save(uuid,bigint,integer,jsonb) to voyage_connector;
revoke create on schema voyage_private from voyage_projection;
revoke voyage_projection from current_user;
commit;
