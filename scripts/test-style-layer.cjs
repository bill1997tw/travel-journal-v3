const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");

(async () => {
  const browser = await chromium.launch({channel:"chrome"});
  const origin = "https://voyage-style-fixture.invalid";
  try {
    for (const width of [320,390,430,1280]) {
      const page = await browser.newPage({viewport:{width,height:800},serviceWorkers:"block"});
      await page.route("**/*", route => {
        const url = new URL(route.request().url());
        const file = url.pathname.slice(1) || "index.html";
        if(url.origin!==origin || !/^[\w.-]+$/.test(file) || !fs.existsSync(file)) return route.abort();
        return route.fulfill({path:file});
      });
      await page.goto(origin);
      await page.locator("#app-entry-guest-btn").click();
      const open = () => page.locator("header [data-open-appearance]").click();
      const dialog = page.locator("#appearance-settings");
      await open();
      assert.equal(await page.locator("html").getAttribute("data-travel-style"),"classic");
      for (const palette of ["classic","minimal","mint","japan"]) {
        await dialog.locator('input[name="voyage-palette"][value="'+palette+'"]').check();
        for (const style of ["classic","pixel","journal","europe"]) {
          const radio = dialog.locator('input[name="voyage-style"][value="'+style+'"]');
          await radio.check();
          const r=await radio.locator("..").boundingBox();
          assert.ok(r.width>=44&&r.height>=44);
          const actual=await page.evaluate(()=>{
            const root=document.documentElement;
            const card=document.querySelector(".dashboard-favorites-entry");
            const css=getComputedStyle(card);
            const context=document.createElement("canvas").getContext("2d");
            const lum=color=>{
              context.fillStyle=color;context.fillRect(0,0,1,1);
              const [r,g,b]=[...context.getImageData(0,0,1,1).data].slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
              return .2126*r+.7152*g+.0722*b;
            };
            const contrast=[...card.querySelectorAll("strong,em,b")].map(el=>{
              const [a,b]=[lum(getComputedStyle(el).color),lum(css.backgroundColor)];
              return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
            });
            return {palette:root.dataset.palette,style:root.dataset.travelStyle,ratio:Math.min(...contrast),
              border:css.borderTopStyle,overflow:root.scrollWidth>innerWidth};
          });
          assert.equal(actual.palette,palette);
          assert.equal(actual.style,style);
          assert.equal(actual.border,({classic:"solid",pixel:"solid",journal:"dashed",europe:"double"})[style]);
          assert.equal(actual.overflow,false);
          assert.ok(actual.ratio>=4.5,JSON.stringify(actual));
        }
      }
      await dialog.getByRole("button",{name:"完成"}).click();
      if (process.env.VB_SHOTS) {
        for (const style of ["pixel","journal","europe"]) {
          await open();await dialog.locator('input[name="voyage-style"][value="'+style+'"]').check();
          await dialog.getByRole("button",{name:"完成"}).click();
          await page.screenshot({path:path.join(process.env.VB_SHOTS,width+"-"+style+".png"),animations:"disabled"});
        }
      }
      await page.reload();
      await page.waitForFunction(()=>document.documentElement.dataset.travelStyle==="europe");
      assert.equal(await page.locator("html").getAttribute("data-palette"),"japan");
      console.log(width,"all palettes and persisted style, contrast and 44px controls PASS");
      await page.close();
    }
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
