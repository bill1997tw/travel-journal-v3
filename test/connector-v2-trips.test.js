const {test}=require("node:test");
const assert=require("node:assert/strict");
const {randomUUID}=require("node:crypto");
const {fixture,a,trip,extra,other,collectionA}=require("../scripts/isolated-fixture.cjs");
const {resolve,apply,project,Invalid}=require("../connector/itinerary");
const v=(f,path,key,body,method)=>f.request("",key,body,{url:"/api/v2/"+path,...(method&&{method})});
const manage=(f,who,body)=>v(f,"management","Bearer "+who,body);
const tripKey=(f,trips,scopes,who="A")=>manage(f,who,{action:"create",trips,scopes});
const doc={trip:{title:"Muse 東京",date:"2026-12-20",duration:1,ledger:[{amount:999}],repayInfo:"SECRET",tickets:[{url:"SECRET"}],
  itinerary:{days:[{dayNum:1,date:"12/20",theme:"淺草",items:[
    {id:"sche-1",time:"10:00",title:"雷門",type:"sight",content:"SECRET booking ref",address:"台東區"},
    {id:"sche-2",time:"",title:"仲見世",type:"food",content:""}]}]},
  alternativeSpots:{sights:[{id:"alt-1",name:"上野公園",notes:"note"}],restaurants:[]},
  guides:[{id:"guide-1",kind:"link",title:"淺草攻略",url:"https://example.com",coverStoragePath:"SECRET/path"}],
  todoList:[{id:1,name:"換日幣",checked:false}],packingList:[{id:2,category:"電子",name:"充電器",checked:true}]}};
async function setup(t,options={}) {
  const f=await fixture({v2Enabled:true,handlerOptions:{tripsEnabled:true,...options}});
  t.after(()=>f.db.close());
  await f.db.query("insert into trip_documents(trip_id,state,revision) values($1,$2,7)",[extra,JSON.stringify(doc)]);
  return f;
}
const state=async f=>(await f.db.query("select revision::int revision,state from trip_documents where trip_id=$1",[extra])).rows[0];

test("trip keys stay off unless trips are enabled, and old or favorites keys cannot reach trip routes",async t=>{
  const off=await fixture({v2Enabled:true});t.after(()=>off.db.close());
  assert.equal((await tripKey(off,[extra],["trips:read"])).statusCode,400);
  assert.equal((await manage(off,"A")).body.tripsEnabled,false);
  const f=await setup(t);
  const {body:{key:fav}}=await manage(f,"A",{action:"create",collection:collectionA,scopes:["favorites:read","favorites:write"]});
  assert.equal((await v(f,"trips",fav)).statusCode,403);
  assert.equal((await v(f,"trips/"+extra+"/plan",fav)).statusCode,403);
  const {body:{key}}=await tripKey(f,[extra],["trips:read","itinerary:write"]);
  assert.equal((await v(f,"favorites",key)).statusCode,403,"a trip key never reads favorites");
  assert.equal((await v(f,"favorites",key,{title:"x"})).statusCode,403);
});

test("key issue checks membership and edit rights per trip",async t=>{
  const f=await setup(t);
  assert.equal((await tripKey(f,[trip],["trips:read","itinerary:write"])).body.error,"TRIP_EDIT_REQUIRED","viewer cannot grant writes");
  assert.equal((await tripKey(f,[trip],["trips:read"])).statusCode,200);
  assert.equal((await tripKey(f,[other],["trips:read"])).statusCode,404,"another account's trip");
  assert.equal((await tripKey(f,[extra,extra],["trips:read"])).statusCode,400);
  assert.equal((await tripKey(f,[extra],["trips:read","favorites:read"])).statusCode,400);
  assert.equal((await tripKey(f,[],["trips:read"])).statusCode,400);
});

