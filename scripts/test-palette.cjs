// Exercise the actual app and stylesheet without loading any external resources.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const fs = require("node:fs");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({ serviceWorkers: "block" });
    const origin = "https://palette.invalid";
    await page.route("**/*", route => {
      const url = new URL(route.request().url());
      const file = url.pathname.slice(1) || "index.html";
      if (url.origin !== origin || !/^[\w.-]+$/.test(file) || !fs.existsSync(file)) return route.abort();
      return route.fulfill({path:file});
    });
    await page.goto(origin);
    await page.locator("#app-entry-guest-btn").click();
    await page.locator("#main-app-container").waitFor({state:"visible"});
    const expected = {classic:"#794521",minimal:"#345672",mint:"#0E6E5A",japan:"#8C4355"};
    for (const mode of ["light","dark"]) {
      const result = await page.evaluate(({mode,names}) => {
        const root = document.documentElement;
        root.dataset.theme = mode;
        const read = () => ["--accent-color","--bg-primary","--accent-hover"].map(
          key => getComputedStyle(root).getPropertyValue(key).trim());
        const initial = read();
        const values = names.map(name => {
          window.VoyagePalette.preview(name);
          return read();
        });
        const invalid = window.VoyagePalette.preview("unknown");
        const current = root.dataset.palette;
        window.VoyagePalette.reset();
        return {initial,values,invalid,current,restored:read(),mode:root.dataset.theme};
      }, {mode,names:Object.keys(expected)});
      assert.equal(result.invalid,false);
      assert.equal(result.current,"japan");
      assert.equal(result.mode,mode);
      assert.deepEqual(result.initial,result.restored);
      assert.equal(new Set(result.values.map(row=>row[0])).size,4);
      if(mode==="light") assert.deepEqual(result.values.map(row=>row[0]),Object.values(expected));
      console.log(mode,"4 palettes and reset PASS");
    }
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
