// End-to-end checks for the verify skill. Synthetic data only, one fresh browser context per check.
//   node e2e.cjs --target local|prod --base <origin> --out <dir>
// Each check prints one line: RESULT {"id","name","status","evidence","shot"}
// Exit code: 0 all PASS, 1 at least one FAIL, 2 BLOCKED (browser or site unavailable).
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const arg = name => {
  const i = process.argv.indexOf("--" + name);
  return i < 0 ? "" : process.argv[i + 1] || "";
};
const target = arg("target") || "local";
const base = new URL(arg("base")).origin;
const out = path.resolve(arg("out") || ".");
const local = target === "local";
const FAKE_TOKEN = "0".repeat(64); // shape of a share token, belongs to nothing
const PRIVATE_TITLE = "本機私人旅程不可外露";

const syntheticTrip = (title = "驗證用虛構旅程") => ({
  id: "verify-trip", title, date: "2026-12-21", duration: 1, location: "釜山",
  travelers: "1人", members: ["我"], image: "assets/paris_cafe.png", category: "其他",
  itinerary: { days: [{ dayNum: 1, items: [{ id: "s1", title: "海雲臺", time: "10:00", type: "sight" }] }] },
  alternativeSpots: { sights: [], restaurants: [] }
});

// Replaces the Supabase CDN bundle in local share checks, so no RPC leaves the machine.
function supabaseStub(shareResult) {
  window.supabase = { createClient: () => ({
    auth: {
      getSession: async () => ({ data: { session: null }, error: null }),
      getUser: async () => ({ data: { user: null }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } })
    },
    rpc: async name => name === "get_trip_by_guest_readonly_token"
      ? { data: shareResult, error: null } : { data: null, error: { message: "stub" } }
  }) };
}

let browser;
let failed = 0;

const DESKTOP = { viewport: { width: 1280, height: 850 } };
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };

// A page stuck in an endless script loop never answers, and every Playwright call on it just times out.
const responds = page => Promise.race([
  page.evaluate(() => true).catch(() => false),
  new Promise(resolve => setTimeout(resolve, 5000, false))
]);

async function check(id, name, run, { share, device = DESKTOP } = {}) {
  const context = await browser.newContext({ ...device, serviceWorkers: "block" });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  // Read-only guard. The page config points at the production backend even on localhost, so only
  // GETs to the site itself (and the CDN bundle for prod) get out. No API or backend call does.
  await page.route("**/*", route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.hostname === "cdn.jsdelivr.net") {
      if (local && share) return route.fulfill({
        contentType: "application/javascript", body: `(${supabaseStub})(${JSON.stringify(share)})`
      });
      return !local && request.method() === "GET" ? route.continue() : route.abort();
    }
    if (url.origin !== base) return route.abort();
    if (url.pathname === "/api/guest-share-content" && share) {
      return route.fulfill({ json: { guides: [], vouchers: [], diaryMedia: null } });
    }
    if (url.pathname.startsWith("/api/") || request.method() !== "GET") return route.abort();
    return route.continue();
  });
  const shot = path.join(out, `${target}-${id}.png`);
  let status = "PASS";
  let evidence;
  try {
    evidence = await run(page);
    assert.deepEqual(errors, [], "uncaught page errors");
  } catch (error) {
    status = "FAIL";
    failed++;
    evidence = String(error.message).replace(/\x1b\[\d+m/g, "").split("\n").filter(Boolean).slice(0, 3).join(" / ");
    if (errors.length) evidence += ` / pageerror: ${errors[0]}`;
  }
  if (await responds(page)) {
    await page.screenshot({ path: shot, animations: "disabled" }).catch(() => {});
    await context.close();
  } else {
    if (status === "PASS") failed++;
    status = "FAIL";
    evidence = "頁面停止回應（主執行緒卡住），無法截圖";
  }
  console.log("RESULT " + JSON.stringify({
    id: `${target}-${id}`, name, status, evidence, shot: fs.existsSync(shot) ? path.basename(shot) : ""
  }));
}

async function enterAsGuest(page) {
  const response = await page.goto(base + "/");
  assert.equal(response.status(), 200);
  await page.locator("#app-entry-guest-btn").click();
  await page.locator("#main-app-container").waitFor({ state: "visible" });
}

async function seedTrip(page) {
  await enterAsGuest(page);
  await page.evaluate(trip => {
    localStorage.setItem("voyage_trips", JSON.stringify([trip]));
    voyageApp.rehydrateAndRender();
  }, syntheticTrip());
}

async function openShare(page, token) {
  await page.addInitScript(trip => localStorage.setItem("voyage_trips", JSON.stringify([trip])),
    syntheticTrip(PRIVATE_TITLE));
  await page.goto(`${base}/?share=${token}`, { waitUntil: "commit" });
}

async function assertPrivateAppHidden(page) {
  assert.equal(await page.locator("#main-app-container").isVisible(), false, "private app is visible");
  assert.equal(await page.getByText(PRIVATE_TITLE).filter({ visible: true }).count(), 0, "private trip leaked");
}