test("reads list only the key's trips and project allowlisted fields; secrets never leave the server",async t=>{
  const f=await setup(t);
  const {body:{key}}=await tripKey(f,[extra,trip],["trips:read"]);
  const list=await v(f,"trips",key);
  assert.equal(list.statusCode,200);
  assert.deepEqual(list.body.trips.map(x=>x.id).sort(),[trip,extra].sort());
  assert.ok(list.body.trips.every(x=>x.writable===false),"read-only key is never writable");
  const plan=await v(f,"trips/"+extra+"/plan",key);
  assert.equal(plan.statusCode,200);
  assert.equal(plan.body.revision,7);
  assert.equal(plan.body.days[0].items[0].title,"雷門");
  assert.equal(plan.body.alternatives.sights[0].name,"上野公園");
  assert.equal(plan.body.todo[0].id,"1");
  const text=JSON.stringify(plan.body);
  assert.ok(!text.includes("SECRET")&&!text.includes("999"),"no content, ledger, tickets, repayment or storage paths");
  assert.equal((await v(f,"trips/"+other+"/plan",key)).statusCode,404);
  assert.equal((await v(f,"trips/"+extra+"/change-previews",key,{revision:7,operations:[{op:"addDay"}]})).statusCode,403);
});

test("an approved itinerary change commits once through the revision-checked website save and keeps untouched data",async t=>{
  const f=await setup(t);
  const {body:{key}}=await tripKey(f,[extra],["trips:read","itinerary:write"]);
  const operations=[
    {op:"addDay",theme:"上野"},
    {op:"addItem",day:2,item:{title:"上野動物園",time:"09:30 - 12:00",type:"sight",mapsUrl:"https://maps.example/zoo"}},
    {op:"moveItem",itemId:"sche-2",toDay:1,position:0},
    {op:"updateItem",itemId:"sche-1",fields:{time:"11:00",highlight:true}},
    {op:"addAlternative",group:"restaurants",spot:{name:"一蘭拉麵",hours:"24h"}},
    {op:"addGuide",guide:{title:"上野攻略",kind:"note",tags:["博物館"]}},
    {op:"addListItem",list:"todo",item:{name:"買 Suica"}},
    {op:"updateListItem",list:"packing",itemId:"2",fields:{checked:false}}
  ];
  const preview=await v(f,"trips/"+extra+"/change-previews",key,{revision:7,operations});
  assert.equal(preview.statusCode,200);
  assert.equal(preview.body.summary.length,8);
  assert.equal((await state(f)).revision,7,"preview does not write");
  const commit={previewId:preview.body.previewId,idempotencyKey:randomUUID()};
  assert.equal((await v(f,"trip-changes/commit",key,commit)).statusCode,409,"approval required");
  assert.equal((await manage(f,"B",{action:"approve",previewId:commit.previewId,digest:preview.body.digest})).statusCode,404);
  const review=await manage(f,"A",{action:"review",previewId:commit.previewId});
  assert.equal(review.body.trip,extra);
  assert.equal(review.body.preview.title,"未授權","title comes from the trips table");
  assert.equal((await manage(f,"A",{action:"approve",previewId:commit.previewId,digest:"0".repeat(64)})).statusCode,409);
  assert.equal((await manage(f,"A",{action:"approve",previewId:commit.previewId,digest:preview.body.digest})).statusCode,200);
  const done=await v(f,"trip-changes/commit",key,commit);
  assert.equal(done.statusCode,200);
  assert.deepEqual(done.body,{trip:extra,revision:8});
  assert.deepEqual((await v(f,"trip-changes/commit",key,commit)).body,done.body,"idempotent replay");
  assert.equal((await v(f,"trip-changes/commit",key,{...commit,idempotencyKey:randomUUID()})).statusCode,409);
  const saved=await state(f);
  assert.equal(saved.revision,8);
  const s=saved.state.trip;
  assert.deepEqual(s.ledger,[{amount:999}]);
  assert.equal(s.repayInfo,"SECRET");
  assert.deepEqual(s.itinerary.days[0].items.map(x=>x.id),["sche-2","sche-1"]);
  assert.equal(s.itinerary.days[0].items[1].content,"SECRET booking ref","edit keeps fields it does not name");
  assert.equal(s.itinerary.days[0].items[1].highlight,true);
  assert.equal(s.itinerary.days[1].items[0].title,"上野動物園");
  assert.equal(s.itinerary.days[1].items[0].timeType,"estimated");
  assert.equal(s.alternativeSpots.restaurants[0].name,"一蘭拉麵");
  assert.equal(s.guides[1].coverStoragePath,"");
  assert.ok(Number.isSafeInteger(s.todoList[1].id),"website list rows keep numeric ids");
  assert.equal(s.packingList[0].checked,false);
  const log=(await f.db.query("select actor_id::text actor,revision::int revision,action from trip_change_log")).rows;
  assert.deepEqual(log,[{actor:a,revision:8,action:"update"}]);
});

