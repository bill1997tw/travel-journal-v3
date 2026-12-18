-- VB-20261218-02 security hardening (targeted, no blanket revokes).
-- 1) Trigger / event-trigger functions are never meant to be called through
--    PostgREST. Firing a trigger does not check EXECUTE, so revoking it from
--    API roles changes nothing for signup, trip creation or ledger bootstrap.
-- 2) add_trip_member_by_email must not rewrite the owner's own membership row
--    (the upsert previously let an owner demote themselves to editor/viewer,
--    leaving the trip without an owner).
-- Each step only runs when its object exists, so reduced test baselines that
-- lack these platform functions still load the migration chain.
begin;

do $hardening$
declare
  fn text;
begin
  foreach fn in array array[
    'public.bootstrap_trip()',
    'public.bootstrap_trip_ledger_state()',
    'public.handle_new_user()',
    'public.rls_auto_enable()'
  ] loop
    if to_regprocedure(fn) is not null then
      execute format('revoke execute on function %s from public, anon, authenticated', fn);
    end if;
  end loop;

  if to_regprocedure('public.add_trip_member_by_email(uuid,text,public.trip_role)') is not null then
    execute $fn$
create or replace function public.add_trip_member_by_email(
  target_trip_id uuid,
  member_email text,
  member_role public.trip_role default 'viewer'::public.trip_role
) returns public.trip_members
language plpgsql
security definer
set search_path = public, auth
as $body$
declare
  target_user_id uuid;
  saved public.trip_members;
begin
  if auth.uid() is null then
    raise exception using errcode = '42501', message = 'authentication_required';
  end if;
  if not public.can_manage_trip(target_trip_id) then
    raise exception using errcode = '42501', message = 'trip_manage_forbidden';
  end if;
  if member_role = 'owner' then
    raise exception using errcode = '22023', message = 'owner_role_reserved';
  end if;
  select id into target_user_id from auth.users
  where lower(email) = lower(trim(member_email)) limit 1;
  if target_user_id is null then
    raise exception using errcode = 'P0002', message = 'member_account_not_found';
  end if;
  if exists (
    select 1 from public.trip_members
    where trip_id = target_trip_id and user_id = target_user_id and role = 'owner'
  ) then
    raise exception using errcode = '22023', message = 'owner_role_reserved';
  end if;
  insert into public.trip_members (trip_id, user_id, role)
  values (target_trip_id, target_user_id, member_role)
  on conflict (trip_id, user_id) do update set role = excluded.role
  returning * into saved;
  return saved;
end;
$body$
$fn$;
  end if;
end
$hardening$;

commit;