async function main() {
  const { chromium } = require("playwright-core");
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const probe = await fetch(base + "/sw.js");
  if (!probe.ok) throw new Error(`site answered ${probe.status}`);

  const checks = [];
  const queue = (...args) => checks.push(() => check(...args));

  queue("home", "首頁載入", async page => {
    await enterAsGuest(page);
    assert.match(await page.title(), /小本本/);
    assert.equal(await page.locator("#view-dashboard").isVisible(), true);
    return "HTTP 200，訪客入口可進主畫面，無未捕捉錯誤";
  });

  queue("trips", "旅程列表", async page => {
    await seedTrip(page);
    await page.locator('.nav-link[data-view="trips"]').click();
    const card = page.locator("#view-trips .trip-card");
    await card.first().waitFor();
    assert.equal(await card.count(), 1);
    assert.match(await card.innerText(), /驗證用虛構旅程/);
    await card.click();
    await page.locator("#view-workspace").getByText("海雲臺").first().waitFor();
    return "虛構旅程 1 張卡片，點開後看得到 DAY 1 行程";
  });

  queue("budget", "費用預算頁", async page => {
    await seedTrip(page);
    await page.evaluate(() => { enterWorkspace("verify-trip"); switchWorkspaceTab("budget"); });
    await page.locator('[data-quick-expense="餐飲"]').click();
    await page.locator("#exp-price").fill("235");
    await page.locator(".expense-quick-save").click();
    await page.locator("#ws-panel-budget").getByText(/235/).filter({ visible: true }).first().waitFor();
    const ledger = await page.evaluate(() => JSON.parse(localStorage.getItem("voyage_trips"))[0].ledger);
    assert.deepEqual(ledger.map(item => [item.category, item.cost]), [["餐飲", 235]]);
    await page.locator('.nav-link[data-view="budget"]').click();
    const row = page.locator("#budget-table-body tr").filter({ hasText: "驗證用虛構旅程" });
    await row.waitFor();
    assert.match(await row.innerText(), /235/);
    return "新增餐飲 235，旅程內、帳本與預算總覽金額一致";
  });

  queue("theme", "主題切換", async page => {
    await enterAsGuest(page);
    const root = page.locator("html");
    const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const setDark = on => page.locator("#appearance-dark").setChecked(on);
    await page.locator("header [data-open-appearance]").click();
    await setDark(false);
    assert.equal(await root.getAttribute("data-theme"), "light");
    const light = await background();
    await page.locator('input[name="voyage-palette"][value="japan"]').check();
    await setDark(true);
    assert.equal(await root.getAttribute("data-theme"), "dark");
    await page.waitForFunction(before => getComputedStyle(document.body).backgroundColor !== before, light);
    await page.reload();
    await page.waitForFunction(() => document.documentElement.dataset.palette === "japan");
    await page.locator("#main-app-container").waitFor({ state: "visible" });
    await page.locator("#app-entry").waitFor({ state: "hidden" });
    assert.equal(await root.getAttribute("data-theme"), "dark", "theme lost after reload");
    assert.notEqual(await background(), light, "dark background lost after reload");
    return "明暗與日系色票生效，重新載入後保留";
  });

  // A malformed token is rejected in the browser, so this never queries the production backend.
  for (const [size, device] of [["phone", PHONE], ["desktop", DESKTOP]]) queue(`share-invalid-${size}`, `分享頁：無效連結（${size}）`, async page => {
    await openShare(page, "invalid");
    await page.locator("#guest-invalid-overlay").waitFor({ state: "visible" });
    await assertPrivateAppHidden(page);
    return `顯示「${(await page.locator("#guest-invalid-msg").innerText()).trim()}」，未露出本機旅程`;
  }, { device, share: { ok: false, error: "invalid_or_expired" } });

  if (local) {
    const trip = { ...syntheticTrip("虛構分享旅程"), dateRange: "2026-12-21" };
    for (const [size, device] of [["phone", PHONE], ["desktop", DESKTOP]]) queue(`share-fixture-${size}`, `分享頁：唯讀內容，假資料（${size}）`, async page => {
      await openShare(page, FAKE_TOKEN);
      const reader = page.locator(".guest-share-page");
      await reader.getByRole("heading", { name: "虛構分享旅程" }).waitFor();
      await reader.getByText("海雲臺").first().waitFor();
      assert.equal(await reader.locator("input, textarea, select, [contenteditable=true]").count(), 0);
      await assertPrivateAppHidden(page);
      return "攔截回應的假資料，標題與行程正確，沒有編輯欄位，未露出本機旅程";
    }, { device, share: { ok: true, trip, revision: 1 } });
  }

  // Contexts are isolated, so a few checks can share the browser at the same time.
  let next = 0;
  await Promise.all([1, 2, 3].map(async () => { while (next < checks.length) await checks[next++](); }));
}

main().catch(error => {
  console.log("BLOCKED " + String(error.message).split("\n")[0]);
  process.exitCode = 2;
}).finally(async () => {
  await browser?.close();
  if (!process.exitCode && failed) process.exitCode = 1;
});
