-- Phase 2 QA review only. Do not apply to production.
begin;
create table voyage_private.v2_keys (
  id uuid primary key, account uuid not null references public.profiles(user_id) on delete cascade,
  collection uuid not null, digest text not null check (digest ~ '^[0-9a-f]{64}$'), scopes text[] not null,
  created_at timestamptz not null default now(), expires_at timestamptz not null default now()+interval '24 hours',
  revoked_at timestamptz,
  check (cardinality(scopes) between 1 and 3 and scopes <@ array['favorites:read','favorites:write','rating:write']),
  check (expires_at <= created_at+interval '24 hours')
);
create table voyage_private.v2_previews (
  id uuid primary key, key_id uuid not null references voyage_private.v2_keys on delete cascade,
  scope text not null, payload jsonb not null, digest text not null,
  expires_at timestamptz not null default now()+interval '15 minutes',
  approved_at timestamptz, commit_id uuid, result jsonb,
  unique(key_id,commit_id)
);
create table voyage_private.v2_events (
  id uuid primary key default gen_random_uuid(), at timestamptz not null default now(),
  key_id uuid, account uuid, operation text not null, status integer not null
);
create index on voyage_private.v2_events(at);
create index on voyage_private.v2_previews(expires_at);
revoke all on voyage_private.v2_keys,voyage_private.v2_previews,voyage_private.v2_events from public,anon,authenticated;
grant select,insert on voyage_private.v2_keys to voyage_connector;
grant update(revoked_at) on voyage_private.v2_keys to voyage_connector;
grant select,insert,delete on voyage_private.v2_previews to voyage_connector;
grant update(approved_at,commit_id,result,payload) on voyage_private.v2_previews to voyage_connector;
grant select(id,at),insert,delete on voyage_private.v2_events to voyage_connector;
-- The inherited authenticated policies apply to this role; it owns no public table.
grant voyage_projection to current_user;
grant create on schema voyage_private to voyage_projection;
grant select on public.favorite_collections to voyage_projection;
grant insert(id,user_id,collection_id,title,kind,source_url,location,notes) on public.favorite_items to voyage_projection;
grant update(title,kind,source_url,location,notes,personal_rating,updated_at) on public.favorite_items to voyage_projection;

create function voyage_private.v2_collection(cid uuid) returns boolean
language sql stable security definer set search_path='' set row_security=on as $$
  select exists(select 1 from public.favorite_collections where id=cid and user_id=auth.uid())
$$;
create function voyage_private.v2_favorites(cid uuid, after_id uuid, n int, item_id uuid default null)
returns table(id uuid,title text,kind text,source_url text,location text,notes text,personal_rating smallint,version text)
language sql stable security definer set search_path='' set row_security=on as $$
  select f.id,f.title,f.kind,f.source_url,f.location,f.notes,f.personal_rating,md5(to_jsonb(f)::text)
  from public.favorite_items f where f.user_id=auth.uid() and f.collection_id=cid
    and (after_id is null or f.id>after_id) and (item_id is null or f.id=item_id)
  order by f.id limit least(n,101)
$$;
create function voyage_private.v2_duplicates(cid uuid, entries jsonb) returns jsonb
language sql stable security definer set search_path='' set row_security=on as $$
  select coalesce(jsonb_agg(e.ordinality order by e.ordinality),'[]'::jsonb)
  from jsonb_array_elements(entries) with ordinality e where exists (
    select 1 from public.favorite_items f where f.user_id=auth.uid() and f.collection_id=cid
    and (lower(btrim(f.title))=lower(btrim(e.value->>'title')) or
         (nullif(e.value->>'source_url','') is not null and f.source_url=e.value->>'source_url'))
  )
$$;
create function voyage_private.v2_apply(cid uuid, mode text, target uuid, version text, entries jsonb) returns jsonb
language plpgsql security definer set search_path='' set row_security=on as $$
declare updated uuid; e jsonb; ids jsonb := '[]'::jsonb;
begin
  if not voyage_private.v2_collection(cid) then return null; end if;
  if mode='create' then
    if jsonb_typeof(entries)<>'array' or jsonb_array_length(entries) not between 1 and 50 then return null; end if;
    for e in select value from jsonb_array_elements(entries) loop
      insert into public.favorite_items(id,user_id,collection_id,title,kind,source_url,location,notes)
      values(gen_random_uuid(),auth.uid(),cid,e->>'title',coalesce(e->>'kind','place'),
        coalesce(e->>'source_url',''),coalesce(e->>'location',''),coalesce(e->>'notes',''))
      returning id into updated;
      ids:=ids||jsonb_build_array(updated);
    end loop;
  elsif mode in ('edit','rating') then
    if mode='rating' then
      update public.favorite_items f set personal_rating=(entries->>'rating')::smallint,updated_at=clock_timestamp()
      where f.id=target and f.collection_id=cid and f.user_id=auth.uid() and md5(to_jsonb(f)::text)=version returning f.id into updated;
    else
      update public.favorite_items f set title=coalesce(entries->>'title',f.title),kind=coalesce(entries->>'kind',f.kind),
        source_url=coalesce(entries->>'source_url',f.source_url),location=coalesce(entries->>'location',f.location),
        notes=coalesce(entries->>'notes',f.notes),updated_at=clock_timestamp()
      where f.id=target and f.collection_id=cid and f.user_id=auth.uid() and md5(to_jsonb(f)::text)=version returning f.id into updated;
    end if;
    if updated is null then return null; end if;
    ids:=jsonb_build_array(updated);
  else return null;
  end if;
  return jsonb_build_object('ids',ids);
exception when data_exception or integrity_constraint_violation then
  -- Everything inside this function rolls back; the caller still charges the limit and audits.
  return null;
end $$;
alter function voyage_private.v2_collection(uuid) owner to voyage_projection;
alter function voyage_private.v2_favorites(uuid,uuid,int,uuid) owner to voyage_projection;
alter function voyage_private.v2_duplicates(uuid,jsonb) owner to voyage_projection;
alter function voyage_private.v2_apply(uuid,text,uuid,text,jsonb) owner to voyage_projection;
revoke all on function voyage_private.v2_collection(uuid),voyage_private.v2_favorites(uuid,uuid,int,uuid),
  voyage_private.v2_duplicates(uuid,jsonb),voyage_private.v2_apply(uuid,text,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function voyage_private.v2_collection(uuid),voyage_private.v2_favorites(uuid,uuid,int,uuid),
  voyage_private.v2_duplicates(uuid,jsonb),voyage_private.v2_apply(uuid,text,uuid,text,jsonb) to voyage_connector;
revoke create on schema voyage_private from voyage_projection;
revoke voyage_projection from current_user;
commit;
