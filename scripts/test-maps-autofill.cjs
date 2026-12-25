// Pasting a Google Maps link into the itinerary and alternative forms, with a mocked lookup endpoint.
const fs=require("node:fs");
const assert=require("node:assert/strict");
const {chromium}=require("playwright-core");
const ZOO="https://www.google.com/maps/place/%E8%87%BA%E5%8C%97%E5%B8%82%E7%AB%8B%E5%8B%95%E7%89%A9%E5%9C%92/@25.07,121.43,12z/data=!8m2!3d24.9985635!4d121.5809857";
const place=extra=>({ok:true,reason:"",name:"",address:"",addressSource:"",lat:null,lng:null,approximate:false,resolvedUrl:"",...extra});
const answers={
  zoo:place({name:"臺北市立動物園",address:"臺北市文山區新光路二段30號",addressSource:"osm",lat:24.9985635,lng:121.5809857,resolvedUrl:ZOO}),
  tea:place({name:"龜記茗品 公館店",address:"臺北市中正區汀州路三段174-1號",addressSource:"link",resolvedUrl:"https://maps.google.com/?q=x&ftid=1"}),
  bare:place({name:"無名小店",resolvedUrl:"https://www.google.com/maps/place/x/"}),
  retry:place({name:"重試小館",address:"臺北市大同區南京西路25巷18-6號",addressSource:"link"}),
  dead:{ok:false,reason:"short_link_dead"}
};
(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  const origin="https://voyage-maps-fixture.invalid";
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:"block"});
    page.setDefaultTimeout(8000);
    const errors=[];page.on("pageerror",error=>errors.push(error.message));
    const lookups=[];let offline=false,delay=0;
    await page.route("**/*",async route=>{
      const url=new URL(route.request().url()),file=url.pathname.slice(1)||"index.html";
      if(url.origin===origin&&url.pathname==="/api/google-maps-place"){
        const link=url.searchParams.get("url");lookups.push(link);
        if(offline)return route.abort();
        const wait=delay;delay=0;
        if(wait)await new Promise(resolve=>setTimeout(resolve,wait));
        return route.fulfill({json:answers[link===ZOO?"zoo":link.split("/").pop()]}).catch(()=>{});
      }
      if(url.origin!==origin||!(/^[\w.-]+$/.test(file)||/^assets\/[\w.-]+$/.test(file))||!fs.existsSync(file))return route.abort();
      return route.fulfill({path:file});
    });
    await page.goto(origin);
    await page.locator("#app-entry-guest-btn").click();
    await page.locator("#main-app-container").waitFor({state:"visible"});
    await page.evaluate(()=>{
      localStorage.setItem("voyage_known_places",JSON.stringify([
        {typeGroup:"",name:"",subtype:"",lookupName:"",mapsUrl:"https://maps.app.goo.gl/retry",address:"Reston, Virginia"}]));
      localStorage.setItem("voyage_trips",JSON.stringify([{id:"qa-maps",title:"地圖練習",date:"2026-12-25",duration:1,location:"台北",
        travelers:"1人",members:["我"],image:"assets/paris_cafe.png",category:"其他",
        itinerary:{days:[{dayNum:1,items:[]}]},alternativeSpots:{sights:[],restaurants:[]}}]));
    });
    await page.reload();
    await page.locator("#main-app-container").waitFor({state:"visible"});
    await page.evaluate(()=>enterWorkspace("qa-maps"));

    const form=async(open,ids)=>{
      await page.evaluate(open);
      const [link,name,address,status]=ids.map(id=>page.locator("#"+id));
      return {link,name,address,status,
        paste:async id=>{await link.fill(id.startsWith("http")?id:"https://maps.app.goo.gl/"+id);},
        settled:async state=>{await page.waitForFunction(([id,state])=>document.getElementById(id).dataset.state===state,[ids[3],state]);
          return status.textContent();},
        values:async()=>[await name.inputValue(),await address.inputValue()]};
    };
    const schedule=()=>form(()=>openScheduleModal(),["s-maps-url","s-title","s-address","s-maps-status"]);
    const sight=()=>form(()=>openAlternativeModal("sights"),["a-mapsurl","a-name","a-address","a-maps-status"]);

    let f=await schedule();
    assert.equal(await f.status.textContent(),"");
    delay=300;
    await f.paste("zoo");
    assert.match(await f.settled("loading"),/正在讀取/);
    assert.match(await f.settled("success"),/已帶入名稱和地址.*OpenStreetMap/);
    assert.deepEqual(await f.values(),["臺北市立動物園","臺北市文山區新光路二段30號"]);
    assert.equal(await f.link.inputValue(),ZOO,"the short link is stored expanded so its pin survives");
    const before=lookups.length;
    await f.link.blur();await page.waitForTimeout(600);
    assert.equal(lookups.length,before,"leaving the field does not look the same link up again");
    console.log("Paste fills name and address with visible progress PASS");

    await f.paste("tea");
    await page.waitForFunction(()=>document.getElementById("s-title").value.startsWith("龜記"));
    assert.deepEqual(await f.values(),["龜記茗品 公館店","臺北市中正區汀州路三段174-1號"]);
    await f.paste("dead");
    assert.match(await f.settled("error"),/短連結已失效/);
    assert.deepEqual(await f.values(),["",""],"a broken link leaves nothing from the previous place");
    await f.paste("https://example.com/maps");
    await page.waitForFunction(()=>/不是 Google 地圖連結/.test(document.getElementById("s-maps-status").textContent));
    console.log("Replacing a link replaces only its own values and bad links fill nothing PASS");

    await f.name.fill("看貓熊");await f.address.fill("我自己寫的地址");
    await f.paste("zoo");
    assert.match(await f.settled("success"),/原有的名稱和地址已保留/);
    assert.deepEqual(await f.values(),["看貓熊","我自己寫的地址"]);
    console.log("Typed name and address are never overwritten PASS");

    await page.locator("#s-content").fill("內容");
    await page.locator("#sche-form button[type=submit]").click();
    const nav=page.locator("#ws-panel-itinerary .ws-time-card-map-btn").filter({hasText:"Google 路線"}).first();
    assert.equal(new URL(await nav.getAttribute("href")).searchParams.get("destination"),"24.9985635,121.5809857");
    const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("voyage_trips"))[0].itinerary.days[0].items[0]);
    const count=lookups.length;
    await page.evaluate(id=>openScheduleModal(id),saved.id);
    await page.locator("#s-maps-url").focus();await page.locator("#s-maps-url").blur();await page.waitForTimeout(600);
    assert.equal(lookups.length,count,"opening a saved item never looks its link up");
    assert.equal(await page.locator("#s-address").inputValue(),"我自己寫的地址");
    await f.paste(ZOO);
    await page.waitForFunction(()=>/原有的名稱和地址已保留.*清空該欄再貼一次/.test(document.getElementById("s-maps-status").textContent));
    assert.deepEqual(await f.values(),["看貓熊","我自己寫的地址"]);
    await f.address.fill("");await f.paste(ZOO);
    await page.waitForFunction(()=>document.getElementById("s-address").value==="臺北市文山區新光路二段30號");
    assert.equal(await f.name.inputValue(),"看貓熊","pasting the stored link again repairs only the cleared field");
    await page.evaluate(()=>closeScheduleModal());
    console.log("Saved card navigates by coordinates and reopening it is quiet PASS");

    f=await sight();
    offline=true;
    await f.paste("retry");
    assert.match(await f.settled("error"),/離線或連線逾時/);
    assert.deepEqual(await f.values(),["",""],"a nameless address remembered by the old version is not trusted");
    offline=false;
    await f.link.focus();await f.link.blur();
    assert.match(await f.settled("success"),/已帶入名稱和地址/);
    await page.locator("#alt-form button[type=submit]").click();
    const altNav=page.locator("#ws-alt-sights-list .expense-map-link").filter({hasText:"導航"});
    assert.equal(new URL(await altNav.getAttribute("href")).searchParams.get("destination"),"臺北市大同區南京西路25巷18-6號");
    assert.equal(await page.locator("#ws-alt-sights-list .expense-map-link").filter({hasText:"原地圖連結"}).getAttribute("href"),"https://maps.app.goo.gl/retry");
    f=await sight();
    await f.paste("bare");
    assert.match(await f.settled("notice"),/找不到可確認的地址，請手動填寫/);
    assert.deepEqual(await f.values(),["無名小店",""]);
    console.log("Alternatives retry after a failure, navigate by address and say when it is missing PASS");
    if(process.env.SHOT){
      await page.screenshot({path:process.env.SHOT+"-form.png"});
      await page.evaluate(()=>closeAlternativeModal());
      await page.locator("#ws-alt-sights-list").scrollIntoViewIfNeeded();
      await page.screenshot({path:process.env.SHOT+"-alt.png"});
    }
    const share=await page.evaluate(async zoo=>{
      const {renderGuestTrip}=await import("/account-cloud-share.js?v=v19");
      const links=(location,item,alt)=>{
        renderGuestTrip({ok:true,trip:{title:"分享",location,itinerary:{days:[{dayNum:1,items:[item]}]},alternativeSpots:{sights:[alt],restaurants:[]}},include_alternatives:true});
        return [".guest-share-item",".guest-share-alt"].map(card=>[...document.querySelectorAll(card+" a.guest-share-action")].map(a=>[a.textContent,a.href]));
      };
      return [links("台北",{title:"看動物",mapsUrl:zoo},{name:"龜記",address:"臺北市中正區汀州路三段174-1號"}),
        links("首爾",{title:"景福宮",address:"서울특별시 종로구 사직로 161",mapsUrl:zoo},{name:"沒有位置"})];
    },ZOO);
    const dir=url=>{const u=new URL(url);assert.equal(u.origin+u.pathname,"https://www.google.com/maps/dir/");return u.searchParams.get("destination");};
    const [[item,alt],[korean,empty]]=share;
    assert.deepEqual(item.map(([label])=>label),["導航","原地圖連結"]);
    assert.equal(dir(item[0][1]),"24.9985635,121.5809857");
    assert.equal(dir(alt[0][1]),"臺北市中正區汀州路三段174-1號");
    assert.equal(korean[0][0],"NAVER 地圖");assert.equal(new URL(korean[0][1]).host,"map.naver.com");
    assert.deepEqual(empty,[]);
    if(process.env.SHOT)await page.screenshot({path:process.env.SHOT+"-share.png"});
    console.log("Share page navigates by coordinates, then address, and keeps NAVER for Korea PASS");
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exit(1);});
