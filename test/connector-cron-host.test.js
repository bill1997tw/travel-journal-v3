"use strict";
// Vercel Cron calls the deployment's own *.vercel.app host. Only the secret-checked maintenance route may answer there.
const {test}=require("node:test");
const assert=require("node:assert/strict");
const {createHandler}=require("../connector/handler");
const {production}=require("../connector/environment");
const live="travel-journal-v3.vercel.app";
const cronHost="travel-journal-v3-abc123xyz-bill1997tws-projects.vercel.app";
const secret="synthetic-cron-secret-value-".repeat(2);
const env={VERCEL_ENV:"production",VERCEL_PROJECT_ID:"prj_fixture",VERCEL_PROJECT_PRODUCTION_URL:live,
  CONNECTOR_V2_PRODUCTION:"enabled",CONNECTOR_PROD_PROJECT_ID:"prj_fixture",CONNECTOR_PROD_ORIGIN:"https://"+live,
  CONNECTOR_PROD_PROJECT_REF:"fpwxlljsgltzfoutxtyx",
  CONNECTOR_PROD_DB_URL:"postgresql://voyage_runtime.fpwxlljsgltzfoutxtyx:synthetic@aws-0-fixture.pooler.supabase.com:6543/postgres",
  CONNECTOR_PROD_PEPPER:"synthetic-private-server-value-".repeat(2),
  CONNECTOR_PROD_PUBLISHABLE_KEY:"sb_publishable_"+"z".repeat(28)};

function harness(options={}) {
  const calls=[];
  const handle=createHandler({origin:"https://"+live,pepper:"p".repeat(40),v2Enabled:true,v1Enabled:false,
    requiredHost:live,productionMode:true,maintenanceSecret:secret,cronHost,
    transaction:async fn=>{calls.push("tx");return fn(async()=>[{result:{complete:true}}]);},...options});
  const run=async(host,url,authorization)=>{
    const res={headers:{},statusCode:0,body:"",setHeader(k,v){this.headers[k]=v;},end(b){this.body=b||"";}};
    await handle({url,method:"GET",socket:{},headers:{host,"x-forwarded-proto":"https",...(authorization&&{authorization})}},res);
    return res;
  };
  return {run,calls};
}

test("cron host is derived only from this project's deployment URL and only with a scheduler secret",()=>{
  assert.equal(production({...env,CRON_SECRET:secret,VERCEL_URL:cronHost}).cronHost,cronHost);
  assert.equal(production({...env,VERCEL_URL:cronHost}).cronHost,undefined,"no secret, no cron host");
  for (const other of [live,"evil.vercel.app","voyage-book-muse-x.vercel.app","travel-journal-v3-a-b.vercel.app.evil.com",""])
    assert.equal(production({...env,CRON_SECRET:secret,VERCEL_URL:other}).cronHost,undefined,other);
});

test("the deployment host runs maintenance with the scheduler secret",async()=>{
  const h=harness();
  for (const url of ["/api/v2/maintenance","/api/connector?__route=v2/maintenance"]) {
    const res=await h.run(cronHost,url,"Bearer "+secret);
    assert.equal(res.statusCode,200,url);
    assert.deepEqual(JSON.parse(res.body),{complete:true});
  }
  assert.equal(h.calls.length,2);
});

test("the deployment host refuses a wrong secret and every other route without touching data",async()=>{
  const h=harness();
  assert.equal((await h.run(cronHost,"/api/v2/maintenance","Bearer wrong")).statusCode,401);
  assert.equal((await h.run(cronHost,"/api/v2/maintenance")).statusCode,401);
  for (const url of ["/api/v2/openapi.json","/api/v2/favorites","/api/v2/trips","/api/v1/maintenance","/api/v1/trips"])
    assert.equal((await h.run(cronHost,url,"Bearer "+secret)).statusCode,404,url);
  assert.equal((await h.run("other.vercel.app","/api/v2/maintenance","Bearer "+secret)).statusCode,404);
  assert.equal(h.calls.length,0);
});

test("without a cron host the deployment URL stays closed and the live host is unchanged",async()=>{
  const h=harness({cronHost:undefined});
  assert.equal((await h.run(cronHost,"/api/v2/maintenance","Bearer "+secret)).statusCode,404);
  assert.equal((await h.run(live,"/api/v2/maintenance","Bearer "+secret)).statusCode,200);
  assert.equal((await h.run(live,"/api/v2/openapi.json")).statusCode,200);
});
