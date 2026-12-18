-- VB-20261218-02: align add_trip_member_by_email grants with production.
-- Production grants EXECUTE only to authenticated (and the owner). QA also had
-- anon, which reached the function body before being refused. Signed-in use is
-- unchanged; service_role is left as is. Safe to re-run.
do $grants$
begin
  if to_regprocedure('public.add_trip_member_by_email(uuid,text,public.trip_role)') is not null then
    revoke execute on function public.add_trip_member_by_email(uuid,text,public.trip_role) from public, anon;
    grant execute on function public.add_trip_member_by_email(uuid,text,public.trip_role) to authenticated;
  end if;
end
$grants$;
