// Offline layout regression: requires playwright-core and Chrome.
const assert = require("node:assert/strict");
const { chromium } = require(process.env.VOYAGE_PLAYWRIGHT || "playwright-core");

async function main() {
  const origin = "https://voyage-layout.invalid";
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const [width, height] of [[320, 568], [360, 800], [390, 844], [430, 932], [1280, 800]]) {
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
      await page.locator("#t-duration").fill("1");
      await page.locator("#t-travelers-count").selectOption("1");
      await page.locator("#t-member-name-0").fill("QA");
      await page.locator('#trip-form button[type=submit]').click();
      await page.locator("#importer-template-btn").click();
      const sample = await page.locator("#importer-json-textarea").inputValue();
      assert.equal(JSON.parse(sample).days.length, 1);
      await page.locator("#importer-modal-submit").click();
      await page.locator("#itinerary-importer-modal").waitFor({state:"hidden"});
      const bounds = selector => page.locator(selector).first().boundingBox();
      const ref = await bounds("#ws-panel-itinerary");
      await page.locator(width <= 430 ? '.mobile-dock-btn[data-target=settings]' : '[data-ws-tab="checklists"]').click();
      const box = await bounds(".checklist-section-box");
      console.log(width, ref.width, box.width);
      const side = await bounds(".checklist-side-column");
      assert.ok(Math.abs(box.x-ref.x)<1 && Math.abs(side.x+side.width-ref.x-ref.width)<1);
      if (width <= 430) assert.ok(Math.abs(box.width-ref.width)<1 && side.y >= box.y+box.height);
      else assert.ok(side.x >= box.x+box.width && Math.abs(side.y-box.y)<1);
      const label = "確認北海道冬季列車預約資料與行李寄放時間" + "ABC123".repeat(8);
      await page.locator("#todo-new-name").fill(label);
      await page.locator("#todo-new-date").fill("出發前一天");
      await page.locator("#todo-add-btn").click();
      const check = page.locator(".checklist-simple-row").filter({hasText:label}).locator("input");
      await check.click();
      assert.ok(await check.isChecked());
      assert.ok((await check.boundingBox()).width >= 18);
      const overflow = await page.locator("#ws-panel-checklists, #ws-panel-checklists *").evaluateAll(els =>
        els.filter(el => el.clientWidth && el.tagName !== "INPUT" && el.scrollWidth > el.clientWidth+1).map(el=>el.className));
      assert.deepEqual(overflow, []);
      const last = page.locator("#wish-add-btn");
      await page.locator(".toast").waitFor({state:"detached"});
      if (width <= 430) {
        await check.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
        const top = page.locator("#mobile-back-to-top.is-visible");
        await top.waitFor({state:"visible"});
        const button = await top.boundingBox();
        const bar = await bounds(".workspace-back-bar");
        assert.ok(button.y + button.height <= bar.y + bar.height + 1);
        await top.click({trial:true,timeout:3000});
      }
      await page.evaluate(()=>window.scrollTo({top:document.body.scrollHeight,behavior:"instant"}));
      await last.click({trial:true,timeout:3000});
      const dock = width <= 430 ? await bounds(".mobile-floating-dock") : null;
      const end = await last.boundingBox();
      assert.ok(end.y+end.height <= (dock?.y ?? height), JSON.stringify({end,dock}));
      assert.ok((await bounds(".todo-text + span")).height < 30);
      if (process.env.VB_SHOTS) {
        await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));
        await page.screenshot({path:process.env.VB_SHOTS+"/"+width+".png", animations:"disabled"});
        await check.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
        await page.screenshot({path:process.env.VB_SHOTS+"/"+width+"-todo.png", animations:"disabled"});
        await last.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
        await page.screenshot({path:process.env.VB_SHOTS+"/"+width+"-end.png", animations:"disabled"});
      }
      await page.close();
    }
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode=1; });
