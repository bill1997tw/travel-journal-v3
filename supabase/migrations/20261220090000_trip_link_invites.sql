begin;

create table voyage_private.trip_link_invites (
  token_digest bytea primary key,
  trip_id uuid not null references public.trips(id) on delete cascade,
  issued_by uuid not null,
  invite_role text not null check (invite_role in ('viewer', 'editor')),
  expires_at timestamptz not null default (now() + interval '24 hours'),
  consumed_at timestamptz,
  revoked_at timestamptz
);
create index trip_link_invites_issuer_idx
  on voyage_private.trip_link_invites (trip_id, issued_by)
  where consumed_at is null and revoked_at is null;
alter table voyage_private.trip_link_invites enable row level security;
revoke all on voyage_private.trip_link_invites from public, anon, authenticated, voyage_connector;

create function public.create_trip_link_invite(target_trip_id uuid, requested_role text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  token text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if actor is null or requested_role is null or requested_role not in ('viewer','editor')
    or not exists (select 1 from public.profiles where user_id=actor and retired_at is null) then
    raise exception using errcode = '42501', message = 'invite_forbidden';
  end if;
  perform 1 from public.trips as t
    where t.id = target_trip_id and t.archived_at is null
      and exists (select 1 from public.trip_members as m where m.trip_id = t.id and m.user_id = actor and m.role = 'owner')
    for no key update of t;
  if not found then raise exception using errcode = '42501', message = 'invite_forbidden'; end if;
  update voyage_private.trip_link_invites set revoked_at = now()
    where trip_id = target_trip_id and issued_by = actor and consumed_at is null and revoked_at is null;
  insert into voyage_private.trip_link_invites(token_digest,trip_id,issued_by,invite_role)
    values (sha256(convert_to(token,'UTF8')),target_trip_id,actor,requested_role);
  return token;
end $$;

create function public.preview_trip_link_invite(invite_token text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare result jsonb;
begin
  if auth.uid() is null or invite_token is null or invite_token !~ '^[0-9a-f]{64}$'
    or not exists (select 1 from public.profiles where user_id=auth.uid() and retired_at is null) then
    raise exception using errcode = '42501', message = 'invite_unavailable';
  end if;
  select jsonb_build_object('title',t.title,'role',i.invite_role,'expires_at',i.expires_at)
    into result from voyage_private.trip_link_invites i join public.trips t on t.id = i.trip_id
    where i.token_digest = sha256(convert_to(invite_token,'UTF8')) and i.revoked_at is null
      and i.consumed_at is null and i.expires_at > now() and t.archived_at is null
      and exists (select 1 from public.trip_members m join public.profiles p on p.user_id=m.user_id
        where m.trip_id=t.id and m.user_id=i.issued_by and m.role='owner' and p.retired_at is null);
  if result is null then raise exception using errcode = 'P0002', message = 'invite_unavailable'; end if;
  return result;
end $$;

create function public.accept_trip_link_invite(invite_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  invited voyage_private.trip_link_invites%rowtype;
  effective_role public.trip_members.role%type;
begin
  if actor is null or invite_token is null or invite_token !~ '^[0-9a-f]{64}$'
    or not exists (select 1 from public.profiles where user_id=actor and retired_at is null) then
    raise exception using errcode = '42501', message = 'invite_unavailable';
  end if;
  -- Lock the invitation before checking the issuer and consuming it.
  select i.* into invited from voyage_private.trip_link_invites i
    where i.token_digest = sha256(convert_to(invite_token,'UTF8')) and i.revoked_at is null
      and i.consumed_at is null and i.expires_at > now() for update;
  if not found or not exists (select 1 from public.trips t join public.trip_members m on m.trip_id=t.id
    join public.profiles p on p.user_id=m.user_id
    where t.id=invited.trip_id and t.archived_at is null and m.user_id=invited.issued_by and m.role='owner'
      and p.retired_at is null) then
    raise exception using errcode = 'P0002', message = 'invite_unavailable';
  end if;
  effective_role := invited.invite_role;
  insert into public.trip_members(trip_id,user_id,role) values(invited.trip_id,actor,effective_role)
    on conflict (trip_id,user_id) do nothing;
  if found then
    update voyage_private.trip_link_invites set consumed_at=now() where token_digest=invited.token_digest;
  else
    select m.role into effective_role from public.trip_members m where m.trip_id=invited.trip_id and m.user_id=actor;
  end if;
  return jsonb_build_object('trip_id',invited.trip_id,'role',effective_role);
end $$;

revoke all on function public.create_trip_link_invite(uuid,text), public.preview_trip_link_invite(text),
  public.accept_trip_link_invite(text) from public, anon, authenticated, voyage_connector;
grant execute on function public.create_trip_link_invite(uuid,text), public.preview_trip_link_invite(text),
  public.accept_trip_link_invite(text) to authenticated;

commit;
