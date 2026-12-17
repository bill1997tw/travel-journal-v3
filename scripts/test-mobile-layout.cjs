// Offline layout regression: requires playwright-core and Chrome.
const assert = require("node:assert/strict");
const { chromium } = require(process.env.VOYAGE_PLAYWRIGHT || "playwright-core");

async function main() {
  const origin = "https://voyage-layout.invalid";
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const [width, height] of [[320, 568], [390, 844], [430, 932], [1280, 800]]) {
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
      const pageFits = async () => {
        const size = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
        const overflowing = size[0] <= size[1] ? [] : await page.evaluate(() =>
          [...document.querySelectorAll("main *, header, .mobile-floating-dock")]
            .filter(el => el.getBoundingClientRect().right > innerWidth && el.getClientRects().length)
            .slice(0, 15).map(el => `${el.tagName}.${el.className}#${el.id}`));
        assert.ok(size[0] <= size[1], `page overflow at ${width}px: ${size.join("/")} ${overflowing.join(", ")}`);
      };
      await pageFits();
      if (width <= 430) {
        await page.locator("#dashboard-empty-add-trip").click();
        await page.locator("#trip-modal-cancel").click();
        assert.equal(await page.locator("body").getAttribute("data-current-view"), "dashboard");
        await page.locator("#dashboard-empty-import-trip").click({ timeout: 1500 });
        await page.locator("#trip-modal-close").click();
        assert.equal(await page.locator("body").getAttribute("data-current-view"), "dashboard");
        assert.equal(await page.locator(".trip-card").count(), 0);
        await page.evaluate(() => switchView("trips"));
        await page.locator("#trips-import-btn").click({timeout:1500});
        await page.locator("#trip-modal-cancel").click();
        assert.equal(await page.locator("body").getAttribute("data-current-view"), "trips");
        await page.evaluate(() => switchView("dashboard"));
        for (const target of ["timeline", "alt-spots", "expenses", "vouchers", "settings"]) {
          const action = page.locator(`.mobile-dock-btn[data-target="${target}"]`);
          const box = await action.boundingBox();
          assert.ok(box, target);
          await page.mouse.click(box.x + box.width/2, box.y + box.height/2);
          assert.equal(await action.getAttribute("aria-disabled"), "true");
          assert.match(await page.locator(".toast").textContent(), /請先選擇或建立旅程/);
          assert.equal(await page.locator("body").getAttribute("data-current-view"), "dashboard");
        }
        await page.locator(".mobile-dock-btn[data-target=rate]").click();
        await page.locator(".exchange-row-btn").first().click();
        assert.equal(await page.locator("#exchange-rate-modal").isVisible(), true);
        assert.equal(await page.locator("#expense-modal").isVisible(), false);
        await page.evaluate(() => toggleExchangeRateModal());
        await page.locator("#dashboard-empty-import-trip").click();
        await page.locator("#t-title").fill("QA synthetic trip");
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
        assert.match(await page.locator(".toast").textContent(), /匯入成功/);
        await page.locator("#iti-import-btn").click();
        await page.locator("#importer-json-textarea").fill("保留尚未送出的草稿");
        await page.locator("#importer-template-btn").click();
        assert.equal(await page.locator("#importer-json-textarea").inputValue(), "保留尚未送出的草稿");
        await page.locator("#importer-modal-cancel").click();
        assert.equal(await page.locator("body").getAttribute("data-current-view"), "workspace");
        await page.locator(".mobile-dock-btn[data-target=rate]").click();
        const sourceAmount = page.locator("#modal-rate-amount-input");
        await sourceAmount.fill("1234");
        for (const button of ["#expense-modal-cancel", "#expense-modal-close"]) {
          await page.locator(".exchange-row-btn").first().click();
          await page.locator(button).click();
          assert.equal(await page.locator("#exchange-rate-modal").isVisible(), true);
          assert.equal(await sourceAmount.inputValue(), "1234");
        }
        await page.evaluate(() => toggleExchangeRateModal());
        await page.evaluate(() => {
          const trip = trips.find(item => item.id === activeTripId);
          trip._cloud = { tripId: "qa-viewer-fixture" };
          const original = window.voyageAccountCloud;
          window.voyageAccountCloud = { ...original, getRoleForTrip: () => "viewer" };
          try {
            document.getElementById("iti-import-btn").click();
          } finally {
            window.voyageAccountCloud = original;
            delete trip._cloud;
          }
        });
        assert.equal(await page.locator("#itinerary-importer-modal").isVisible(), false);
        assert.match(await page.locator(".toast").textContent(), /唯讀，無法匯入/);
        await page.evaluate(() => switchView("dashboard"));
        console.log(`${width}×${height}: import, cancel and no-trip guidance passed`);
      }
      for (const view of ["favorites", "budget"]) {
        await page.evaluate(name => switchView(name), view);
        await pageFits();
      }
      if (width <= 430) {
        assert.equal(await page.locator("#exp-price").getAttribute("inputmode"),"decimal");
        const nav = await page.locator("header nav").evaluate(el => ({
          right: el.getBoundingClientRect().right, overflow: getComputedStyle(el).overflowX
        }));
        assert.ok(nav.right <= width && nav.overflow === "auto");
        await page.evaluate(() => switchView("trips"));
        await pageFits();
        assert.equal(await page.locator("#trips-add-btn").evaluate(el => getComputedStyle(el).position), "static");
        const clearance = await page.evaluate(() => ({
          padding: parseFloat(getComputedStyle(document.querySelector("main")).paddingBottom),
          dock: document.querySelector(".mobile-floating-dock").getBoundingClientRect().height
        }));
        assert.ok(clearance.dock > 0 && clearance.padding > clearance.dock);
        await page.evaluate(() => {
          const main = document.querySelector("main");
          main.style.minHeight = "180vh";
          const fixture = document.createElement("button");
          fixture.id = "layout-fixture-last-action";
          fixture.textContent = "最後一項";
          main.append(fixture);
          fixture.style.marginTop = "110vh";
          window.scrollTo({top: document.documentElement.scrollHeight, behavior: "instant"});
        });
        const lastActionFits = await page.evaluate(() => document.querySelector("#layout-fixture-last-action")
          .getBoundingClientRect().bottom < document.querySelector(".mobile-floating-dock").getBoundingClientRect().top);
        assert.ok(lastActionFits, "ending action is above dock");
      }
      for (const modal of ["trip-editor-modal", "schedule-modal", "alternative-modal", "expense-modal", "favorite-modal", "advance-modal", "voucher-modal"]) {
        const panel = page.locator(`#${modal} .modal-content`);
        await page.evaluate(id => document.getElementById(id).classList.add("active"), modal);
        await panel.waitFor({ state: "visible" });
        const layout = await panel.evaluate(el => {
          const {left, right} = el.getBoundingClientRect();
          return {left, right, width: el.clientWidth, scrollWidth: el.scrollWidth, grid: getComputedStyle(el.querySelector(".form-grid")).gridTemplateColumns };
        });
        assert.ok(layout.left >= -1 && layout.right <= width + 1, `${modal} bounds at ${width}: ${JSON.stringify(layout)}`);
        assert.ok(layout.scrollWidth <= layout.width + 1, `${modal} horizontal overflow at ${width}: ${JSON.stringify(layout)}`);
        if (width <= 430) assert.equal(layout.grid.trim().split(/\s+/).length, 1, modal);
        if (width === 1280 && modal === "trip-editor-modal") assert.equal(layout.grid.trim().split(/\s+/).length, 2);
        for (const action of [panel.getByRole("button", {name: "取消", exact: true}), panel.locator('button[type="submit"]').last()]) {
          await action.scrollIntoViewIfNeeded();
          const rect = await action.boundingBox();
          assert.ok(rect && rect.x >= 0 && rect.x + rect.width <= width && rect.y >= 0 && rect.y + rect.height <= height, `${modal} action at ${width}: ${JSON.stringify(rect)}`);
        }
        await page.evaluate(id => document.getElementById(id).classList.remove("active"), modal);
      }
      console.log(`${width}×${height}: dashboard, nav, dock, add button and seven dialogs passed`);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
