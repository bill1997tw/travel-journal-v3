const {test}=require("node:test");
const assert=require("node:assert/strict");
const gateway=()=>require("../qa-gateway/gateway.cjs");
const origin="https://voyage-book-muse-gateway.vercel.app";
const upstream="https://voyage-book-muse-bma6pbbv8-bill1997tws-projects.vercel.app";
const key="vb1_00000000-0000-4000-8000-000000000001_"+"a".repeat(43);
const request=(path,opts)=>new Request(origin+path,opts);

test("gateway exposes the six documented GETs and advertises itself",async()=>{
  const handle=gateway().createGateway({origin,upstream,oidc:()=>assert.fail()});
  const r=await handle(request("/openapi.json"));
  assert.equal(r.status,200);
  const s=await r.json();
  assert.equal(s.servers[0].url,origin+"/api/v1");
  assert.equal(Object.keys(s.paths).length,6);
  assert.equal(s.components.securitySchemes.ConnectorKey.name,"X-API-Key");
});
test("gateway never forwards management, writes, missing credentials or arbitrary query parameters",async()=>{
  const handle=gateway().createGateway({origin,upstream,oidc:()=>assert.fail()});
  for(const [path,opts,status] of [
    ["/api/v1/management",{headers:{"X-API-Key":key}},404],
    ["/api/v1/trips",{method:"POST"},405],["/api/v1/trips",{},401],
    ["/api/v1/trips?__route=management",{headers:{"X-API-Key":key}},400],
    ["/api/v1/trips?limit=1&limit=2",{headers:{"X-API-Key":key}},400],
    ["/api/v1/favorites?after=http://other.invalid",{headers:{"X-API-Key":key}},400]
  ]) assert.equal((await handle(request(path,opts))).status,status,path);
});
test("gateway forwards only server OIDC and app key, preserves denial and never caches",async()=>{
  const handle=gateway().createGateway({origin,upstream,oidc:()=>"server-oidc",fetcher:async (url,opts)=>{
    assert.equal(url.href,upstream+"/api/v1/favorites?limit=1");
    assert.equal(opts.redirect,"error");
    assert.deepEqual(opts.headers,{"x-api-key":key,"x-vercel-trusted-oidc-idp-token":"server-oidc"});
    return Response.json({error:"RATE_LIMITED"},{status:429,headers:{"Retry-After":"60","Set-Cookie":"bad=1"}});
  }});
  const r=await handle(request("/api/v1/favorites?limit=1",{headers:{"X-API-Key":key,Authorization:"Bearer client","x-vercel-trusted-oidc-idp-token":"client"}}));
  assert.equal(r.status,429);
  assert.equal(r.headers.get("Retry-After"),"60");
  assert.equal(r.headers.get("Set-Cookie"),null);
  assert.match(r.headers.get("Cache-Control"),/private, no-store/);
});
test("gateway fails closed if OIDC is missing, upstream is not the pinned QA or redirect occurs",async()=>{
  const {createGateway}=gateway();
  const req=()=>request("/api/v1/trips",{headers:{"X-API-Key":key}});
  for(const [target,oidc,fetcher] of [
    [upstream,()=>undefined,()=>assert.fail()],
    ["https://travel-journal-v3.vercel.app",()=>"oidc",()=>assert.fail()],
    [upstream,()=>"oidc",async()=>new Response(null,{status:302,headers:{Location:"https://other.invalid"}})]
  ]) assert.equal((await createGateway({origin,upstream:target,oidc,fetcher})(req())).status,503);
});
