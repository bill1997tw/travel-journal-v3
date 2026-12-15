// No listener, live credentials or outbound calls. Native dialog + form + isolated SQL.
const {chromium}=require("playwright-core");
const {fixture,a}=require("./isolated-fixture.cjs");
const fs=require("node:fs");
const assert=require("node:assert/strict");

(async()=>{
  const browser=await chromium.launch({channel:"chrome",headless:true});
  try {
    const {request,db}=await fixture();
    try {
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
          if(req.url()!=="https://voyage.example/api/v1/management") return route.abort();
          const result=await request("management",req.headers().authorization,req.postDataJSON());
          await route.fulfill({status:result.statusCode,json:result.body,headers:result.headers});
        });
        await page.goto("https://voyage.example/");
        await page.evaluate(id=>{
          window.getVoyageSupabaseClient=()=>({auth:{
            getSession:async()=>({data:{session:{user:{id},access_token:"A"}}}),
            onAuthStateChange:()=>{}
          }});
        },a);
        await page.addScriptTag({path:"assistant.js"});
        await page.locator(".account-cloud-assistant").click();
        const panel=page.locator("dialog:modal");
        await panel.locator("form").waitFor();
        const fit=()=>panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1 && el.getBoundingClientRect().bottom<=innerHeight+1);
        assert.ok(await fit(),"form overflow");
        await panel.locator("form button").click();
        await panel.getByText("請先選擇旅程或收藏。").waitFor();
        await panel.locator("input[type=number]").fill("1");
        await panel.getByText(/Muse 釜山/).locator("input").check();
        await panel.getByText(/全部私人收藏/).locator("input").check();
        await panel.locator("form button").click();
        const secret=await panel.locator("textarea").inputValue();
        assert.equal((await request("trips",secret)).body.items.length,1);
        assert.equal((await request("favorites",secret)).body.items.length,2);
        assert.ok(await fit(),"one-time view overflow");
        await panel.locator("textarea+button").click();
        await panel.locator("article button").click();
        await panel.locator("article").first().getByText(/已撤銷/).waitFor();
        assert.equal((await request("favorites",secret)).statusCode,401);
        await page.keyboard.press("Escape");
        await panel.waitFor({state:"detached"});
        assert.deepEqual(errors,[]);
        await page.close();
        console.log(width+"x"+height+" PASS");
      }
    } finally {await db.close()}
  } finally {await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
