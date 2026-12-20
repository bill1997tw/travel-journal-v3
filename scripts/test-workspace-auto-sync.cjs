const fs = require("node:fs");
const assert = require("node:assert/strict");
const {chromium} = require("playwright-core");

async function main() {
  const browser = await chromium.launch({channel:"chrome"});
  const origin = "https://voyage-auto-sync-fixture.invalid";
  try {
    const page = await browser.newPage({viewport:{width:390,height:844},serviceWorkers:"block"});
    await page.route("**/*", route => {
      const url = new URL(route.request().url());
      const file = url.pathname.slice(1) || "index.html";
      if (url.origin !== origin || !/^[\w.-]+$/.test(file) || !fs.existsSync(file)) return route.abort();
      return route.fulfill({path:file});
    });
    await page.goto(origin);
    await page.locator("#app-entry-guest-btn").click();
    await page.addScriptTag({url:origin+"/account-cloud-import.js"});
    const fixture = fs.readFileSync("account-cloud.js","utf8").replace(/\}\)\(\);\s*$/, `
      window.startWorkspaceFixture = (cloudTrip, user, original) => {
        state.session = {user:{id:user}};
        const read = {select(){return this},eq(){return this},async single(){
          await new Promise(resolve => setTimeout(resolve,150));
          if(window.fixtureOffline) return {error:new Error("synthetic connection failure")};
          return {data:{state:{trip:{...original,title:window.fixtureCloudTitle}},
            revision:window.fixtureRevision,schema_version:1}};
        }};
        state.client = {from(){return read}};
        state.trips = [cloudTrip];
        mount();
        startForegroundSyncChecks();
      };
    })();`);
    await page.addScriptTag({content:fixture});
    await page.evaluate(() => {
      const user = "11111111-1111-4111-8111-111111111111";
      const cloudId = "test-auto-cloud-trip";
      localStorage.setItem("voyage_local_active_scope_v1","account:"+user);
      const local = {id:"local-shared",title:"本機第 2 版",date:"2026-12-20",duration:2,location:"QA",travelers:"QA",
        _cloud:{tripId:cloudId,revision:2},ledger:[],itinerary:{days:[]}};
      voyageApp.normalizeLocalTrip?.(local);
      local._cloud.savedFingerprint = VoyageCloudImport.fingerprintTrip(local);
      localStorage.setItem("voyage_trips",JSON.stringify([local,{...local,id:"other-trip",_cloud:null}]));
      voyageApp.rehydrateAndRender();
      window.fixtureCloudTitle = "旅伴更新第 40 版";
      window.fixtureRevision = 40;
      startWorkspaceFixture({id:cloudId,title:local.title,trip_members:[{user_id:user,role:"owner"}]},user,local);
      enterWorkspace(local.id);
    });
    const status = page.locator("#workspace-sync-message");
    await status.getByText("正在同步雲端…",{exact:true}).waitFor({timeout:2500});
    await status.getByText("已同步到雲端最新版",{exact:true}).waitFor();
    assert.equal(await page.locator("#ws-trip-title").innerText(),"旅伴更新第 40 版");
    await page.evaluate(() => {
      switchWorkspaceTab("checklists");
      window.fixtureCloudTitle = "BB 更新第 41 版";
      window.fixtureRevision = 41;
      window.dispatchEvent(new Event("focus"));
    });
    await page.waitForFunction(()=>activeWorkspaceTab==="checklists" && document.getElementById("ws-trip-title").textContent==="BB 更新第 41 版");
    await page.evaluate(() => {
      const current = JSON.parse(localStorage.getItem("voyage_trips"));
      current[0].title = "保留本機草稿";
      localStorage.setItem("voyage_trips",JSON.stringify(current));
      window.fixtureCloudTitle = "旅伴更新第 42 版";
      window.fixtureRevision = 42;
      window.dispatchEvent(new Event("focus"));
    });
    await page.getByRole("button",{name:"保留本機草稿，稍後處理"}).waitFor();
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("voyage_trips"))[0].title),"保留本機草稿");
    await page.getByRole("button",{name:"保留本機草稿，稍後處理"}).click();
    await page.evaluate(() => {window.fixtureOffline=true;window.dispatchEvent(new Event("focus"))});
    await status.getByText("讀不到雲端版本",{exact:false}).waitFor();
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("voyage_trips")).length),2);
    console.log("Workspace open, focus, clean refresh, conflict, failure and retention PASS");
  } finally { await browser.close(); }
}
main().catch(error=>{console.error(error);process.exitCode=1});
