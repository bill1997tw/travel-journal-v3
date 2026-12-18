const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {JSDOM}=require("jsdom");
const {fixture,trip,a}=require("../scripts/isolated-fixture.cjs");
const source=file=>fs.readFileSync(path.resolve(__dirname,"..",file),"utf8");
async function until(callback){
  for(let i=0;i<100;i++){
    if(callback())return;
    await new Promise(resolve=>setTimeout(resolve,10));
  }
  assert.fail("Expected UI state not reached");
}
const session={user:{id:a},access_token:"A"};
const auth={getSession:async()=>({data:{session}}),onAuthStateChange:()=>{}};
test("favorite UI: legacy cloud rows, add, edit, remove, SQL constraints, connector readback and missing column",async t=>{
  const {db,request}=await fixture();
  t.after(()=>db.close());
  const dom=new JSDOM(source("index.html"),{runScripts:"outside-only",url:"https://voyage.example"});
  const w=dom.window,d=w.document;
  t.after(()=>w.close());
  let missing=false, rows=[], last;
  w.getVoyageSupabaseClient=()=>({auth,from:table=>({
    select(fields){
      this.fields=fields;
      return this;
    },
    order(){return this},
    eq(){return this},
    update(value){this.value=value;return this},
    insert(value){this.value=value;return this},
    then(resolve,reject){
      (async()=>{
        if (table==="favorite_collections") return {data:[]};
        if (this.value) {
          last=this.value;
          rows=[{...last,id:trip}];
          await db.query("update favorite_items set personal_rating=$1,title=$2 where id=$3 and user_id=$4",
            [last.personal_rating??null,last.title,trip,a]);
          return {};
        }
        if(missing && this.fields.includes("personal_rating")) return {error:{code:"42703",message:"personal_rating missing"}};
        return {data:rows};
      })().then(resolve,reject);
    }
  })});
  const key=(await request("management","Bearer A",{action:"create",trips:[],scopes:["favorites:read"],label:"Muse"})).body.key;
  const rating=async()=> (await request("favorites",key)).body.items.find(f=>f.id===trip).personal_rating;
  assert.equal(await rating(),null);
  await assert.rejects(db.query("update favorite_items set personal_rating=6"),/check constraint/);
  w.eval(source("account-favorites.js"));
  const $=id=>d.getElementById("favorite-"+id);
  await until(()=>$("status").textContent.includes("私人收藏只對"));
  const openEdit=()=>{d.querySelector("[data-favorite-more]").click();d.querySelector('#favorite-more-sheet [data-sheet-action="edit"]').click();};
  $("add-btn").click();
  const field=$("personal-rating");
  assert.deepEqual(Array.from(field.options,o=>o.value),["","1","2","3","4","5"]);
  assert.equal(field.value,"");
  $("title").value="釜山咖啡";
  for(const value of ["4","5",""]){
    if(value!=="4"){
      openEdit();
      assert.equal(field.value,String(last.personal_rating));
    }
    field.value=value;
    $("form").dispatchEvent(new w.Event("submit",{cancelable:true}));
    await until(()=>!$("modal").classList.contains("active") && !!d.querySelector("[data-favorite-more]"));
    assert.equal(await rating(),value?Number(value):null);
    assert.equal(d.querySelector(".favorite-card").textContent.includes("個人評分"),!!value);
  }
  // Another device updates the same persisted row while this tab is open.
  // Feed the same cloud-read boundary a fresh row, not this tab's saved form.
  const [changed]= (await db.query("update favorite_items set personal_rating=3 where id=$1 returning personal_rating",[trip])).rows;
  rows=[{...rows[0],...changed}];
  w.scrollTo=()=>{};
  w.setActiveNav=()=>{};
  w.refreshResponsiveShell=()=>{};
  w.renderDashboard=()=>{};
  w.eval("let currentPrimaryView, activeTripId;");
  const switchView=source("app.js").match(/^function switchView\(viewName\) \{[\s\S]*?^\}/m)[0];
  w.eval(switchView+"\nswitchView('dashboard');switchView('favorites');");
  await until(()=>d.querySelector(".favorite-card")?.textContent.includes("3/5"));
  assert.equal(await rating(),3);
  missing=true;
  await w.voyageFavorites.reload();
  openEdit();
  assert.equal(field.disabled,true);
  $("form").dispatchEvent(new w.Event("submit",{cancelable:true}));
  await until(()=>!$("modal").classList.contains("active"));
  assert.ok(!("personal_rating" in last));
});
test("management center creates once, hides, lists and revokes via authenticated user only",async t=>{
  const {db,request}=await fixture();
  t.after(()=>db.close());
  const w=new JSDOM('<button class="account-cloud-assistant"></button>',{runScripts:"outside-only"}).window;
  t.after(()=>w.close());
  const d=w.document;
  // jsdom does not implement the top layer. Native behavior is tested in Chrome.
  w.HTMLDialogElement.prototype.showModal ??= function(){this.open=true};
  w.HTMLDialogElement.prototype.close ??= function(){this.open=false;this.dispatchEvent(new w.Event("close"))};
  w.getVoyageSupabaseClient=()=>({auth});
  w.confirm=()=>true;
  w.fetch=async(url,opts)=>{
    assert.equal(opts.cache,"no-store");
    const r=await request("management",opts.headers.Authorization,opts.body&&JSON.parse(opts.body));
    return {ok:r.statusCode===200,status:r.statusCode,json:async()=>r.body};
  };
  w.eval(source("assistant.js"));
  d.querySelector("button").click();
  await until(()=>d.querySelector("form"));
  d.querySelector("form [type=checkbox]").click();
  d.querySelector("form button").click();
  await until(()=>d.querySelector("textarea"));
  const secret=d.querySelector("textarea").value;
  assert.equal((await request("trips",secret)).statusCode,200);
  d.querySelector("textarea+button").click();
  await until(()=>d.querySelector("article button"));
  assert.ok(!d.body.innerHTML.includes(secret) && !d.querySelector("textarea"));
  d.querySelector("article button").click();
  await until(()=>d.body.textContent.includes("已撤銷"));
  assert.equal((await request("trips",secret)).statusCode,401);
});
