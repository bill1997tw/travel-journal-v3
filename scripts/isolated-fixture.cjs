const {PGlite}=require("@electric-sql/pglite");
const fs=require("node:fs");
const path=require("node:path");
const {randomBytes}=require("node:crypto");
const {createHandler}=require("../connector/handler");
const [a,b,trip,extra,other,fav]=Array.from({length:6},(_,i)=>"00000000-0000-4000-8000-00000000000"+(i+1));
const collectionA="00000000-0000-4000-8000-000000000007";
const collectionB="00000000-0000-4000-8000-000000000008";
const origin="https://voyage.example";
async function fixture({v2Enabled=false,parameterEncoder=(_sql,params)=>params,handlerOptions={}}={}) {
  const db=new PGlite();
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    grant usage on schema auth to authenticated;
    create table profiles(user_id uuid primary key, retired_at timestamptz);
    create table trips(id uuid primary key,title text,destination text,start_date date,end_date date,
      base_currency text default 'TWD',archived_at timestamptz);
    create table trip_members(trip_id uuid,user_id uuid,role text,unique (trip_id,user_id));
    create table trip_documents(trip_id uuid,state jsonb,schema_version int not null default 1,
      revision bigint not null default 0,updated_by uuid);
    create table trip_change_log(trip_id uuid,actor_id uuid,revision bigint,action text);
    -- Mirrors travel-bill-platform 202607230004 (revision-checked website save).
    create function can_edit_trip(tid uuid) returns boolean language sql stable security definer set search_path=public as
      $$ select exists(select 1 from trip_members where trip_id=tid and user_id=auth.uid() and role in ('owner','editor')) $$;
    create function save_trip_document(target_trip_id uuid,expected_revision bigint,next_schema_version int,
      next_state jsonb,change_action text default 'update') returns trip_documents
    language plpgsql security definer set search_path=public as $$
    declare saved trip_documents;
    begin
      if auth.uid() is null then raise exception using errcode='42501',message='authentication_required'; end if;
      if not can_edit_trip(target_trip_id) then raise exception using errcode='42501',message='trip_edit_forbidden'; end if;
      if next_state is null or jsonb_typeof(next_state)<>'object' then raise exception using errcode='22023'; end if;
      update trip_documents set state=next_state,schema_version=next_schema_version,revision=revision+1,updated_by=auth.uid()
        where trip_id=target_trip_id and revision=expected_revision returning * into saved;
      if saved.trip_id is null then
        if not exists(select 1 from trip_documents where trip_id=target_trip_id) then
          raise exception using errcode='P0002',message='trip_document_not_found'; end if;
        raise exception using errcode='P0001',message='trip_revision_conflict';
      end if;
      insert into trip_change_log values(target_trip_id,auth.uid(),saved.revision,change_action);
      return saved;
    end $$;
    revoke all on function save_trip_document(uuid,bigint,int,jsonb,text) from public;
    grant execute on function save_trip_document(uuid,bigint,int,jsonb,text) to authenticated;
    create table favorite_collections(id uuid primary key,user_id uuid,unique(id,user_id));
    create table favorite_items(id uuid primary key,user_id uuid,title text check(length(title)<=120),kind text default 'place',
      location text default '', tags text[] default '{}', notes text,source_url text default '',updated_at timestamptz default now(),
      collection_id uuid,foreign key(collection_id,user_id) references favorite_collections(id,user_id));
    grant select on all tables in schema public to authenticated;
    alter table profiles enable row level security;
    alter table trip_members enable row level security;
    alter table trips enable row level security;
    alter table trip_documents enable row level security;
    alter table favorite_items enable row level security;
    alter table favorite_collections enable row level security;
    create policy collections_mine on favorite_collections for select to authenticated using(user_id=auth.uid());
    create policy write_own on favorite_items for insert to authenticated with check(user_id=auth.uid());
    create policy edit_own on favorite_items for update to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
    create policy self on profiles for select to authenticated using(user_id=auth.uid());
    create policy members on trip_members for select to authenticated using(user_id=auth.uid());
    create policy mine on trips for select to authenticated using
      (exists(select 1 from trip_members where trip_id=id and user_id=auth.uid()));
    create policy doc on trip_documents for select to authenticated using
      (exists(select 1 from trips where id=trip_id));
    create policy private on favorite_items for select to authenticated using(user_id=auth.uid());
    insert into profiles values ('${a}',null),('${b}',null);
    insert into trips(id,title) values ('${trip}','Muse 釜山'),('${extra}','未授權'),('${other}','B 私人');
    insert into trip_members values ('${trip}','${a}','viewer'),('${extra}','${a}','owner'),('${other}','${b}','owner');
    insert into trip_documents values ('${trip}','{"trip":{"members":["小熊","小鹿"],"repayInfo":"SECRET",
      "tickets":[{"url":"SECRET"}],"itinerary":{"days":[{"theme":"海岸","items":[
        {"time":"10:00","title":"海雲臺","type":"place","address":"釜山","content":"SECRET"}]}]}}}');
    insert into favorite_items(id,user_id,title,notes) values
      ('${fav}','${a}','甜點','SECRET'), ('${b}','${b}','B 私人','SECRET'), ('${trip}','${a}','舊收藏','');
    insert into favorite_collections values ('${collectionA}','${a}'),('${collectionB}','${b}');
    update favorite_items set collection_id=case when user_id='${a}' then '${collectionA}'::uuid else '${collectionB}'::uuid end;
  `);
  const dir=path.resolve(__dirname,"../supabase/migrations");
  for(const file of fs.readdirSync(dir).filter(f=>f.endsWith(".sql")).sort()){
    await db.exec(fs.readFileSync(path.join(dir,file),"utf8"));
  }
  const transaction=fn=>db.transaction(async tx=>{
    await tx.exec("set local role voyage_connector");
    return fn(async (query,params=[])=>(await tx.query(query,parameterEncoder(query,params))).rows);
  });
  const handle=createHandler({origin,transaction,v2Enabled,pepper:randomBytes(32).toString("hex"),
    verify:async token=>({"Bearer A":a,"Bearer B":b})[token],...handlerOptions});
  async function request(route,token,body,options={}) {
    const headers={origin,"x-forwarded-proto":"https","content-type":"application/json"};
    if(token) headers[token.startsWith("Bearer ")?"authorization":"x-api-key"]=token;
    const result={headers:{},setHeader(k,v){this.headers[k]=v},end(v){this.body=JSON.parse(v)}};
    await handle({method:body?"POST":"GET",url:"/api/v1/"+route,body,headers,...options},result);
    return result;
  }
  return {db,request,transaction};
}
module.exports={fixture,a,b,trip,extra,other,fav,collectionA,collectionB};
