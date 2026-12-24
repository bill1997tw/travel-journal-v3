// Wide-screen regression: guest share pages and inline time editing must stay responsive.
// Local files and synthetic data only; every other request is aborted.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright-core");

const origin = "https://voyage-desktop-share.invalid";
const trip = {
  id: "qa-share", title: "虛構分享旅程", date: "2026-12-21", duration: 1, location: "釜山",
  travelers: "1人", members: ["我"], image: "assets/paris_cafe.png", category: "其他",
  itinerary: { days: [{ dayNum: 1, items: [{ id: "s1", title: "海雲臺", time: "10:00", type: "sight" }] }] },
  alternativeSpots: { sights: [], restaurants: [] }
};

function supabaseStub(result) {
  window.supabase = { createClient: () => ({
    auth: {
      getSession: async () => ({ data: { session: null } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } })
    },
    rpc: async () => ({ data: result, error: null })
  }) };
}

// A looping page never answers, so bound every question instead of waiting on it.
async function assertResponsive(page, label) {
  const answered = await Promise.race([
    page.evaluate(() => new Promise(resolve => setTimeout(() => resolve(true), 100))),
    new Promise(resolve => setTimeout(resolve, 5000, false))
  ]);
  assert.ok(answered, `${label}: page stopped responding`);
}

async function open(browser, width, height, path, share) {
  const page = await browser.newPage({ viewport: { width, height }, serviceWorkers: "block" });
  page.setDefaultTimeout(8000);
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (share && url.hostname === "cdn.jsdelivr.net") return route.fulfill({
      contentType: "application/javascript", body: `(${supabaseStub})(${JSON.stringify(share)})`
    });
    if (url.origin !== origin) return route.abort();
    if (url.pathname === "/api/guest-share-content") return route.fulfill({ json: { guides: [], vouchers: [] } });
    const file = url.pathname.slice(1) || "index.html";
    return /^(assets\/)?[\w.-]+$/.test(file) && fs.existsSync(file) ? route.fulfill({ path: file }) : route.abort();
  });
  await page.goto(origin + path, { waitUntil: "commit" });
  return page;
}

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const token = "0".repeat(64);
    const shares = [[768, 1024], [769, 1024], [820, 1180], [1280, 800]].map(async ([width, height]) => {
      const valid = await open(browser, width, height, `/?share=${token}`, { ok: true, trip, revision: 1 });
      await new Promise(resolve => setTimeout(resolve, 1000));
      await assertResponsive(valid, `${width}px share`);
      await valid.locator(".guest-share-page").getByText("海雲臺").first().waitFor();
      const invalid = await open(browser, width, height, `/?share=${token}`, { ok: false, error: "invalid_or_expired" });
      await new Promise(resolve => setTimeout(resolve, 1000));
      await assertResponsive(invalid, `${width}px invalid share`);
      await invalid.locator("#guest-invalid-overlay").waitFor({ state: "visible" });
      console.log(`${width}×${height} valid and invalid share stay responsive PASS`);
    });
    const editing = (async () => {
      const page = await open(browser, 1280, 800, "/");
      await page.locator("#app-entry-guest-btn").click();
      await page.locator("#main-app-container").waitFor({ state: "visible" });
      await page.evaluate(value => {
        localStorage.setItem("voyage_trips", JSON.stringify([value]));
        voyageApp.rehydrateAndRender();
        enterWorkspace(value.id);
      }, trip);
      await page.locator("#ws-panel-itinerary [class*=time]").filter({ hasText: "10:00" }).first()
        .click({ noWaitAfter: true }).catch(() => {});
      await assertResponsive(page, "desktop inline time editing");
      await page.locator(".inline-time-editor:not([hidden])").waitFor();
      console.log("Desktop inline time editor opens and stays responsive PASS");
    })();
    await Promise.all([...shares, editing]);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
