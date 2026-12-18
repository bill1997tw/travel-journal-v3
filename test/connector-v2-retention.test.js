const {test}=require("node:test");
const assert=require("node:assert/strict");
const {randomUUID}=require("node:crypto");
const {fixture,a,collectionA}=require("../scripts/isolated-fixture.cjs");
const {production}=require("../connector/environment");
const secret="synthetic-cron-secret-value-".repeat(2);
const v=(f,path,key,body,method)=>f.request("",key,body,{url:"/api/v2/"+path,...(method&&{method})});
const issue=(f,scopes)=>v(f,"management","Bearer A",{action:"create",collection:collectionA,scopes});
const cron=(f,authorization,method="GET")=>f.request("",null,undefined,
  {url:"/api/v2/maintenance",method,headers:{origin:"https://voyage.example","x-forwarded-proto":"https",
    ...(authorization&&{authorization})}});

test("maintenance is scheduler-only: no secret, a wrong secret or a non-GET is rejected without touching data",async t=>{
  const off=await fixture({v2Enabled:true});t.after(()=>off.db.close());
  assert.equal((await cron(off,"Bearer "+secret)).statusCode,401,"no secret configured means no maintenance access");
  const f=await fixture({v2Enabled:true,handlerOptions:{maintenanceSecret:secret}});t.after(()=>f.db.close());
  assert.equal((await cron(f,"Bearer "+secret.slice(1)+"x")).statusCode,401);
  assert.equal((await cron(f,null)).statusCode,401);
  assert.equal((await cron(f,"Bearer "+secret,"POST")).statusCode,400);
  assert.equal((await f.db.query("select count(*)::int n from voyage_private.v2_maintenance")).rows[0].n,0);
  const ok=await cron(f,"Bearer "+secret);
  assert.equal(ok.statusCode,200);
  assert.equal(ok.body.complete,true);
  const [row]=(await f.db.query("select request_id::text r,complete from voyage_private.v2_maintenance")).rows;
  assert.equal(row.r,ok.headers["X-Request-Id"]);
});

test("idle scheduled cleanup removes 30-day audit rows across batches, scrubs and drops expired previews, keeps fresh data",async t=>{
  const f=await fixture({v2Enabled:true,handlerOptions:{maintenanceSecret:secret}});t.after(()=>f.db.close());
  const {body:{id:keyId}}=await issue(f,["favorites:write"]);
  await f.db.query(`insert into voyage_private.v2_events(at,operation,status)
    select now()-interval '31 days'-g*interval '1 second','read',200 from generate_series(1,1203) g`);
  await f.db.query("insert into voyage_private.v2_events(at,operation,status) values(now()-interval '29 days','read',200)");
  const old=randomUUID(),expired=randomUUID(),fresh=randomUUID();
  await f.db.query(`insert into voyage_private.v2_previews(id,key_id,scope,payload,digest,expires_at) values
    ($1,$4,'favorites:write','{"secret":1}','d',now()-interval '25 hours'),
    ($2,$4,'favorites:write','{"secret":1}','d',now()-interval '1 minute'),
    ($3,$4,'favorites:write','{"secret":1}','d',now()+interval '10 minutes')`,[old,expired,fresh,keyId]);
  // An interrupted run (one tiny batch) records itself as incomplete; the next run finishes the backlog.
  const partial=await f.transaction(q=>q("select voyage_private.v2_maintain($1,1,1) r",[randomUUID()]));
  assert.equal(partial[0].r.complete,false);
  const result=await cron(f,"Bearer "+secret);
  assert.equal(result.statusCode,200);
  assert.equal(result.body.complete,true);
  assert.equal(result.body.eventsDeleted,1202,"3 batches of 500 plus remainder, minus the interrupted run's one row");
  const count=async sql=>(await f.db.query(sql)).rows[0].n;
  assert.equal(await count("select count(*)::int n from voyage_private.v2_events where at<now()-interval '30 days'"),0);
  assert.ok(await count("select count(*)::int n from voyage_private.v2_events where at>now()-interval '30 days'")>=1);
  const previews=(await f.db.query("select id::text,payload from voyage_private.v2_previews order by expires_at")).rows;
  assert.deepEqual(previews.map(p=>p.id),[expired,fresh]);
  assert.deepEqual(previews[0].payload,{},"expired preview content is scrubbed");
  assert.deepEqual(previews[1].payload,{secret:1},"pending preview content is untouched");
  assert.deepEqual((await f.db.query("select complete from voyage_private.v2_maintenance order by ran_at,complete")).rows.map(r=>r.complete).sort(),[false,true]);
});

