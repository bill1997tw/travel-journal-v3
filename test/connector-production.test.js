const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const os=require("node:os");
const {build}=require("../scripts/preview.cjs");
const {configuration}=require("../api/connector");
const {createHandler}=require("../connector/handler");
const canonical="travel-journal-v3.vercel.app";
const live="fpwxlljsgltzfoutxtyx";
const base={VERCEL_ENV:"production",VERCEL_PROJECT_ID:"prj_fixture",
  VERCEL_PROJECT_PRODUCTION_URL:canonical};
const enabled={...base,CONNECTOR_V2_PRODUCTION:"enabled",CONNECTOR_PROD_PROJECT_ID:"prj_fixture",
  CONNECTOR_PROD_ORIGIN:"https://"+canonical,CONNECTOR_PROD_PROJECT_REF:live,
  CONNECTOR_PROD_DB_URL:"postgresql://voyage_runtime."+live+":synthetic@aws-0-fixture.pooler.supabase.com:6543/postgres",
  CONNECTOR_PROD_PEPPER:"synthetic-private-server-value-".repeat(2),
  CONNECTOR_PROD_PUBLISHABLE_KEY:"sb_publishable_"+"z".repeat(28)};

test("production ships the existing live shell with the connector disabled by default",async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"voyage-prod-shell-"));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const out=path.join(dir,"dist");
  assert.ok(build(base,out)>20);
  assert.equal(fs.readFileSync(path.join(out,"supabase-config.js"),"utf8"),fs.readFileSync("supabase-config.js","utf8"));
  assert.equal(fs.existsSync(path.join(out,"openapi.json")),false);
  for (const [,file] of fs.readFileSync(path.join(out,"sw.js"),"utf8").matchAll(/"\.\/([^"?]+)(?:\?[^"]+)?"/g))
    assert.ok(fs.existsSync(path.join(out,file)),file);
  const config=await configuration(base);
  assert.equal(config.transaction,undefined);
});

test("a production v2 opt-in uses only matching production configuration and serves no v1 connector",async()=>{
  const config=await configuration(enabled);
  assert.equal(config.origin,"https://"+canonical);
  assert.equal(config.v2Enabled,true);
  assert.equal(typeof config.transaction,"function");
  const handle=createHandler({...config,transaction:()=>assert.fail("spec and rejected requests must not connect")});
  for(const [host,route,status] of [[canonical,"v2",200],["another.vercel.app","v2",404],[canonical,"v1",503]]){
    const result={setHeader(){},end(data){this.body=JSON.parse(data)}};
    await handle({headers:{"x-forwarded-proto":"https",host},url:"/api/"+route+"/openapi.json",method:"GET"},result);
    assert.equal(result.statusCode,status);
  }
});

test("an opted-in production bundle excludes server credentials and rejects bad settings",t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"voyage-prod-selected-"));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const out=path.join(dir,"dist");
  assert.throws(()=>build({...enabled,CONNECTOR_PROD_PEPPER:undefined},out),/Invalid production connector configuration/);
  assert.equal(fs.existsSync(out),false);
  assert.ok(build(enabled,out)>20);
  const files=fs.readdirSync(out,{recursive:true,withFileTypes:true}).filter(entry=>entry.isFile());
  for(const entry of files){
    const bytes=fs.readFileSync(path.join(entry.parentPath,entry.name));
    assert.ok(!bytes.includes(enabled.CONNECTOR_PROD_PEPPER));
    assert.ok(!bytes.includes(enabled.CONNECTOR_PROD_DB_URL));
  }
});

test("v2 does not connect for a mismatched project, QA ref, unknown host, or incomplete production configuration",async()=>{
  for(const override of [
    {VERCEL_ENV:"preview"},{CONNECTOR_PROD_PROJECT_ID:"prj_other"},
    {CONNECTOR_PROD_PROJECT_REF:"agbetfwlvfqrkdkkvyoz"},
    {CONNECTOR_PROD_DB_URL:enabled.CONNECTOR_PROD_DB_URL.replace(live,"agbetfwlvfqrkdkkvyoz")},
    {VERCEL_PROJECT_PRODUCTION_URL:"other.vercel.app"},
    {CONNECTOR_PROD_ORIGIN:"https://other.vercel.app"},
    {CONNECTOR_PROD_PEPPER:undefined},{CONNECTOR_V2_PRODUCTION:"true"},
    {CONNECTOR_V2_QA:"enabled"},{CONNECTOR_DB_URL:"unexpected-preview-input"},
    {CONNECTOR_PROD_PUBLISHABLE_KEY:"sb_secret_not_a_public_key"}
  ]) assert.equal((await configuration({...enabled,...override})).transaction,undefined);
});

test("the production management dialog loads collection controls when the v1 endpoint is disabled",async t=>{
  const {JSDOM}=require("jsdom");
  const dom=new JSDOM('<button class="account-cloud-assistant">API</button>',{runScripts:"outside-only",url:"https://"+canonical});
  t.after(()=>dom.window.close());
  const w=dom.window;
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
  const owner="00000000-0000-4000-8000-000000000001";
  w.getVoyageSupabaseClient=()=>({auth:{
    getSession:async()=>({data:{session:{user:{id:owner},access_token:"synthetic-session"}}}),
    onAuthStateChange:()=>{}
  },from:()=>({select:()=>({eq:()=>({order:async()=>({data:[{id:owner,name:"Synthetic folder"}]})})})})});
  w.fetch=async url=>url==="/api/v1/management"?new Response(null,{status:503}):
    Response.json({keys:[]});
  w.eval(fs.readFileSync("assistant.js","utf8"));
  w.document.querySelector("button").click();
  await new Promise(resolve=>setImmediate(resolve));
  assert.match(w.document.querySelector("dialog").textContent,/建立 24 小時收藏金鑰/);
  assert.doesNotMatch(w.document.querySelector("dialog").textContent,/建立唯讀金鑰|收藏寫入（隔離測試）/);
});

test("the three ordered migrations preserve legacy data and do not grant public or account roles direct connector access",async t=>{
  const {fixture}=require("../scripts/isolated-fixture.cjs");
  const f=await fixture();t.after(()=>f.db.close());
  const {rows:[r]}=await f.db.query(`select
    (select personal_rating is null from public.favorite_items where title='舊收藏') as old_rating_is_null,
    (select bool_and(not rolbypassrls and not rolsuper) from pg_roles where rolname in ('voyage_projection','voyage_connector')) as no_bypass,
    has_function_privilege('voyage_connector','voyage_private.v2_apply(uuid,text,uuid,text,jsonb)','execute') as connector_apply,
    has_function_privilege('authenticated','voyage_private.v2_apply(uuid,text,uuid,text,jsonb)','execute') as account_apply,
    has_table_privilege('anon','voyage_private.v2_keys','select') as anon_keys,
    has_table_privilege('authenticated','voyage_private.v2_keys','select') as account_keys`);
  assert.deepEqual(r,{old_rating_is_null:true,no_bypass:true,connector_apply:true,account_apply:false,anon_keys:false,account_keys:false});
});
