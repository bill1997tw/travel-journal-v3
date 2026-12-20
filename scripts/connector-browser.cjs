// No listener, live credentials or outbound calls. Native dialog + form + isolated SQL.
const {chromium}=require("playwright-core");
const {fixture,a,collectionA,extra}=require("./isolated-fixture.cjs");
const {randomUUID}=require("node:crypto");
const fs=require("node:fs");
const assert=require("node:assert/strict");

(async()=>{
  const browser=await chromium.launch({channel:"chrome",headless:true});
  try {
    const {request,db}=await fixture({v2Enabled:true});
    const trips=await fixture({v2Enabled:true,handlerOptions:{tripsEnabled:true}});
    await trips.db.query("insert into trip_documents(trip_id,state,revision) values($1,$2,3)",
      [extra,JSON.stringify({trip:{itinerary:{days:[{dayNum:1,items:[]}]}}})]);
    try {
      const v2=(route,key,body)=>request("",key,body,{url:"/api/v2/"+route});
      const button=fs.readFileSync("account-cloud.js","utf8").match(/<button [^>]*account-cloud-assistant[^>]*>[^<]+<\/button>/)[0];
      const style=["index.css","cloud-sync.css","mobile-viewport.css","assistant.css","favorites-v2.css"]
        .map(name=>fs.readFileSync(name,"utf8")).join("\n");
      for(const [width,height] of [[320,568],[390,844],[430,932],[1280,800]]){
        const page=await browser.newPage({viewport:{width,height},serviceWorkers:"block"});
        page.setDefaultTimeout(5000);
        page.on("dialog",dialog=>dialog.accept());
        const errors=[];
        page.on("pageerror",e=>errors.push(e.name));
        await page.route("**/*",async route=>{
          const req=route.request();
          if(req.url()==="https://voyage.example/") return route.fulfill({
            contentType:"text/html",body:'<!DOCTYPE html><meta charset="utf-8"><style>'+style+'</style>'+button
          });
          if(req.url()==="https://voyage.example/api/v2/management"){
            if(width!==390&&width!==430)return route.fulfill({status:503,json:{error:"DISABLED"}});
            const target=width===430?trips.request:request;
            const result=await target("",req.headers().authorization,req.postDataJSON(),{url:"/api/v2/management"});
            return route.fulfill({status:result.statusCode,json:result.body,headers:result.headers});
          }
          if(req.url()!=="https://voyage.example/api/v1/management") return route.abort();
          const result=await request("management",req.headers().authorization,req.postDataJSON());
          await route.fulfill({status:result.statusCode,json:result.body,headers:result.headers});
        });
        await page.goto("https://voyage.example/");
        await page.evaluate(({id,collectionA,extra})=>{
          window.getVoyageSupabaseClient=()=>({auth:{
            getSession:async()=>({data:{session:{user:{id},access_token:"A"}}}),
            onAuthStateChange:()=>{}
          },from:()=>({select:()=>({eq:()=>({order:async()=>({data:[{id:collectionA,name:"測試收藏"}]})}),
            is:()=>({order:async()=>({data:[{id:extra,title:"Chrome 行程"}]})})})})});
        },{id:a,collectionA,extra});
        await page.addScriptTag({path:"assistant.js"});
        await page.locator(".account-cloud-assistant").click();
        const panel=page.locator("dialog:modal");
        const readForm=panel.locator("form").filter({has:page.getByRole("button",{name:"建立唯讀金鑰"})});
        await readForm.waitFor();
        const fit=()=>panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1 && el.getBoundingClientRect().bottom<=innerHeight+1);
        assert.ok(await fit(),"form overflow");
        await readForm.locator("button").click();
        await panel.getByRole("alert").getByText("請至少勾選 1 趟旅程或私人收藏。").waitFor();
        await panel.locator("input[type=number]").fill("1");
        await panel.getByText(/Muse 釜山/).locator("input").check();
        await panel.getByText(/全部私人收藏/).locator("input").check();
        await readForm.locator("button").click();
        const secret=await panel.locator("textarea").inputValue();
        assert.equal((await request("trips",secret)).body.items.length,1);
        assert.equal((await request("favorites",secret)).body.items.length,width>390?3:2);
        assert.ok(await fit(),"one-time view overflow");
        await panel.locator("textarea+button").click();
        await panel.locator("article button").click();
        await panel.locator("article").first().getByText(/已撤銷/).waitFor();
        assert.equal((await request("favorites",secret)).statusCode,401);
        if(width===390){
          const write=panel.locator("section");
          await write.getByText("給 BB：先選收藏資料夾",{exact:false}).waitFor();
          await write.getByRole("combobox").selectOption(collectionA);
          await write.getByText("提出收藏新增／編輯").locator("input").check();
          await write.getByRole("button",{name:"建立 24 小時收藏金鑰"}).click();
          const key=await write.locator("textarea").inputValue();
          await write.getByRole("button",{name:"已安全保存，隱藏金鑰"}).click();
          const proposal=(await v2("favorites",key,{title:"Chrome 隔離 QA"})).body;
          const commit={previewId:proposal.previewId,idempotencyKey:randomUUID()};
          assert.equal((await v2("favorite-imports/commit",key,commit)).statusCode,409);
          await page.keyboard.press("Escape");
          await panel.waitFor({state:"detached"});
          await page.locator(".account-cloud-assistant").click();
          await write.getByRole("button",{name:"查看並批准"}).click();
          await write.getByText(/Chrome 隔離 QA/).waitFor();
          assert.ok(await fit(),"v2 preview overflow");
          await write.getByRole("button",{name:"批准這份預覽"}).click();
          await write.getByText(/已批准/).waitFor();
          assert.equal((await v2("favorite-imports/commit",key,commit)).statusCode,200);
          await write.getByRole("button",{name:"撤銷收藏金鑰"}).click();
          await write.getByText(/已撤銷/).waitFor();
          assert.equal((await v2("favorite-imports/commit",key,commit)).statusCode,401);
        }
        if(width===430){
          const t2=(route,key,body)=>trips.request("",key,body,{url:"/api/v2/"+route});
          const write=panel.locator("section");
          await write.getByText("Chrome 行程").locator("input").check();
          await write.getByText("提出行程新增／編輯／排序").locator("input").check();
          await write.getByRole("button",{name:"建立 24 小時行程金鑰"}).click();
          const key=await write.locator("textarea").inputValue();
          assert.ok(await fit(),"trip key overflow");
          await write.getByRole("button",{name:"已安全保存，隱藏金鑰"}).click();
          const proposal=(await t2("trips/"+extra+"/change-previews",key,{revision:3,
            operations:[{op:"addItem",day:1,item:{title:"Chrome 行程 QA 景點"}}]})).body;
          const commit={previewId:proposal.previewId,idempotencyKey:randomUUID()};
          await page.keyboard.press("Escape");
          await panel.waitFor({state:"detached"});
          await page.locator(".account-cloud-assistant").click();
          await write.getByRole("button",{name:"查看並批准"}).click();
          await write.getByText(/旅程：Chrome 行程/).waitFor();
          await write.getByRole("listitem").filter({hasText:"第 1 天新增「Chrome 行程 QA 景點」"}).waitFor();
          assert.ok(await fit(),"trip preview overflow");
          await write.getByRole("button",{name:"批准這份預覽"}).click();
          await write.getByText(/已批准/).waitFor();
          assert.deepEqual((await t2("trip-changes/commit",key,commit)).body,{trip:extra,revision:4});
        }
        await page.keyboard.press("Escape");
        await panel.waitFor({state:"detached"});
        assert.deepEqual(errors,[]);
        await page.close();
        console.log(width+"x"+height+" PASS");
      }
    } finally {await db.close();await trips.db.close()}
  } finally {await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
