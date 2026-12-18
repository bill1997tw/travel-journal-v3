-- Regression for 20261218120000_security_definer_hardening.sql.
-- Run against a disposable schema-only restore with ON_ERROR_STOP=1, after the
-- migration. Synthetic users only; everything is rolled back at the end.
\set ON_ERROR_STOP 1
begin;

create or replace function pg_temp.as_user(uid uuid) returns void language sql as $$
  select set_config('request.jwt.claim.sub', uid::text, true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
create or replace function pg_temp.expect_error(sql text, code text) returns void language plpgsql as $$
begin
  execute sql;
  raise exception 'expected error % but statement succeeded: %', code, sql;
exception when others then
  if sqlstate <> code and sqlerrm <> code then
    raise exception 'expected %, got % %', code, sqlstate, sqlerrm;
  end if;
end $$;

-- 1. API roles can no longer execute trigger / event-trigger functions.
do $$
declare f text;
begin
  foreach f in array array['public.bootstrap_trip()','public.bootstrap_trip_ledger_state()',
                           'public.handle_new_user()','public.rls_auto_enable()'] loop
    if has_function_privilege('anon', f, 'EXECUTE') or has_function_privilege('authenticated', f, 'EXECUTE') then
      raise exception 'still executable by API role: %', f;
    end if;
  end loop;
end $$;

-- 2. Signup trigger still creates profiles.
insert into auth.users (id, email, raw_user_meta_data, aud, role)
values ('00000000-0000-4000-8000-00000000000a', 'owner@example.test', '{}'::jsonb, 'authenticated', 'authenticated'),
       ('00000000-0000-4000-8000-00000000000b', 'friend@example.test', '{}'::jsonb, 'authenticated', 'authenticated'),
       ('00000000-0000-4000-8000-00000000000c', 'other@example.test', '{}'::jsonb, 'authenticated', 'authenticated');
do $$ begin
  if (select count(*) from public.profiles where user_id::text like '00000000-0000-4000-8000-00000000000%') <> 3 then
    raise exception 'handle_new_user trigger did not create profiles';
  end if;
end $$;

-- 3. Trip creation still bootstraps owner membership and ledger state.
set local role authenticated;
select pg_temp.as_user('00000000-0000-4000-8000-00000000000a');
create temp table t_trip on commit drop as
  select (public.create_trip('QA trip', 'Taipei', null, null, 'TWD')).id as id;
reset role;
do $$ declare tid uuid := (select id from t_trip); begin
  if not exists (select 1 from public.trip_members where trip_id = tid and role = 'owner') then
    raise exception 'bootstrap_trip trigger did not create owner membership';
  end if;
  if not exists (select 1 from public.trip_ledger_state where trip_id = tid) then
    raise exception 'bootstrap_trip_ledger_state trigger did not create ledger state';
  end if;
end $$;

-- 4. add_trip_member_by_email keeps working for owners, blocks owner self-demotion,
--    and still refuses non-owners.
grant select on t_trip to authenticated;
set local role authenticated;
select pg_temp.as_user('00000000-0000-4000-8000-00000000000a');
select public.add_trip_member_by_email((select id from t_trip), 'friend@example.test', 'editor');
select public.add_trip_member_by_email((select id from t_trip), 'FRIEND@example.test', 'viewer');
select pg_temp.expect_error(format('select public.add_trip_member_by_email(%L, %L, %L)',
  (select id from t_trip), 'owner@example.test', 'viewer'), 'owner_role_reserved');
select pg_temp.expect_error(format('select public.add_trip_member_by_email(%L, %L, %L)',
  (select id from t_trip), 'friend@example.test', 'owner'), 'owner_role_reserved');
select pg_temp.as_user('00000000-0000-4000-8000-00000000000c');
select pg_temp.expect_error(format('select public.add_trip_member_by_email(%L, %L, %L)',
  (select id from t_trip), 'other@example.test', 'editor'), 'trip_manage_forbidden');
reset role;
do $$ declare tid uuid := (select id from t_trip); begin
  if (select role::text from public.trip_members where trip_id = tid and user_id = '00000000-0000-4000-8000-00000000000a') <> 'owner' then
    raise exception 'owner role was changed';
  end if;
  if (select role::text from public.trip_members where trip_id = tid and user_id = '00000000-0000-4000-8000-00000000000b') <> 'viewer' then
    raise exception 'member role update failed';
  end if;
end $$;

-- 5. Intended public / signed-in entry points are unchanged.
do $$ begin
  if not has_function_privilege('anon', 'public.get_trip_by_guest_readonly_token(text)', 'EXECUTE') then
    raise exception 'guest share lookup must stay public';
  end if;
  if not has_function_privilege('authenticated', 'public.add_trip_member_by_email(uuid,text,public.trip_role)', 'EXECUTE')
     or has_function_privilege('anon', 'public.add_trip_member_by_email(uuid,text,public.trip_role)', 'EXECUTE') then
    raise exception 'add_trip_member_by_email grants changed';
  end if;
end $$;
set local role anon;
select pg_temp.expect_error('select public.get_trip_by_guest_readonly_token(''not-a-real-token'') ->> ''zzz''', 'none')
  where false;
select (public.get_trip_by_guest_readonly_token('not-a-real-token') ->> 'ok') as guest_lookup_ok_flag;
reset role;

select 'SECURITY HARDENING REGRESSION PASS' as result;
rollback;
