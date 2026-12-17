// No listener, live credentials or outbound calls. Native dialog + form + isolated SQL.
const {chromium}=require("playwright-core");
const {fixture,a,collectionA}=require("./isolated-fixture.cjs");
const {randomUUID}=require("node:crypto");
const fs=require("node:fs");
const assert=require("node:assert/strict");

(async()=>{
  const browser=await chromium.launch({channel:"chrome",headless:true});
  try {
    const {request,db}=await fixture({v2Enabled:true});
    try {
      const v2=(route,key,body)=>request("",key,body,{url:"/api/v2/"+route});
      const button=fs.readFileSync("account-cloud.js","utf8").match(/<button [^>]*account-cloud-assistant[^>]*>[^<]+<\/button>/)[0];
      const style=["index.css","cloud-sync.css","mobile-viewport.css","assistant.css"]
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
            if(width!==390)return route.fulfill({status:503,json:{error:"DISABLED"}});
            const result=await v2("management",req.headers().authorization,req.postDataJSON());
            return route.fulfill({status:result.statusCode,json:result.body,headers:result.headers});
          }
          if(req.url()!=="https://voyage.example/api/v1/management") return route.abort();
          const result=await request("management",req.headers().authorization,req.postDataJSON());
          await route.fulfill({status:result.statusCode,json:result.body,headers:result.headers});
        });
        await page.goto("https://voyage.example/");
        await page.evaluate(({id,collectionA})=>{
          window.getVoyageSupabaseClient=()=>({auth:{
            getSession:async()=>({data:{session:{user:{id},access_token:"A"}}}),
            onAuthStateChange:()=>{}
          },from:()=>({select:()=>({eq:()=>({order:async()=>({data:[{id:collectionA,name:"測試收藏"}]})})})})});
        },{id:a,collectionA});
        await page.addScriptTag({path:"assistant.js"});
        await page.locator(".account-cloud-assistant").click();
        const panel=page.locator("dialog:modal");
        const readForm=panel.locator("form").first();
        await readForm.waitFor();
        const fit=()=>panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1 && el.getBoundingClientRect().bottom<=innerHeight+1);
        assert.ok(await fit(),"form overflow");
        await readForm.locator("button").click();
        await panel.getByText("請先選擇旅程或收藏。").waitFor();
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
          await write.getByRole("combobox").selectOption(collectionA);
          await write.getByText("提出收藏新增／編輯").locator("input").check();
          await write.getByRole("button",{name:"建立 24 小時收藏金鑰"}).click();
          const key=await write.locator("textarea").inputValue();
          await write.getByRole("button",{name:"已安全保存，隱藏金鑰"}).click();
          const proposal=(await v2("favorites",key,{title:"Chrome 隔離 QA"})).body;
          const commit={previewId:proposal.previewId,idempotencyKey:randomUUID()};
          assert.equal((await v2("favorite-imports/commit",key,commit)).statusCode,409);
          await write.getByRole("textbox",{name:"助理提供的預覽編號"}).fill(proposal.previewId);
          await write.getByRole("button",{name:"查看待審核內容"}).click();
          await write.getByText(/Chrome 隔離 QA/).waitFor();
          assert.ok(await fit(),"v2 preview overflow");
          await write.getByRole("button",{name:"批准這份預覽"}).click();
          await write.getByText(/已批准/).waitFor();
          assert.equal((await v2("favorite-imports/commit",key,commit)).statusCode,200);
          await write.getByRole("button",{name:"撤銷收藏金鑰"}).click();
          await write.getByText(/已撤銷/).waitFor();
          assert.equal((await v2("favorite-imports/commit",key,commit)).statusCode,401);
        }
        await page.keyboard.press("Escape");
        await panel.waitFor({state:"detached"});
        assert.deepEqual(errors,[]);
        await page.close();
        console.log(width+"x"+height+" PASS");
      }
    } finally {await db.close()}
  } finally {await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
