const {test}=require("node:test");
const assert=require("node:assert/strict");
const {randomUUID}=require("node:crypto");
const {fixture,a,b,collectionA,collectionB,fav}=require("../scripts/isolated-fixture.cjs");
const url="/api/v2/";
const v=(f,path,key,body,method)=>f.request("",key,body,{url:url+path,...(method&&{method})});
const issue=(f,who,collection,scopes)=>v(f,"management","Bearer "+who,{action:"create",collection,scopes});
const create=title=>({title});

test("v2 defaults disabled and old keys cannot use v2",async t=>{
  const off=await fixture();t.after(()=>off.db.close());
  assert.equal((await v(off,"favorites",null)).statusCode,503);
  const on=await fixture({v2Enabled:true});t.after(()=>on.db.close());
  const {body}=await on.request("management","Bearer A",{action:"create",label:"old",scopes:["favorites:read"],trips:[]});
  assert.equal((await v(on,"favorites",body.key)).statusCode,401);
  assert.equal((await issue(on,"B",collectionA,["favorites:write"])).statusCode,404);
});

test("v2 requires human approval, preserves idempotency and denies foreign targets",async t=>{
  const f=await fixture({v2Enabled:true});t.after(()=>f.db.close());
  const {body:{key,id}}=await issue(f,"A",collectionA,["favorites:read","favorites:write"]);
  assert.ok(key);
  const own=(await v(f,"favorites",key)).body.items;
  assert.ok(own.some(x=>x.id===fav));
  assert.ok(!own.some(x=>x.id===b));
  assert.equal((await v(f,"favorites/"+b,key,{title:"foreign",version:"1"},"PATCH")).statusCode,404);
  assert.equal((await v(f,"favorites/"+fav+"/rating",key,{rating:5,version:"1"},"PATCH")).statusCode,403);
  const plan={items:[create("批次甲"),create("批次乙")]};
  const first=await v(f,"favorite-imports/preview",key,plan);
  assert.equal(first.statusCode,200);
  const {previewId,digest}=first.body;
  const input={previewId,idempotencyKey:randomUUID()};
  assert.equal((await v(f,"favorite-imports/commit",key,input)).statusCode,409);
  assert.equal((await v(f,"management","Bearer B",{action:"approve",previewId,digest})).statusCode,404);
  assert.equal((await v(f,"management",key,{action:"approve",previewId,digest})).statusCode,401);
  assert.equal((await v(f,"management","Bearer A",{action:"approve",previewId,digest})).statusCode,200);
  const committed=await v(f,"favorite-imports/commit",key,input);
  assert.equal(committed.statusCode,200);
  assert.equal(committed.body.ids.length,2);
  assert.deepEqual((await v(f,"favorite-imports/commit",key,input)).body,committed.body);
  assert.equal((await v(f,"favorite-imports/commit",key,{...input,idempotencyKey:randomUUID()})).statusCode,409);
  assert.equal((await f.db.query("select count(*)::int n from favorite_items where title like '批次%'")).rows[0].n,2);
  assert.equal((await v(f,"management","Bearer A",{action:"revoke",id})).statusCode,200);
  assert.equal((await v(f,"favorites",key)).statusCode,401);
});

