const fs=require("node:fs");
const assert=require("node:assert/strict");
const {chromium}=require("playwright-core");
(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  const origin="https://voyage-daily-fixture.invalid";
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:"block"});
    await page.route("**/*",route=>{
      const url=new URL(route.request().url()),file=url.pathname.slice(1)||"index.html";
      if(url.origin!==origin||!(/^[\w.-]+$/.test(file)||/^assets\/[\w.-]+$/.test(file))||!fs.existsSync(file))return route.abort();
      return route.fulfill({path:file});
    });
    await page.goto(origin);
    await page.locator("#app-entry-guest-btn").click();
    await page.locator("#main-app-container").waitFor({state:"visible"});
    await page.evaluate(()=>{
      const trip={id:"qa-daily",title:"每日練習",date:"2026-12-21",duration:1,location:"釜山",
        travelers:"1人",members:["我"],image:"assets/paris_cafe.png",category:"其他",
        packingList:[{id:100,name:"泳衣",category:"海島",checked:true}],
        itinerary:{days:[{dayNum:1,items:[{id:"s1",title:"海雲臺",time:"10:00",type:"sight"}]}]},
        alternativeSpots:{sights:[{id:"a1",name:"海雲臺",rating:"",mapsUrl:"",address:"부산 해운대구"}],restaurants:[]}};
      localStorage.setItem("voyage_trips",JSON.stringify([trip]));
      voyageApp.rehydrateAndRender();
      enterWorkspace(trip.id);
    });
    const nav=page.locator("#ws-panel-itinerary .ws-time-card-map-btn").filter({hasText:"NAVER"}).first();
    const link=new URL(await nav.getAttribute("href"));
    assert.equal(link.host,"map.naver.com");
    assert.match(decodeURIComponent(link.pathname),/부산 해운대구/);
    console.log("Daily map renders a regional destination with the saved address PASS");
    await page.evaluate(() => switchWorkspaceTab("budget"));
    await page.locator('[data-quick-expense="餐飲"]').click();
    assert.equal(await page.locator("#exp-price").evaluate(input => input === document.activeElement), true);
    assert.equal(await page.locator("#exp-price").getAttribute("inputmode"), "decimal");
    await page.locator("#exp-price").fill("235");
    await page.locator(".expense-quick-save").click();
    const entry = await page.evaluate(() => JSON.parse(localStorage.getItem("voyage_trips"))[0].ledger[0]);
    assert.deepEqual([entry.name, entry.category, entry.cost], ["餐飲", "餐飲", 235]);
    console.log("Mobile quick expense saves through the existing ledger PASS");
    await page.evaluate(() => switchWorkspaceTab("checklists"));
    const island = page.getByRole("button", {name:"海島",exact:true});
    await island.click();
    await island.click();
    const packing = await page.evaluate(() => JSON.parse(localStorage.getItem("voyage_trips"))[0].packingList);
    assert.equal(packing.length, 5);
    assert.deepEqual(packing[0], {id:100,name:"泳衣",category:"海島",checked:true});
    assert(packing.slice(1).every(item => !item.checked));
    await page.locator("#packing-template-name").fill("我的海島行李");
    await page.getByRole("button", {name:"另存為範本"}).click();
    await page.reload();
    await page.locator("#main-app-container").waitFor({state:"visible"});
    await page.evaluate(() => {
      enterWorkspace("qa-daily");
      switchWorkspaceTab("checklists");
    });
    await page.getByRole("button", {name:"我的海島行李",exact:true}).waitFor();
    console.log("Packing presets merge without replacing checks and custom templates survive reload PASS");
    await page.evaluate(() => openTripEditorModal("qa-daily"));
    await page.locator("#t-image-file").evaluate(async input => {
      const canvas = document.createElement("canvas");
      canvas.width = 2600;
      canvas.height = 3900;
      const context = canvas.getContext("2d");
      context.fillStyle = "#f78546";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = "#39445b";
      context.fillRect(0, 1300, canvas.width, 1300);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg"));
      const transfer = new DataTransfer();
      transfer.items.add(new File([blob], "phone-photo.jpg", {type:"image/jpeg"}));
      input.files = transfer.files;
      input.dispatchEvent(new Event("change", {bubbles:true}));
    });
    await page.waitForFunction(() => document.querySelector("#t-cover-status")?.textContent.includes("KB"));
    const cover = await page.locator("#t-upload-preview").evaluate(async image => {
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1;
      const context = canvas.getContext("2d");
      context.drawImage(image, 0, 0, 1, 1);
      const blob = await (await fetch(image.src)).blob();
      return {size:blob.size, width:image.naturalWidth, height:image.naturalHeight, pixel:[...context.getImageData(0,0,1,1).data]};
    });
    assert.deepEqual([cover.width,cover.height], [1280,720]);
    assert(cover.size <= 240 * 1024);
    assert(cover.pixel[0] < 100 && cover.pixel[2] > 75);
    await page.getByRole("button", {name:"儲存旅程",exact:true}).click();
    await page.waitForFunction(() => JSON.parse(localStorage.getItem("voyage_trips"))[0].image.startsWith("data:image/jpeg"));
    console.log("Portrait phone cover is centered, compressed and persisted PASS");
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
