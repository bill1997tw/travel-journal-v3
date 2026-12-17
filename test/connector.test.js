const {test,before,after}=require("node:test");
const assert=require("node:assert/strict");
const {fixture,a,b,trip,extra,other,fav}=require("../scripts/isolated-fixture.cjs");
const {configuration}=require("../api/connector");
let db,request,transaction;
before(async()=>{({db,request,transaction}=await fixture())});
after(async()=>db?.close());
const draft={action:"create",label:"Muse",trips:[trip],scopes:["trips:read","favorites:read"]};
async function issue(overrides={}) {
  const r=await request("management","Bearer A",{...draft,...overrides});
  assert.equal(r.statusCode,200);
  return r.body;
}
test("deployment fails closed for production, absent configuration and live database",async()=>{
  const env={VERCEL_URL:"test.vercel.app",VERCEL_ENV:"preview",CONNECTOR_PROJECT_REF:"fpwxlljsgltzfoutxtyx",
    CONNECTOR_DB_URL:"postgresql://voyage_runtime.fpwxlljsgltzfoutxtyx@aws-0-test.pooler.supabase.com:6543/postgres",
    CONNECTOR_PUBLISHABLE_KEY:"sb_publishable_test",CONNECTOR_PEPPER:"x".repeat(32)};
  assert.ok(!(await configuration(env)).transaction);
  assert.ok(!(await configuration({...env,CONNECTOR_PROJECT_REF:"a".repeat(20)})).transaction);
  assert.ok(!(await configuration({VERCEL_ENV:"production"})).transaction);
});
test("public OpenAPI validates and never lists key management or writes",async()=>{
  const {body}=await request("openapi.json");
  await require("@apidevtools/swagger-parser").validate(structuredClone(body));
  assert.equal(Object.keys(body.paths).length,6);
  assert.ok(!body.paths["/management"]);
  for(const route of Object.values(body.paths)) assert.deepEqual(Object.keys(route),["get"]);
});
test("public path with Vercel rewrite metadata preserves spec, management, scopes and pagination",async()=>{
  const spec=await request("openapi.json");
  assert.deepEqual((await request("openapi.json?__route=openapi.json")).body,spec.body);
  assert.deepEqual((await request("openapi.json?path=openapi.json")).body,spec.body);
  for (const params of ["path=trips","path=openapi.json&path=openapi.json","path=openapi.json&unknown=1"]) {
    assert.notEqual((await request("openapi.json?"+params)).statusCode,200);
  }
  for (const route of ["trips?__route=openapi.json","openapi.json?__route=openapi.json&__route=openapi.json",
    "management?__route=trips","trips?__route=../openapi.json"]) {
    assert.equal((await request(route)).statusCode,404);
  }
  assert.equal((await request("trips?__route=trips")).statusCode,401);
  const created=await request("management?path=management","Bearer A",draft);
  assert.equal(created.statusCode,200);
  const {id,key}=created.body;
  for(const path of ["trips","capabilities","favorites","trips/"+trip,"trips/"+trip+"/days","trips/"+trip+"/companions"]){
    const query=path==="favorites"?"&limit=1":"";
    const r=await request(path+"?__route="+encodeURIComponent(path)+query,key);
    assert.equal(r.statusCode,200,path);
    const capture=await request(path+"?path="+encodeURIComponent(path)+query,key);
    assert.deepEqual(capture.body,r.body,path);
    if(query) assert.equal(r.body.items.length,1);
  }
  assert.equal((await request("favorites?__route=favorites&extra=1",key)).statusCode,400);
  assert.equal((await request("management?__route=management",key)).statusCode,401);
  assert.equal((await request("management?__route=management","Bearer A",{action:"revoke",id})).statusCode,200);
  assert.equal((await request("trips?__route=trips",key)).statusCode,401);
});
test("invalid, missing, forged, query-string and non-HTTPS credentials fail",async()=>{
  const {key}=await issue();
  for (const token of [null,"bad",key.slice(0,-2)+"!!",key.slice(0,41)+"x".repeat(43)]) {
    assert.equal((await request("trips",token)).statusCode,401);
  }
  assert.equal((await request("trips?key=bad",key)).statusCode,400);
  assert.equal((await request("trips",key,null,{headers:{"x-api-key":key}})).statusCode,403);
  for (const token of [null,"Bearer Unknown",key]) assert.equal((await request("management",token,draft)).statusCode,401);
});
test("least privilege: account B, archived, non-granted trips, write scopes and other methods",async()=>{
  const {id,key}=await issue({scopes:["trips:read"]});
  assert.equal((await request("management","Bearer B",{action:"revoke",id})).statusCode,404);
  assert.equal((await request("management","Bearer B",draft)).statusCode,403);
  assert.equal((await request("management","Bearer A",{...draft,scopes:["trips:write"]})).statusCode,400);
  assert.equal((await request("favorites",key)).statusCode,403);
  assert.equal((await request("trips",key,{})).statusCode,405);
  assert.equal((await request("trips/"+extra,key)).statusCode,404);
  assert.equal((await request("trips/"+other+"/days",key)).statusCode,404);
  assert.equal((await request("trips/"+trip,key)).body.id,trip);
  await db.query("update trips set archived_at=now() where id=$1",[trip]);
  assert.equal((await request("trips/"+trip,key)).statusCode,404);
  await db.query("update trips set archived_at=null where id=$1",[trip]);
});
test("allowlisted fields, pagination, no private cache, no account identifiers or secret notes",async()=>{
  const {key}=await issue();
  const calls=["capabilities","trips","trips/"+trip,"trips/"+trip+"/days","trips/"+trip+"/companions","favorites"];
  const data=[];
  for (const route of calls) {
    const r=await request(route,key);
    assert.equal(r.statusCode,200);
    assert.match(r.headers["Cache-Control"],/private, no-store/);
    assert.doesNotMatch(JSON.stringify(r.body),/SECRET|B 私人|未授權|user_id|repayInfo|tickets/);
    data.push(r.body);
  }
  assert.equal(data[0].readOnly,true);
  assert.equal(data[1].items.length,1);
  assert.equal(data[3].days[0].items[0].title,"海雲臺");
  assert.deepEqual(data[4].companions,["小熊","小鹿"]);
  assert.equal(data[5].items.length,2);
  const page=await request("favorites?limit=1",key);
  assert.equal((await request("favorites?after="+page.body.next,key)).body.items.length,1);
  assert.equal((await request("favorites?limit=101",key)).statusCode,400);
});
test("removed member, retired user, expired key and revoked key lose access",async()=>{
  const {id,key}=await issue();
  await db.query("delete from trip_members where user_id=$1 and trip_id=$2",[a,trip]);
  assert.equal((await request("trips/"+trip+"/days",key)).statusCode,404);
  await db.query("insert into trip_members values($1,$2,'viewer')",[trip,a]);
  await db.query("update profiles set retired_at=now() where user_id=$1",[a]);
  assert.equal((await request("favorites",key)).statusCode,401);
  await db.query("update profiles set retired_at=null where user_id=$1",[a]);
  assert.equal((await request("management","Bearer A",{action:"revoke",id})).statusCode,200);
  assert.equal((await request("capabilities",key)).statusCode,401);
  const old=await issue();
  await db.query("update voyage_private.keys set created_at=now()-interval '2 days',expires_at=now()-interval '1 day' where id=$1",[old.id]);
  assert.equal((await request("trips",old.key)).statusCode,401);
});
test("RLS denial wins even for granted data; database role has no direct business access",async()=>{
  const {key}=await issue();
  await assert.rejects(transaction(q=>q("select * from trip_documents")),/permission denied/);
  await assert.rejects(transaction(q=>q("update trips set title='x'")),/permission denied/);
  await db.exec("create policy hide on favorite_items as restrictive for select to authenticated using (false)");
  assert.deepEqual((await request("favorites",key)).body.items,[]);
  await db.exec("drop policy hide on favorite_items");
});
test("atomic per-key limit and audit contain neither plaintext credential nor full request",async()=>{
  const {id,key}=await issue();
  await db.query("insert into voyage_private.windows values($1,floor(extract(epoch from now())/60),60)",["key:"+id]);
  const r=await request("trips",key);
  assert.equal(r.statusCode,429);
  assert.equal(r.headers["Retry-After"],"60");
  const {rows}=await db.query("select * from voyage_private.events where key_id=$1",[id]);
  assert.ok(rows.some(row=>row.status===429));
  assert.ok(!JSON.stringify(rows).includes(key));
  const state=(await request("management","Bearer A")).body;
  assert.ok(!JSON.stringify(state).includes(key));
  assert.equal(state.keys[0].digest,undefined);
});
test("every documented GET matches its success and denial schemas at the advertised URL",async()=>{
  const Ajv=require("ajv/dist/2020");
  const ajv=new Ajv({strict:false});
  require("ajv-formats")(ajv);
  const {body:contract}=await request("openapi.json");
  const {key}=await issue();
  const ops=new Set();
  assert.equal(contract.servers[0].url,"https://voyage.example/api/v1");
  assert.deepEqual(contract.components.securitySchemes.ConnectorKey,{type:"apiKey",in:"header",name:"X-API-Key"});
  for(const [template,{get}] of Object.entries(contract.paths)) {
    assert.ok(!ops.has(get.operationId));
    ops.add(get.operationId);
    const route=template.slice(1).replace("{id}",trip);
    for(const [token,expected] of [[key,200],[null,401]]){
      const response=await request(route,token);
      assert.equal(response.statusCode,expected);
      const schema=get.responses[expected].content["application/json"].schema;
      const data=JSON.parse(JSON.stringify(response.body));
      assert.ok(ajv.validate(schema,data),ajv.errorsText());
    }
  }
  assert.equal(ops.size,6);
});
test("favorites-only keys cannot read trips, cross origin requests cannot grant rights",async()=>{
  const {key}=await issue({trips:[],scopes:["favorites:read"]});
  assert.equal((await request("trips",key)).statusCode,403);
  assert.equal((await request("trips/"+trip+"/companions",key)).statusCode,403);
  const headers={"x-forwarded-proto":"https","content-type":"application/json",authorization:"Bearer A",origin:"https://elsewhere.example"};
  assert.equal((await request("management","Bearer A",draft,{headers})).statusCode,400);
  for(const days of [0,1.5,91]) assert.equal((await request("management","Bearer A",{...draft,days})).statusCode,400);
  assert.equal((await request("favorites?limit=2&limit=3",key)).statusCode,400);
  assert.equal((await request("favorites?user_id="+b,key)).statusCode,400);
  assert.equal((await request("favorites",key,null,{method:"DELETE"})).statusCode,405);
  assert.equal((await request("trips/"+other+"/days","Bearer A")).statusCode,401);
});
test("basic cloud documents use stored day numbers and tolerate missing lists",async()=>{
  const {key}=await issue({trips:[extra]});
  await db.query("insert into trip_documents values ($1,$2)",[extra,JSON.stringify({
    members:null,itinerary:{days:[{dayNum:3,items:null},{theme:"海邊"}]}
  })]);
  assert.deepEqual((await request("trips/"+extra+"/days",key)).body.days,
    [{day:3,theme:null,items:[]},{day:2,theme:"海邊",items:[]}]);
  assert.deepEqual((await request("trips/"+extra+"/companions",key)).body.companions,[]);
});
