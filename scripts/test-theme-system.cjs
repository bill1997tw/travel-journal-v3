// Theme acceptance with a disposable trip and read-only favorites fixture in Chrome.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require(process.env.VOYAGE_PLAYWRIGHT || "playwright-core");

function favoritesFixture() {
  const user = { id: "00000000-0000-4000-8000-000000000001" };
  const item = {
    id: "00000000-0000-4000-8000-000000000002", user_id: user.id,
    title: "小巷咖啡店", kind: "food", location: "東京・蔵前",
    notes: "旅行筆記", created_at: "2026-12-19T00:00:00Z",
    tags: ["咖啡"], personal_rating: 5
  };
  return {
    auth: { getSession: async () => ({ data: { session: { user } } }), onAuthStateChange() {} },
    from(table) {
      const result = Promise.resolve({ data: table === "favorite_items" ? [item] : [] });
      result.order = () => result;
      return { select: () => result };
    }
  };
}

async function main() {
  const origin = "https://voyage-layout.invalid";
  const shots = process.env.VB_SHOTS;
  if (shots) fs.mkdirSync(shots, { recursive: true });
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const width of [320, 360, 390, 430, 1280]) { const height = width < 400 ? 720 : 850;
      const page = await browser.newPage({ viewport: { width, height }, serviceWorkers: "block" });
      // Layout fixtures never contact the production backend (or any other external host).
      await page.route("**/*", route => {
        const u = new URL(route.request().url());
        if(u.origin===origin){
          const file=u.pathname==='/'?'index.html':u.pathname.slice(1);
          if (file === "account-favorites.js") {
            const source = fs.readFileSync(file, "utf8").replace(
              "function getClient() {",
              `function getClient() { return (${favoritesFixture.toString()})(); } function unusedRealClient() {`
            );
            return route.fulfill({ contentType: "application/javascript", body: source });
          }
          if(fs.existsSync(file)&&fs.statSync(file).isFile())return route.fulfill({path:file});
        }
        return route.abort();
      });
      await page.goto(origin);
      await page.addStyleTag({content:"*, *::before, *::after { transition: none !important; }"});
      await page.locator("#app-entry-guest-btn").click();
      await page.locator("#main-app-container").waitFor({state:"visible"});
      await page.evaluate(() => {
        document.querySelector("#app-entry").hidden = true;
        document.querySelector("#main-app-container").hidden = false;
        switchView("dashboard");
      });
      await page.locator("#dashboard-empty-import-trip").click();
      await page.locator("#t-title").fill("東京散步手帳");
      await page.locator("#t-location").fill("日本東京");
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
      await page.locator(".toast").waitFor({state:"detached"});
      const dialog = page.locator("#appearance-settings");
      const choices = ["classic", "minimal", "mint", "japan"];
      assert.equal(await page.locator("html").getAttribute("data-palette"), "classic");
      await page.evaluate(() => switchView("dashboard"));
      await page.locator("header [data-open-appearance]").click();
      const minTarget = async locator => {
        const size = await locator.boundingBox();
        assert.ok(size && size.width >= 44 && size.height >= 44);
      };
      const fits = async label => {
        const size = await page.evaluate(() => document.documentElement.scrollWidth);
        assert.ok(size <= width, width + "px " + label + " scrollWidth=" + size);
      };
      for (const label of await dialog.locator("label").all()) await minTarget(label);
      for (const mode of ["light","dark"]) {
        await page.evaluate(mode => {
          const checkbox = document.querySelector("#appearance-dark");
          if (checkbox.checked !== (mode === "dark")) checkbox.click();
        }, mode);
        for (const palette of choices) {
          await dialog.locator('input[name="voyage-palette"][value="' + palette + '"]').check();
          assert.equal(await page.locator("html").getAttribute("data-theme"),mode);
          await dialog.getByRole("button",{name:"完成"}).click();
          const result = await page.evaluate(() => {
            const root = getComputedStyle(document.documentElement);
            const context = document.createElement("canvas").getContext("2d",{willReadFrequently:true});
            const lum = color => {
              context.fillStyle = "#000";
              context.fillStyle = color;
              context.fillRect(0,0,1,1);
              const rgb = [...context.getImageData(0,0,1,1).data].slice(0,3).map(v=>v/255)
                .map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);
              return rgb[0]*0.2126 + rgb[1]*0.7152 + rgb[2]*0.0722;
            };
            const pairs = [["--primary-ink","--primary-button"]];
            for(const surface of ["--bg-primary","--bg-secondary","--bg-card","--badge-bg"]){
              for(const text of ["--text-primary","--text-secondary","--accent-color"])
                pairs.push([text,surface]);
            }
            const contrast = (first, second) => {
              const [a,b] = [first,second].map(lum);
              return (Math.max(a,b)+0.05)/(Math.min(a,b)+0.05);
            };
            const card = document.querySelector(".dashboard-favorites-entry");
            const background = getComputedStyle(card).backgroundColor;
            const cardPairs = ["strong","em","b","small"].map(tag =>
              ["收藏日記 "+tag, contrast(getComputedStyle(card.querySelector(tag)).color,background)]);
            return [...pairs.map(pair=>[pair,contrast(...pair.map(token=>root.getPropertyValue(token).trim()))]),...cardPairs];
          });
          for(const [pair, ratio] of result) assert.ok(ratio>=4.5, palette+" "+mode+" "+pair+" "+ratio);
          for (const view of ["dashboard","trips","favorites","budget"]) {
            await page.evaluate(view=>switchView(view), view);
            if (view === "favorites") {
              await page.locator("#view-favorites").getByText("小巷咖啡店",{exact:true}).waitFor();
              await minTarget(page.locator(".favorite-add-trip").first());
              assert.equal(await page.locator(".ticket-perforation").first().isVisible(), ["classic","mint"].includes(palette));
              if (palette==="classic" && mode==="light") {
                await page.locator(".favorite-add-trip").first().click();
                await page.locator(".favorite-add-trip").first().click();
                assert.equal(await page.locator("#favorite-trip-modal").isVisible(),false);
                const added=await page.evaluate(()=>trips[0].itinerary.days.find(day=>day.dayNum===1).items.filter(
                  item=>item.favoriteSnapshotId==="00000000-0000-4000-8000-000000000002"));
                assert.equal(added.length,1);
                assert.equal(added[0].title,"小巷咖啡店");
                assert.doesNotMatch(added[0].content,/旅行筆記/);
              }
            }
            await fits(view);
            if (shots && [390,1280].includes(width) && view!=="budget")
              await page.screenshot({path:path.join(shots,`${palette}-${mode}-${width}-${view}.png`),animations:"disabled"});
          }
          await page.evaluate(()=>enterWorkspace(trips[0].id));
          for(const tab of ["itinerary","guides","budget","vouchers","checklists","diary"]){
            await page.evaluate(tab=>switchWorkspaceTab(tab),tab);
            await fits(tab);
          }
          await page.evaluate(()=>{switchWorkspaceTab("itinerary");switchAltTab("restaurants")});
          await fits("alternatives");
          await page.evaluate(()=>{const modal=document.getElementById("exchange-rate-modal");modal.style.display="flex"});
          await fits("exchange");
          await page.evaluate(()=>{document.getElementById("exchange-rate-modal").style.display="none";switchView("dashboard")});
          await page.locator("header [data-open-appearance]").click();
        }
      }
      await dialog.getByRole("button",{name:"完成"}).click();
      await page.reload();
      await page.waitForFunction(()=>document.documentElement.dataset.palette==="japan");
      assert.equal(await page.locator("html").getAttribute("data-theme"),"dark");
      console.log(width,"8 palette/mode and page combinations PASS");
      await page.close();
    }
  } finally { await browser.close(); }
}
main().catch(error => {console.error(error);process.exitCode=1;});