test("every v2 audit row carries the response's request ID, for successes and denials",async t=>{
  const f=await fixture({v2Enabled:true});t.after(()=>f.db.close());
  const {body:{key}}=await issue(f,["favorites:read"]);
  const responses=[await v(f,"favorites",key),await v(f,"favorites",key,{title:"x"}),await v(f,"favorites","vb2_bad")];
  assert.deepEqual(responses.map(r=>r.statusCode),[200,403,401]);
  const ids=responses.map(r=>r.headers["X-Request-Id"]);
  assert.ok(ids.every(x=>/^[0-9a-f-]{36}$/.test(x)));
  assert.equal(responses[1].body.requestId,ids[1]);
  const logged=(await f.db.query("select request_id::text r,status from voyage_private.v2_events where request_id is not null")).rows;
  for (const [i,status] of [[0,200],[1,403],[2,401]])
    assert.ok(logged.some(row=>row.r===ids[i]&&row.status===status),"audit row for "+status);
});

test("with the retention guard on, writes fail closed until a recent complete cleanup exists; reads continue",async t=>{
  const f=await fixture({v2Enabled:true,handlerOptions:{maintenanceSecret:secret,retentionGuard:true}});t.after(()=>f.db.close());
  const {body:{key}}=await issue(f,["favorites:read","favorites:write"]);
  assert.equal((await v(f,"favorites",key)).statusCode,200);
  const blocked=await v(f,"favorites",key,{title:"guarded"});
  assert.equal(blocked.statusCode,503);
  assert.equal(blocked.body.error,"RETENTION_UNVERIFIED");
  const status=await v(f,"management","Bearer A");
  assert.equal(status.body.retention.fresh,false);
  assert.equal((await cron(f,"Bearer "+secret)).statusCode,200);
  assert.equal((await v(f,"management","Bearer A")).body.retention.fresh,true);
  assert.equal((await v(f,"favorites",key,{title:"guarded"})).statusCode,200);
  await f.db.query("update voyage_private.v2_maintenance set ran_at=now()-interval '3 days'");
  assert.equal((await v(f,"favorites",key,{title:"guarded"})).statusCode,503,"a stalled scheduler blocks writes again");
});

test("the private maintenance table and routine are not reachable by anon/authenticated",async t=>{
  const f=await fixture({v2Enabled:true});t.after(()=>f.db.close());
  for (const role of ["anon","authenticated"]) {
    await assert.rejects(f.db.transaction(async tx=>{await tx.exec("set local role "+role);
      await tx.query("select * from voyage_private.v2_maintenance");}));
    await assert.rejects(f.db.transaction(async tx=>{await tx.exec("set local role "+role);
      await tx.query("select voyage_private.v2_maintain(null)");}));
  }
});

test("production passes the scheduler secret only when it is strong, and always enables the retention guard",()=>{
  const env={VERCEL_ENV:"production",VERCEL_PROJECT_ID:"prj_fixture",VERCEL_PROJECT_PRODUCTION_URL:"travel-journal-v3.vercel.app",
    CONNECTOR_V2_PRODUCTION:"enabled",CONNECTOR_PROD_PROJECT_ID:"prj_fixture",
    CONNECTOR_PROD_ORIGIN:"https://travel-journal-v3.vercel.app",CONNECTOR_PROD_PROJECT_REF:"fpwxlljsgltzfoutxtyx",
    CONNECTOR_PROD_DB_URL:"postgresql://voyage_runtime.fpwxlljsgltzfoutxtyx:synthetic@aws-0-fixture.pooler.supabase.com:6543/postgres",
    CONNECTOR_PROD_PEPPER:"synthetic-private-server-value-".repeat(2),CONNECTOR_PROD_PUBLISHABLE_KEY:"sb_publishable_"+"z".repeat(28)};
  assert.equal(production(env).maintenanceSecret,undefined);
  assert.equal(production(env).retentionGuard,true);
  assert.equal(production({...env,CRON_SECRET:"short"}).maintenanceSecret,undefined);
  assert.equal(production({...env,CRON_SECRET:secret}).maintenanceSecret,secret);
});