test("a website edit after the preview makes commit 409 and nothing is overwritten",async t=>{
  const f=await setup(t);
  const {body:{key}}=await tripKey(f,[extra],["itinerary:write"]);
  const p=(await v(f,"trips/"+extra+"/change-previews",key,{revision:7,operations:[{op:"updateDay",day:1,fields:{theme:"API"}}]})).body;
  await f.db.query("update trip_documents set revision=8,state=jsonb_set(state,'{trip,title}','\"website\"') where trip_id=$1",[extra]);
  assert.equal((await manage(f,"A",{action:"approve",previewId:p.previewId,digest:p.digest})).statusCode,200);
  assert.equal((await v(f,"trip-changes/commit",key,{previewId:p.previewId,idempotencyKey:randomUUID()})).statusCode,409);
  const s=await state(f);
  assert.equal(s.revision,8);
  assert.equal(s.state.trip.title,"website");
  assert.equal(s.state.trip.itinerary.days[0].theme,"淺草");
  assert.equal((await v(f,"trips/"+extra+"/change-previews",key,{revision:7,operations:[{op:"addDay"}]})).statusCode,409,"stale preview base");
});

test("invalid operations are rejected as a whole batch before any preview is stored",async t=>{
  const f=await setup(t);
  const {body:{key}}=await tripKey(f,[extra],["itinerary:write"]);
  const bad=[
    [{op:"deleteItem",itemId:"sche-1"}],
    [{op:"addItem",day:1,item:{title:"x",time:"25:00"}}],
    [{op:"addItem",day:1,item:{title:"x",mapsUrl:"javascript:alert(1)"}}],
    [{op:"addItem",day:9,item:{title:"no such day"}}],
    [{op:"updateItem",itemId:"missing",fields:{title:"x"}}],
    [{op:"updateItem",itemId:"sche-1",fields:{content:"not writable"}}],
    [{op:"addDay"},{op:"addItem",day:1,item:{}}],
    Array.from({length:51},()=>({op:"addDay"})),
    []
  ];
  for(const operations of bad)
    assert.equal((await v(f,"trips/"+extra+"/change-previews",key,{revision:7,operations})).statusCode,400,JSON.stringify(operations).slice(0,60));
  assert.equal((await v(f,"trips/"+extra+"/change-previews",key,{revision:7,operations:[{op:"addDay"}],extra:1})).statusCode,400);
  assert.equal((await f.db.query("select count(*)::int n from voyage_private.v2_previews")).rows[0].n,0);
});

