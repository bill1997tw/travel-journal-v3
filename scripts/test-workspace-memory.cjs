// Offline layout regression: requires playwright-core and Chrome.
const assert = require("node:assert/strict");
const { chromium } = require(process.env.VOYAGE_PLAYWRIGHT || "playwright-core");

async function main() {
  const origin = "https://voyage-layout.invalid";
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const width of [390, 1280]) { const height = 844;
      const page = await browser.newPage({ viewport: { width, height }, serviceWorkers: "block" });
      // Layout fixtures never contact the production backend (or any other external host).
      await page.route("**/*", route => {
        const u = new URL(route.request().url());
        if(u.origin===origin){
          const file=u.pathname==='/'?'index.html':u.pathname.slice(1);
          if(require('fs').existsSync(file)&&require('fs').statSync(file).isFile())return route.fulfill({path:file});
        }
        return route.abort();
      });
      await page.goto(origin);
      await page.locator("#app-entry-guest-btn").click();
      await page.locator("#main-app-container").waitFor({state:"visible"});
      await page.evaluate(() => {
        document.querySelector("#app-entry").hidden = true;
        document.querySelector("#main-app-container").hidden = false;
        switchView("dashboard");
      });
      await page.locator("#dashboard-empty-import-trip").click();
      await page.locator("#t-title").fill("北海道冬日散步");
      await page.locator("#t-location").fill("台灣");
      await page.locator("#t-date").fill("2026-12-17");
      await page.locator("#t-duration").fill("3");
      await page.locator("#t-travelers-count").selectOption("1");
      await page.locator("#t-member-name-0").fill("QA");
      await page.locator('#trip-form button[type=submit]').click();
      await page.locator("#importer-template-btn").click();
      const sample = await page.locator("#importer-json-textarea").inputValue();
      assert.equal(JSON.parse(sample).days.length, 1);
      await page.locator("#importer-modal-submit").click();
      await page.locator("#itinerary-importer-modal").waitFor({state:"hidden"});
      await page.evaluate(() => {
        trips[0].duration = 3;
        persistTrips();
        selectWorkspaceItineraryDay(3);
        switchWorkspaceTab("checklists");
      });
      await page.reload();
      await page.waitForFunction(()=>window.voyageApp && activeTripId);
      for (const target of ["dashboard","favorites"]) {
        await page.evaluate(view => {
          switchView(view);
          document.querySelector('nav [data-view="trips"]').click();
        }, target);
        assert.deepEqual(await page.evaluate(()=>[activeWorkspaceTab,activeItineraryDay]),["checklists",3]);
      }
      await page.evaluate(()=>document.querySelector("#workspace-back-btn").click());
      await page.reload();
      await page.locator("#main-app-container").waitFor({state:"visible"});
      assert.equal(await page.evaluate(()=>activeTripId), null);
      const result = await page.evaluate(() => {
        const vault = VoyageLocalAccountVault;
        const a = vault.accountScope("a".repeat(32)), b = vault.accountScope("b".repeat(32));
        const shared = JSON.stringify(trips);
        const id = trips[0].id;
        const change = (scope, rows) => {
          vault.switchScope(localStorage,scope);
          if (rows) localStorage.setItem("voyage_trips",rows);
          voyageApp.rehydrateAndRender();
        };
        change("guest",shared);
        enterWorkspace(id);
        change(a,shared);
        enterWorkspace(id);
        selectWorkspaceItineraryDay(3);
        switchWorkspaceTab("checklists");
        const input = document.querySelector("#todo-new-name");
        input.value = "A draft";
        const importer = document.querySelector("#itinerary-importer-modal");
        const json = document.querySelector("#importer-json-textarea");
        document.querySelector("#iti-import-btn").click();
        json.value = "private draft";
        voyageApp.rehydrateAndRender();
        const same = [activeWorkspaceTab,activeItineraryDay,input.value,json.value];
        change(b,shared);
        const other = [activeTripId,input.value,json.value,importer.classList.contains("active")];
        enterWorkspace(id);
        selectWorkspaceItineraryDay(2);
        switchWorkspaceTab("budget");
        change(a);
        const back = [activeWorkspaceTab,activeItineraryDay,input.value,json.value];
        document.querySelector("#importer-modal-close").click();
        change("guest");
        const guest = [activeTripId === id, activeWorkspaceTab];
        change(b);
        const second = [activeWorkspaceTab,activeItineraryDay];
        trips[0]._cloud = {tripId:"shared-cloud"};
        switchView("trips");
        const unverified = restoreWorkspaceState();
        voyageApp.workspaceAccessUpdated?.(b, ["shared-cloud"]);
        const allowed = activeTripId === id;
        voyageApp.workspaceAccessUpdated?.(b, []);
        const revoked = [activeTripId,restoreWorkspaceState()];
        delete trips[0]._cloud;
        enterWorkspace(id);
        change(b,"[]");
        return {same,other,back,guest,second,unverified,allowed,revoked,removed:activeTripId,restored:restoreWorkspaceState()};
      });
      assert.deepEqual(result, {same:["checklists",3,"A draft","private draft"],other:[null,"","",false],
        back:["checklists",3,"A draft","private draft"],guest:[true,"itinerary"],second:["budget",2],
        unverified:false,allowed:true,revoked:[null,false],removed:null,restored:false});
      console.log(width,"account, guest, draft and access removal PASS");
      await page.close();
    }
  } finally { await browser.close(); }
}
main().catch(error => {console.error(error);process.exitCode=1;});
