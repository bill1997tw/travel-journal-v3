-- REVIEW ONLY. Apply after the rating column, to a clean isolated database first.
-- Provision the runtime login separately; neither role has a password here.
begin;
create role voyage_connector nologin noinherit nobypassrls;
create role voyage_projection nologin inherit nobypassrls;
grant authenticated to voyage_projection;
grant voyage_projection to current_user;
create schema voyage_private;
revoke all on schema voyage_private from public, anon, authenticated;
grant usage on schema voyage_private to voyage_connector, voyage_projection;
create table voyage_private.keys (
  id uuid primary key, account uuid not null references public.profiles(user_id) on delete cascade,
  label text not null check (length(label) between 1 and 60),
  digest text not null check (length(digest)=64),
  scopes text[] not null check (cardinality(scopes)>0 and scopes <@ array['trips:read','favorites:read']),
  trips uuid[] not null check (cardinality(trips) <= 100),
  created_at timestamptz not null default now(), expires_at timestamptz not null,
  last_used timestamptz, revoked_at timestamptz,
  check (expires_at > created_at and expires_at <= created_at + interval '90 days')
);
create index keys_account_date on voyage_private.keys(account, created_at desc);
create table voyage_private.events (
  request_id uuid primary key, at timestamptz not null default now(),
  account uuid references public.profiles(user_id) on delete cascade,
  key_id uuid, operation text not null, target uuid, status int not null
);
create index events_account_date on voyage_private.events(account, at desc);
create index events_date on voyage_private.events(at);
create table voyage_private.windows (
  bucket text primary key, minute bigint not null, hits int not null
);
revoke all on all tables in schema voyage_private from public, anon, authenticated;
grant select,insert on voyage_private.keys, voyage_private.events to voyage_connector;
grant update(last_used,revoked_at) on voyage_private.keys to voyage_connector;
grant select,insert,update on voyage_private.windows to voyage_connector;

-- The login cannot SET ROLE authenticated. Only these fixed SELECTs run
-- with authenticated RLS; auth.uid() is transaction-local, never an HTTP parameter.
grant create on schema voyage_private to voyage_projection;
create function voyage_private.active() returns boolean
language sql stable security definer set search_path = '' set row_security = on as $$
  select exists(select 1 from public.profiles where user_id=auth.uid() and retired_at is null)
$$;
create function voyage_private.list_trips(ids uuid[], after_id uuid, n int)
returns table(id uuid,title text,destination text,start_date text,end_date text,base_currency text,role text)
language sql stable security definer set search_path = '' set row_security = on as $$
  select t.id,t.title,t.destination,t.start_date::text,t.end_date::text,t.base_currency,m.role::text
  from public.trips t join public.trip_members m on m.trip_id=t.id and m.user_id=auth.uid()
  where t.archived_at is null and (ids is null or t.id=any(ids))
    and (after_id is null or t.id>after_id) and voyage_private.active()
  order by t.id limit least(n,101)
$$;
create function voyage_private.details(tid uuid, section text) returns jsonb
language sql stable security definer set search_path = '' set row_security = on as $$
  with doc as (
    select case when jsonb_typeof(d.state->'trip')='object' then d.state->'trip' else d.state end as trip
    from public.trip_documents d join voyage_private.list_trips(array[tid],null,1) t on t.id=d.trip_id
  )
  select case section
    when 'companions' then (select jsonb_agg(left(v#>>'{}',100) order by i)
      from jsonb_array_elements(case when jsonb_typeof(trip->'members')='array'
        then trip->'members' else '[]'::jsonb end) with ordinality as people(v,i)
      where jsonb_typeof(v)='string')
    when 'days' then (select jsonb_agg(jsonb_build_object(
      'day',case when day->>'dayNum' ~ '^[1-9][0-9]{0,5}$' then (day->>'dayNum')::int else i end,
      'theme',left(day->>'theme',160),
      'items', coalesce((select jsonb_agg(jsonb_build_object(
        'time',left(item->>'time',24), 'title',left(item->>'title',200),
        'type',left(item->>'type',50),'address',left(item->>'address',300)
      ) order by j) from jsonb_array_elements(case when jsonb_typeof(day->'items')='array'
        then day->'items' else '[]'::jsonb end) with ordinality as items(item,j)), '[]'::jsonb)
    ) order by i) from jsonb_array_elements(case when jsonb_typeof(trip#>'{itinerary,days}')='array'
      then trip#>'{itinerary,days}' else '[]'::jsonb end) with ordinality as days(day,i))
  end from doc
$$;
create function voyage_private.favorites(after_id uuid,n int)
returns table(id uuid,title text,kind text,location text,tags text[],personal_rating smallint)
language sql stable security definer set search_path = '' set row_security = on as $$
  select f.id,f.title,f.kind,f.location,f.tags,f.personal_rating from public.favorite_items f
  where f.user_id=auth.uid() and (after_id is null or f.id>after_id) and voyage_private.active()
  order by f.id limit least(n,101)
$$;
alter function voyage_private.active() owner to voyage_projection;
alter function voyage_private.list_trips(uuid[],uuid,int) owner to voyage_projection;
alter function voyage_private.details(uuid,text) owner to voyage_projection;
alter function voyage_private.favorites(uuid,int) owner to voyage_projection;
revoke create on schema voyage_private from voyage_projection;
revoke all on all functions in schema voyage_private from public, anon, authenticated;
grant execute on all functions in schema voyage_private to voyage_connector;
revoke voyage_projection from current_user;
commit;