test("losing trip membership or edit rights after issue denies reads, previews, review and commit",async t=>{
  const f=await setup(t);
  const {body:{key}}=await tripKey(f,[extra],["trips:read","itinerary:write"]);
  const p=(await v(f,"trips/"+extra+"/change-previews",key,{revision:7,operations:[{op:"addDay"}]})).body;
  assert.equal((await manage(f,"A",{action:"approve",previewId:p.previewId,digest:p.digest})).statusCode,200);
  await f.db.query("update trip_members set role='viewer' where trip_id=$1 and user_id=$2",[extra,a]);
  assert.equal((await v(f,"trip-changes/commit",key,{previewId:p.previewId,idempotencyKey:randomUUID()})).statusCode,404);
  assert.equal((await v(f,"trips/"+extra+"/change-previews",key,{revision:7,operations:[{op:"addDay"}]})).body.error,"TRIP_EDIT_REQUIRED");
  assert.equal((await manage(f,"A",{action:"review",previewId:p.previewId})).statusCode,404);
  await f.db.query("delete from trip_members where trip_id=$1 and user_id=$2",[extra,a]);
  assert.equal((await v(f,"trips/"+extra+"/plan",key)).statusCode,404);
  assert.equal((await v(f,"trips",key)).body.trips.length,0);
  assert.equal((await state(f)).revision,7);
});

test("the connector role still cannot read trip documents or call the website save directly",async t=>{
  const f=await setup(t);
  await assert.rejects(f.transaction(q=>q("select * from trip_documents")));
  await assert.rejects(f.transaction(q=>q("select save_trip_document($1,7,1,'{}'::jsonb)",[extra])));
  for(const role of ["anon","authenticated"])
    await assert.rejects(f.db.transaction(async tx=>{await tx.exec("set local role "+role);
      await tx.query("select voyage_private.v2_trip_document($1)",[extra]);}));
});

test("itinerary helpers are deterministic: resolved ids are fixed at preview and replay identically",()=>{
  const ops=resolve([{op:"addItem",day:1,item:{title:"A"}},{op:"addListItem",list:"packing",item:{name:"傘"}}],
    {uuid:()=>"u",now:()=>1,small:()=>2});
  assert.equal(ops[0].item.id,"sche-api-u");
  assert.equal(ops[1].item.id,1002);
  const first=apply(doc,ops).state,second=apply(doc,ops).state;
  assert.deepEqual(first,second);
  assert.equal(doc.trip.itinerary.days[0].items.length,2,"input is never mutated");
  assert.throws(()=>apply(doc,[{op:"updateItem",itemId:"nope",fields:{title:"x"}}]),Invalid);
  assert.equal(project({}).days.length,0,"empty or legacy documents project safely");
  assert.equal(project({itinerary:{days:[{items:[{id:3,title:"x"}]}]}}).days[0].day,1);
});

test("the OpenAPI spec adds the trip and expense operations only when trips are enabled, and validates",async t=>{
  const f=await setup(t);
  const spec=await v(f,"openapi.json");
  await require("@apidevtools/swagger-parser").validate(structuredClone(spec.body));
  assert.equal(Object.keys(spec.body.paths).length,13);
  assert.ok(!spec.body.paths["/management"]&&!spec.body.paths["/maintenance"]);
  const ids=Object.values(spec.body.paths).flatMap(p=>Object.values(p).map(o=>o.operationId));
  for(const op of ["listAuthorizedTrips","getTripPlan","previewTripChanges","commitTripChanges","previewTripExpense","commitTripExpense","previewTripExpenseEdit"]) assert.ok(ids.includes(op),op);
  const off=await fixture({v2Enabled:true});t.after(()=>off.db.close());
  assert.equal(Object.keys((await v(off,"openapi.json")).body.paths).length,6,"Phase 2 contract unchanged");
});
test("a separately scoped expense is only appended after exact website approval", async t => {
  const f = await setup(t);
  const old = (await tripKey(f,[extra],["itinerary:write"])).body.key;
  const key = (await tripKey(f,[extra],["trips:read","expenses:write"])).body.key;
  const path = "trips/"+extra+"/expenses/preview";
  const expense = {revision:7,amount:460,category:"餐飲",date:"2026-12-20",notes:"午餐"};
  assert.equal((await v(f,path,old,expense)).statusCode,403);
  const preview = await v(f,path,key,expense);
  assert.equal(preview.statusCode,200);
  assert.equal((await state(f)).revision,7);
  const commit = {previewId:preview.body.previewId,idempotencyKey:randomUUID()};
  assert.equal((await v(f,"expenses/commit",key,commit)).statusCode,409);
  assert.equal((await manage(f,"B",{action:"review",previewId:commit.previewId})).statusCode,404);
  const review = await manage(f,"A",{action:"review",previewId:commit.previewId});
  assert.deepEqual((await manage(f,"B")).body.pending,[]);
  assert.equal((await manage(f,"A")).body.pending[0].id,commit.previewId);
  assert.equal(review.body.preview.expense.notes,"午餐");
  assert.equal((await manage(f,"A",{action:"approve",previewId:commit.previewId,digest:preview.body.digest})).statusCode,200);
  assert.deepEqual((await manage(f,"A")).body.pending,[]);
  const saved = await v(f,"expenses/commit",key,commit);
  assert.equal(saved.statusCode,200);
  assert.deepEqual((await v(f,"expenses/commit",key,commit)).body,saved.body);
  const row = await state(f);
  assert.equal(row.revision,8);
  assert.equal(row.state.trip.ledger.length,2);
  assert.equal(row.state.trip.ledger[1].cost,460);
  assert.equal(row.state.trip.ledger[1].date,"2026-12-20");
  assert.equal(row.state.trip.repayInfo,"SECRET");
});

