const {test}=require("node:test");
const assert=require("node:assert/strict");
const {randomUUID}=require("node:crypto");
const {fixture,collectionA}=require("../scripts/isolated-fixture.cjs");
const origin="https://voyage-book-muse-v2-gateway.vercel.app";
const upstream="https://voyage-book-muse-8l1vej8z0-bill1997tws-projects.vercel.app";
const gateway=opts=>require("../qa-v2-gateway/gateway.cjs").createGateway({origin,upstream,oidc:async()=>"service-oidc",...opts});
const request=(path,method="GET",body,headers={})=>new Request(origin+path,{method,
  headers:{...(body&&{"content-type":"application/json"}),...headers},body:body&&JSON.stringify(body)});

test("publishes only the pinned v2 contract and denies private routes before contacting QA",async()=>{
  let calls=0;
  const run=gateway({fetcher:async()=>{calls++;throw Error("unexpected connection")},oidc:async()=>"service-oidc"});
  const spec=await (await run(request("/openapi.json"))).json();
  assert.equal(spec.servers[0].url,origin+"/api/v2");
  assert.equal(Object.keys(spec.paths).length,13,"collection, trip and expense paths");
  assert.equal(spec.paths["/management"],undefined);
  assert.equal(spec.paths["/maintenance"],undefined);
  for(const path of ["/api/v2/management","/api/v2/maintenance","/api/v1/favorites","/api/v2/favorites%2fmanagement","/api/entry",
    "/api/v2/trips/not-a-uuid/plan","/api/v2/trips/"+randomUUID()+"/document"]){
    assert.equal((await run(request(path))).status,404);
  }
  assert.equal((await run(request("/api/v2/favorites","DELETE"))).status,405);
  assert.equal((await run(request("/api/v2/favorites?__route=management"))).status,400);
  assert.equal((await run(request("/api/v2/favorites"))).status,401);
  assert.equal(calls,0);
  assert.equal((await gateway({upstream:"https://travel-journal-v3.vercel.app"})(request("/openapi.json"))).status,503);
});

test("only the gateway OIDC and app key reach QA, with no redirect or credential reflection",async()=>{
  const key="vb2_"+randomUUID()+"_"+"A".repeat(43);
  let forwarded;
  const run=gateway({fetcher:async(url,init)=>{
    forwarded={url,init};
    return new Response(null,{status:302,headers:{Location:"https://vercel.com/"}});
  }});
  const r=await run(request("/api/v2/favorites?limit=3","GET",null,{"x-api-key":key,"x-vercel-trusted-oidc-idp-token":"untrusted",Cookie:"private",Authorization:"Bearer browser"}));
  assert.equal(String(forwarded.url),upstream+"/api/v2/favorites?limit=3");
  assert.equal(forwarded.init.redirect,"manual");
  assert.deepEqual(Object.fromEntries(new Headers(forwarded.init.headers)),{"x-api-key":key,"x-vercel-trusted-oidc-idp-token":"service-oidc"});
  assert.equal(r.status,503);
  assert.equal(r.headers.get("location"),null);
  assert.match(r.headers.get("cache-control"),/no-store/);
});

test("gateway rejects oversized writes before acquiring upstream identity",async()=>{
  let calls=0;
  const run=gateway({oidc:async()=>{calls++;return "should-not-be-used"}});
  const key="vb2_"+randomUUID()+"_"+"A".repeat(43);
  const r=await run(request("/api/v2/favorites","POST",{title:"大".repeat(45000)},{"x-api-key":key}));
  assert.equal(r.status,400);
  assert.equal(calls,0);
});

test("real v2 handler through the gateway preserves approval, read scope, commit replay and revocation",async t=>{
  const f=await fixture({v2Enabled:true});t.after(()=>f.db.close());
  const manage=body=>f.request("", "Bearer A",body,{url:"/api/v2/management"});
  const issue=scopes=>manage({action:"create",collection:collectionA,scopes});
  const {body:{key,id}}=await issue(["favorites:read","favorites:write"]);
  const {body:{key:read}}=await issue(["favorites:read"]);
  const run=gateway({fetcher:async(url,init)=>{
    const path=url.pathname+url.search;
    const r=await f.request("",init.headers["x-api-key"],init.body&&JSON.parse(init.body),{method:init.method,url:path});
    return Response.json(r.body,{status:r.statusCode,headers:r.headers});
  }});
  const send=(path,body,token=key)=>run(request("/api/v2/"+path,body?"POST":"GET",body,{"x-api-key":token}));
  const item={title:"Gateway QA"};
  assert.equal((await send("favorites",item,read)).status,403);
  const {previewId,digest}=await (await send("favorites",item)).json();
  const input={previewId,idempotencyKey:randomUUID()};
  assert.equal((await send("favorite-imports/commit",input)).status,409);
  assert.equal((await manage({action:"approve",previewId,digest})).statusCode,200);
  const committed=await send("favorite-imports/commit",input);
  assert.equal(committed.status,200);
  assert.deepEqual(await (await send("favorite-imports/commit",input)).json(),await committed.json());
  assert.equal((await manage({action:"revoke",id})).statusCode,200);
  assert.equal((await send("favorites")).status,401);
});

test("trip routes are allowlisted with fixed methods and forwarded with the app key only",async()=>{
  const key="vb2_"+randomUUID()+"_"+"A".repeat(43),trip=randomUUID();
  const seen=[];
  const run=gateway({fetcher:async(url,init)=>{seen.push([String(url),init.method]);
    return Response.json({ok:true});}});
  for(const [path,method] of [["/api/v2/trips","GET"],["/api/v2/trips/"+trip+"/plan","GET"],
    ["/api/v2/trips/"+trip+"/change-previews","POST"],["/api/v2/trip-changes/commit","POST"],["/api/v2/trips/"+trip+"/expenses/preview","POST"],["/api/v2/expenses/commit","POST"],["/api/v2/trips/"+trip+"/expenses/edits/preview","POST"]])
    assert.equal((await run(request(path,method,method==="POST"?{x:1}:undefined,{"x-api-key":key}))).status,200,path);
  assert.equal(seen.length,7);
  assert.equal((await run(request("/api/v2/trips/"+trip+"/plan","POST",{x:1},{"x-api-key":key}))).status,405);
  assert.equal((await run(request("/api/v2/trips?limit=1","GET",null,{"x-api-key":key}))).status,400);
  assert.equal(seen.length,7);
});