test("v2 contract and rewrite agree; unapproved, expired and stale edits cannot write",async t=>{
  const f=await fixture({v2Enabled:true});t.after(()=>f.db.close());
  const spec=await v(f,"openapi.json",null);
  assert.equal(spec.statusCode,200);
  assert.match(spec.headers["Cache-Control"],/private.*no-store/i);
  await require("@apidevtools/swagger-parser").validate(spec.body);
  assert.equal(Object.keys(spec.body.paths).length,6);
  assert.equal(spec.body.components.securitySchemes.ApiKey.name,"X-API-Key");
  const {body:{key,id}}=await issue(f,"A",collectionA,["favorites:read","favorites:write","rating:write"]);
  const [row]=(await v(f,"favorites",key)).body.items;
  const dup=await f.request("",key,{items:[create(row.title),create(row.title)]},
    {url:"/api/connector?__route=v2/favorites/duplicates%3Acheck"});
  assert.deepEqual(dup.body,{duplicates:[1,2]});
  assert.equal((await v(f,"favorite-imports/preview",key,{items:Array.from({length:51},()=>create("x"))})).statusCode,400);
  const propose=rating=>v(f,"favorites/"+row.id+"/rating",key,{rating,version:row.version},"PATCH");
  assert.equal((await propose(1.5)).statusCode,400);
  const plan=(await propose(null)).body;
  const review=await v(f,"management","Bearer A",{action:"review",previewId:plan.previewId});
  assert.equal(review.body.preview.entries.rating,null);
  assert.equal((await v(f,"management","Bearer A",{action:"approve",previewId:plan.previewId,digest:"wrong"})).statusCode,409);
  assert.equal((await v(f,"management","Bearer A",{action:"approve",previewId:plan.previewId,digest:plan.digest})).statusCode,200);
  await f.db.query("update favorite_items set title='changed in browser' where id=$1",[row.id]);
  const commit=()=>v(f,"favorite-imports/commit",key,{previewId:plan.previewId,idempotencyKey:randomUUID()});
  assert.equal((await commit()).statusCode,409);
  await f.db.query("update voyage_private.v2_previews set expires_at=now()-interval '1 minute' where id=$1",[plan.previewId]);
  assert.equal((await v(f,"management","Bearer A",{action:"review",previewId:plan.previewId})).statusCode,404);
  await f.db.query("update voyage_private.v2_keys set expires_at=now()-interval '1 minute' where id=$1",[id]);
  assert.equal((await v(f,"favorites",key)).statusCode,401);
});

test("v2 ratings persist explicit values and can be cleared without edit scope",async t=>{
  const f=await fixture({v2Enabled:true});t.after(()=>f.db.close());
  const {body:{key}}=await issue(f,"A",collectionA,["favorites:read","rating:write"]);
  assert.equal((await v(f,"favorites",key,create("not authorized"))).statusCode,403);
  for(const rating of [3,null]){
    const before=(await v(f,"favorites",key)).body.items.find(row=>row.id===fav);
    const {body:{previewId,digest}}=await v(f,"favorites/"+fav+"/rating",key,{version:before.version,rating},"PATCH");
    assert.equal((await v(f,"management","Bearer A",{action:"approve",previewId,digest})).statusCode,200);
    assert.equal((await v(f,"favorite-imports/commit",key,{previewId,idempotencyKey:randomUUID()})).statusCode,200);
    const after=(await v(f,"favorites",key)).body.items.find(row=>row.id===fav);
    assert.equal(after.personal_rating,rating);
    assert.notEqual(after.version,before.version);
  }
});

test("v2 batch rolls back as a unit; metadata pruned; key limited after 10 writes",async t=>{
  const f=await fixture({v2Enabled:true});t.after(()=>f.db.close());
  await f.db.exec(`alter table favorite_items add check (title<>'fixture rejection');
    insert into voyage_private.v2_events(at,operation,status) values(now()-interval '31 days','old',200);`);
  const {body:{key}}=await issue(f,"A",collectionA,["favorites:write"]);
  const count=async(sql)=>(await f.db.query(sql)).rows[0].n;
  assert.equal(await count("select count(*)::int n from voyage_private.v2_events where operation='old'"),0);
  const {body:{previewId,digest}}=await v(f,"favorite-imports/preview",key,{items:[create("rollback candidate"),create("fixture rejection")]});
  assert.equal((await v(f,"management","Bearer A",{action:"approve",previewId,digest})).statusCode,200);
  assert.equal((await v(f,"favorite-imports/commit",key,{previewId,idempotencyKey:randomUUID()})).statusCode,409);
  assert.equal(await count("select count(*)::int n from favorite_items where title='rollback candidate'"),0);
  for(let i=0;i<8;i++)assert.equal((await v(f,"favorites/duplicates:check",key,{items:[create("probe")]})).statusCode,200);
  assert.equal((await v(f,"favorites/duplicates:check",key,{items:[create("probe")]})).statusCode,429);
  assert.equal(await count("select count(*)::int n from voyage_private.v2_events where status=429"),1);
});