test("expense edits and deletion require approval and expose no old ledger values to the app key", async t => {
  const f=await setup(t);
  const {body:{key}}=await tripKey(f,[extra],["expenses:write"]);
  await f.db.query("update trip_documents set state=jsonb_set(state,'{trip,ledger}',$2::jsonb) where trip_id=$1",
    [extra,JSON.stringify([{id:"exp-fixture",name:"private-name",day:1,category:"餐飲",cost:460,notes:"private-note"},
      {id:"exp-other",amount:555}])]);
  const route="trips/"+extra+"/expenses/edits/preview";
  const edit=await v(f,route,key,{revision:7,expenseId:"exp-fixture",action:"update",fields:{amount:500,notes:"新備註"}});
  assert.equal(edit.statusCode,200);
  assert.doesNotMatch(JSON.stringify(edit.body),/private-|460/);
  const review=await manage(f,"A",{action:"review",previewId:edit.body.previewId});
  assert.equal(review.body.preview.expense.before.amount,460);
  const editCommit={previewId:edit.body.previewId,idempotencyKey:randomUUID()};
  assert.equal((await v(f,"expenses/commit",key,editCommit)).statusCode,409);
  assert.equal((await manage(f,"A",{action:"approve",previewId:edit.body.previewId,digest:edit.body.digest})).statusCode,200);
  assert.equal((await v(f,"expenses/commit",key,editCommit)).body.revision,8);
  assert.equal((await state(f)).state.trip.ledger[0].cost,500);
  assert.equal((await state(f)).state.trip.ledger[0].notes,"新備註");
  const stale=await v(f,route,key,{revision:7,expenseId:"exp-fixture",action:"delete"});
  assert.equal(stale.statusCode,409);
  const removal=await v(f,route,key,{revision:8,expenseId:"exp-fixture",action:"delete"});
  assert.equal(removal.statusCode,200);
  assert.equal((await state(f)).state.trip.ledger.length,2);
  assert.equal((await manage(f,"A",{action:"approve",previewId:removal.body.previewId,digest:removal.body.digest})).statusCode,200);
  const commit={previewId:removal.body.previewId,idempotencyKey:randomUUID()};
  const result=await v(f,"expenses/commit",key,commit);
  assert.equal(result.body.revision,9);
  assert.deepEqual((await v(f,"expenses/commit",key,commit)).body,result.body);
  assert.deepEqual((await state(f)).state.trip.ledger,[{id:"exp-other",amount:555}]);
});
