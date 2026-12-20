const fs=require("node:fs");
const assert=require("node:assert/strict");
const {chromium}=require("playwright-core");

async function main() {
  const browser = await chromium.launch({channel:"chrome"});
  const origin = "https://voyage-sync-fixture.invalid";
  try {
    for (const mode of ["conflict","preview","still-full"]) {
      const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:"block"});
      await page.route("**/*", route => {
        const url=new URL(route.request().url());
        const file=url.pathname.slice(1)||"index.html";
        if(url.origin!==origin||!/^[\w.-]+$/.test(file)||!fs.existsSync(file))return route.abort();
        return route.fulfill({path:file});
      });
      await page.goto(origin);
      await page.locator("#app-entry-guest-btn").click();
      await page.locator("#main-app-container").waitFor({state:"visible"});
      await page.addScriptTag({url:origin+"/account-cloud-import.js"});
      const fixture=fs.readFileSync("account-cloud.js","utf8").replace(/\}\)\(\);\s*$/, `
        window.startSyncFixture = (mode, cloudTrip, local, remote, user) => {
          state.session={user:{id:user}};
          const documentQuery={select(){return this},eq(){return this},single(){return {data:remote}}};
          state.client={from(){return documentQuery}};
          state.trips=[cloudTrip];
          mount();
          ui.overlay.classList.add("is-open");
          ui.overlay.setAttribute("aria-hidden","false");
          if(mode!=="preview")return openConflictComparison(cloudTrip.id,local);
          return previewTrip(cloudTrip.id);
        };
      })();`);
      await page.addScriptTag({content:fixture});
      await page.evaluate(mode => {
        const user="11111111-1111-4111-8111-111111111111";
        localStorage.setItem("voyage_local_active_scope_v1","account:"+user);
        const cloudId="test-shared";
        const local={id:"local-shared",title:"本機草稿",date:"2026-12-20",duration:1,location:"QA",travelers:"QA",
          _cloud:{tripId:cloudId,revision:2},ledger:[],itinerary:{days:[]}};
        const cloud={id:cloudId,title:"雲端最新版",trip_members:[{user_id:user,role:"owner"}]};
        const document={state:{trip:{...local,title:"雲端最新版"}},revision:40,schema_version:1};
        const others=Array.from({length:3},(_,i)=>({...local,id:"similar-"+i,_cloud:undefined}));
        localStorage.setItem("voyage_trips",JSON.stringify([local,...others]));
        const old="voyage_cloud_backup_2026-12-19T00-00-00-000Z";
        localStorage.setItem(old,"[]");
        const set=Storage.prototype.setItem;
        Storage.prototype.setItem=function(key,value){
          if((mode==="still-full"&&key==="voyage_trips") ||
             (key.endsWith("-trip")&&(mode==="conflict"||this.getItem(old)))) {
            throw new DOMException("fixture storage full","QuotaExceededError");
          }
          return set.call(this,key,value);
        };
        if(mode!=="still-full")voyageApp.rehydrateAndRender();
        return startSyncFixture(mode,cloud,JSON.parse(localStorage.getItem("voyage_trips"))[0],document,user);
      },mode);
      await page.getByRole("button",{name:"使用雲端最新版",exact:true}).click();
      if(mode==="still-full"){
        await page.getByRole("alert").filter({hasText:"新版旅程仍放不進"}).waitFor();
        const rows=await page.evaluate(()=>JSON.parse(localStorage.getItem("voyage_trips")));
        assert.equal(rows.length,4);
        assert.equal(rows[0]._cloud.revision,2);
        console.log("hard storage limit preserves rev2 and shows the failing step PASS");
        await page.close();
        continue;
      }
      await page.waitForFunction(()=>JSON.parse(localStorage.getItem("voyage_trips"))[0]._cloud.revision===40);
      await page.waitForFunction(()=>activeTripId==="local-shared");
      const result=await page.evaluate(async mode=>{
        const original=JSON.parse(localStorage.getItem("voyage_trips"));
        const scope=localStorage.getItem("voyage_local_active_scope_v1");
        const archive = mode==="conflict"
          ? await VoyageCloudImport.findArchivedReplacement(localStorage,scope)
          : VoyageCloudImport.getLatestBackupReceipt(localStorage);
        if(archive)VoyageCloudImport.restoreImport(localStorage,archive);
        const restored=JSON.parse(localStorage.getItem("voyage_trips"));
        return {title:original[0].title,count:original.length,revision:restored[0]._cloud.revision,
          restored:restored[0].title,oldCache:localStorage.getItem("voyage_cloud_backup_2026-12-19T00-00-00-000Z")};
      },mode);
      assert.deepEqual(result,{title:"雲端最新版",count:4,revision:2,restored:"本機草稿",oldCache:null});
      console.log(mode,"rev2 -> rev40, opens workspace, retains four trips and restores draft PASS");
      await page.close();
    }
  } finally { await browser.close(); }
}
main().catch(error=>{console.error(error);process.exitCode=1});
