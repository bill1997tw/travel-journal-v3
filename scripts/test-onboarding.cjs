const assert = require("node:assert/strict");
const fs = require("node:fs");
const {chromium} = require("playwright-core");

async function main() {
  const browser = await chromium.launch({channel:"chrome"});
  const origin = "https://voyage-onboarding.invalid";
  const previewId = "11111111-1111-4111-8111-111111111111";
  const tripId = "22222222-2222-4222-8222-222222222222";
  const page = await browser.newPage({viewport:{width:390,height:844},serviceWorkers:"block"});
  const actions = [];
  try {
    await page.route("**/*", route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      if (url.pathname === "/api/v1/management") return route.fulfill({json:{trips:[{id:tripId,title:"QA"}],keys:[],events:[]}});
      if (url.pathname === "/api/v2/management") {
        const body=route.request().postDataJSON();
        if(body) actions.push(body.action);
        const response=body?.action==="review"?{id:previewId,trip:tripId,digest:"opaque",preview:{title:"QA",revision:1,summary:["QA test"]}}
          :body?.action==="approve"?{approved:true}
          :{keys:[],tripsEnabled:true,pending:[{id:previewId,title:"QA",summary:["QA test"],expires_at:new Date().toISOString()}]};
        return route.fulfill({json:response});
      }
      const file=url.pathname.slice(1)||"index.html";
      if(!/^[\w.-]+$/.test(file)||!fs.existsSync(file))return route.abort();
      return route.fulfill({path:file});
    });
    await page.goto(origin);
    await page.locator("#app-entry-guest-btn").click();
    await page.evaluate(({tripId})=>{
      const session={access_token:"fixture",user:{id:"fixture"}};
      window.getVoyageSupabaseClient=()=>({
        auth:{getSession:async()=>({data:{session}}),onAuthStateChange(){}},
        from(table){return {select(){return this},eq(){return this},is(){return this},order(){
          return {data:table==="trips"?[{id:tripId,title:"QA"}]:[{id:tripId,name:"Fixture collection"}]};
        }}}
      });
      window.voyageAccountCloud={getSession:()=>session};
      const trigger=document.createElement("button");
      trigger.className="account-cloud-assistant";
      document.body.append(trigger);
      trigger.click();
      window.confirm=()=>true;
    },{tripId});
    const dialog=page.locator(".assistant-dialog");
    await dialog.getByText("待批准（1）").waitFor();
    const approvalOrder=await dialog.locator(".assistant-approval").evaluate(el=>
      Boolean(el.compareDocumentPosition(document.querySelector(".assistant-dialog form input[value='trips:read']")) & Node.DOCUMENT_POSITION_FOLLOWING));
    assert.ok(approvalOrder);
    await dialog.getByRole("button",{name:"查看並批准"}).click();
    await dialog.getByRole("button",{name:"批准這份預覽"}).click();
    await dialog.getByText("待批准（0）").waitFor();
    const tripForm=dialog.locator("form").filter({has:page.getByRole("button",{name:"建立 24 小時行程金鑰"})});
    await tripForm.locator("input[value='"+tripId+"']").check();
    await tripForm.locator("input[value='trips:read']").uncheck();
    await tripForm.getByRole("button",{name:"建立 24 小時行程金鑰"}).click();
    await tripForm.getByRole("alert").getByText("請至少勾選 1 項權限",{exact:false}).waitFor();
    assert.equal(await page.locator(":focus").inputValue(),"trips:read");
    assert.deepEqual(actions,["review","approve"]);
    await dialog.getByRole("button",{name:"關閉",exact:true}).click();
    await page.evaluate(()=>switchView("dashboard"));
    await page.locator("#dashboard-empty-add-trip").click();
    await page.getByRole("heading",{name:"建立第一趟旅程"}).waitFor();
    assert.equal(await page.locator("#t-duration").isVisible(),false);
    await page.locator("#t-title").fill("第一趟");
    await page.locator("#t-location").fill("台北");
    await page.locator("#t-date").fill("2026-12-20");
    await page.locator("#t-end-date").fill("2026-12-22");
    await page.getByRole("button",{name:"儲存旅程"}).click();
    await page.waitForFunction(()=>activeTripId&&trips[0].duration===3&&trips[0].members.length===1);
    console.log("Inline key validation, pending approval, first trip and day count PASS");
  } finally { await browser.close(); }
}
main().catch(error=>{console.error(error);process.exitCode=1});
