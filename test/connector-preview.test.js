const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {build}=require("../scripts/preview.cjs");
const {preview,LIVE_REF}=require("../connector/environment");
const {createHandler}=require("../connector/handler");
const {spec}=require("../connector/contract");
test("platform rewrite preserves the versioned public spec path",async()=>{
  const routing=require("../vercel.json").rewrites[0];
  const origin="https://voyage.example";
  const handle=createHandler({origin,transaction:()=>assert.fail(),pepper:"x".repeat(32)});
  const result={setHeader(){},end(data){this.body=JSON.parse(data)}};
  await handle({headers:{"x-forwarded-proto":"https"},url:routing.destination.replace(":path*","openapi.json"),method:"GET"},result);
  assert.equal(result.statusCode,200);
  assert.deepEqual(result.body,spec(origin));
});
const ref="a".repeat(20);
const env={
  VERCEL_ENV:"preview",VERCEL_URL:"voyage-qa.vercel.app",VERCEL_PROJECT_ID:"prj_test",
  CONNECTOR_VERCEL_PROJECT_ID:"prj_test",CONNECTOR_PROJECT_REF:ref,
  CONNECTOR_PUBLISHABLE_KEY:"sb_publishable_"+"z".repeat(28),
  CONNECTOR_PEPPER:"NOT_A_SECRET".repeat(4),
  CONNECTOR_DB_URL:"postgresql://voyage_runtime."+ref+":fixture@aws-0-fixture.pooler.supabase.com:6543/postgres"
};
test("pool uses the official Supabase root; never package it as a private key",()=>{
  const {X509Certificate}=require("node:crypto");
  const ca=new X509Certificate(fs.readFileSync(path.resolve(__dirname,"../connector/supabase-root.crt")));
  assert.ok(ca.ca && ca.verify(ca.publicKey));
  assert.equal(ca.fingerprint256,"80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA");
});
test("valid preview initializes the installed Postgres driver without connecting",async()=>{
  const config=await require("../api/connector").configuration(env);
  assert.equal(typeof config.transaction,"function");
  assert.equal(config.origin,"https://"+env.VERCEL_URL);
});
test("reject missing, production, wrong project, legacy credentials or mismatched pool before build",()=>{
  const invalid=Object.keys(env).map(k=>({...env,[k]:undefined}));
  for(const override of [
    {VERCEL_ENV:"production"},{VERCEL_PROJECT_ID:"prj_other"},{SUPABASE_URL:"https://example.test"},
    {CONNECTOR_PROJECT_REF:LIVE_REF,CONNECTOR_DB_URL:env.CONNECTOR_DB_URL.replace(ref,LIVE_REF)},
    {CONNECTOR_DB_URL:env.CONNECTOR_DB_URL.replace(ref,"b".repeat(20))},
    {CONNECTOR_DB_URL:"bad"},{CONNECTOR_DB_URL:env.CONNECTOR_DB_URL+"?sslmode=disable"},
    {SUPABASE_SERVICE_ROLE_KEY:"fixture"},{CRON_SECRET:"fixture"}
  ]) invalid.push({...env,...override});
  for(const input of invalid){
    assert.equal(preview(input),null);
    assert.throws(()=>build(input,null),/Isolated preview required/);
  }
});
test("disabled runtime cannot read or issue keys; no fallback or cache",async()=>{
  const handle=createHandler({origin:"https://disabled.invalid"});
  for(const route of ["management","trips","favorites","openapi.json"]){
    const result={setHeader(k,v){this[k]=v},end(){}};
    await handle({headers:{"x-forwarded-proto":"https"},url:"/api/v1/"+route,method:"GET"},result);
    assert.equal(result.statusCode,503);
    assert.match(result["Cache-Control"],/no-store/);
  }
});
test("isolated frontend and OpenAPI bundle has no live project, private scripts, keys or SQL",t=>{
  const temp=fs.mkdtempSync(path.join(require("node:os").tmpdir(),"voyage-preview-"));
  t.after(()=>fs.rmSync(temp,{recursive:true,force:true}));
  const out=path.join(temp,"dist");
  assert.ok(build(env,out)>20);
  assert.throws(()=>build(env,out),/EEXIST/);
  const read=name=>fs.readFileSync(path.join(out,name),"utf8");
  const files=fs.readdirSync(out,{recursive:true});
  assert.ok(!files.some(f=>/\.sql$|^test|^api|^scripts|^connector|^local-server/.test(f)));
  const config=read("supabase-config.js");
  assert.ok(!config.includes(LIVE_REF) && config.includes(env.CONNECTOR_PUBLISHABLE_KEY));
  assert.ok(config.includes("https://"+ref+".supabase.co"));
  assert.deepEqual(JSON.parse(read("openapi.json")),spec("https://"+env.VERCEL_URL));
  for (const [,f] of read("sw.js").matchAll(/"\.\/([^"?]+)(?:\?[^"]+)?"/g))
    assert.ok(files.includes(f)||files.includes(f.replaceAll("/",path.sep)),f);
});
test("worker bypasses all API and authenticated requests without a cache lookup",()=>{
  const events={};
  require("node:vm").runInNewContext(fs.readFileSync("sw.js","utf8"),{
    self:{location:{origin:"https://voyage.example"},addEventListener(name,fn){events[name]=fn}},URL
  });
  for(const path of ["/api/v1/trips","/api/v1/management","/api/v1/openapi.json","/other"]){
    events.fetch({request:{method:"GET",url:"https://voyage.example"+path,
      headers:{has:name=>path==="/other" && name==="x-api-key"}},respondWith(){assert.fail("cache intercepted")}});
  }
});
