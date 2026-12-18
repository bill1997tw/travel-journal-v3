-- Regression for 20261218130000_add_member_grants.sql (QA alignment with production).
-- Runs as one DO block so every synthetic row is rolled back: it always ends by
-- raising either 'ADD MEMBER GRANTS PASS: ...' or 'ADD MEMBER GRANTS FAIL: ...'.
do $t$
declare
  o uuid := '00000000-0000-4000-8000-0000000000a3';
  f uuid := '00000000-0000-4000-8000-0000000000b3';
  fn text := 'public.add_trip_member_by_email(uuid,text,public.trip_role)';
  tid uuid; r text := ''; bad text := '';
begin
  if has_function_privilege('anon', fn, 'EXECUTE') then bad := bad || ' anon_can_execute'; end if;
  if not has_function_privilege('authenticated', fn, 'EXECUTE') then bad := bad || ' authenticated_lost_execute'; end if;

  insert into auth.users (id, email, raw_user_meta_data, aud, role) values
    (o, 'grant-owner@example.test', '{}', 'authenticated', 'authenticated'),
    (f, 'grant-friend@example.test', '{}', 'authenticated', 'authenticated');
  perform set_config('request.jwt.claim.sub', o::text, true),
          set_config('request.jwt.claims', json_build_object('sub', o, 'role', 'authenticated')::text, true);
  set local role authenticated;
  tid := (public.create_trip('grant check', null, null, null, 'TWD')).id;
  perform public.add_trip_member_by_email(tid, 'grant-friend@example.test', 'editor');
  r := r || 'owner_add=ok';
  begin
    perform public.add_trip_member_by_email(tid, 'grant-owner@example.test', 'viewer');
    bad := bad || ' self_demote_allowed';
  exception when others then r := r || ' self_demote=' || sqlerrm; end;
  reset role;

  perform set_config('request.jwt.claim.sub', '', true), set_config('request.jwt.claims', '{"role":"anon"}', true);
  set local role anon;
  begin
    perform public.add_trip_member_by_email(tid, 'grant-friend@example.test', 'viewer');
    bad := bad || ' anon_call_succeeded';
  exception
    when insufficient_privilege then r := r || ' anon=' || sqlstate || ':' || sqlerrm;
    when others then r := r || ' anon_rejected_inside=' || sqlerrm;
  end;
  reset role;
  if r not like '%anon=42501:permission denied%' then bad := bad || ' anon_not_blocked_by_grant'; end if;

  if bad <> '' then raise exception 'ADD MEMBER GRANTS FAIL:% | %', bad, r; end if;
  raise exception 'ADD MEMBER GRANTS PASS: % (rolled back)', r;
end $t$;
