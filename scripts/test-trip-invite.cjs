const fs=require("node:fs");
const assert=require("node:assert/strict");
const {chromium}=require("playwright-core");
(async()=>{
  const browser=await chromium.launch({channel:"chrome"});
  const origin="https://voyage-invite.invalid";
  const token="a".repeat(64);
  try {
    const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:"block"});
    await page.route("**/*",route=>{
      const url=new URL(route.request().url()), file=url.pathname.slice(1)||"index.html";
      if(url.origin!==origin||!/^[\w.-]+$/.test(file)||!fs.existsSync(file))return route.abort();
      return route.fulfill({path:file});
    });
    await page.goto(origin+"/#trip-invite="+token);
    await page.locator("#app-entry-trip-invite").waitFor();
    assert.equal(new URL(page.url()).hash,"");
    await page.reload();
    await page.locator("#app-entry-trip-invite").waitFor();
    await page.locator("#app-entry-guest-btn").click();
    await page.locator("#main-app-container").waitFor({state:"visible"});
    await page.addScriptTag({url:origin+"/account-cloud-import.js"});
    const fixture=fs.readFileSync("account-cloud.js","utf8")
      .replace('async function loadTrips() {','async function loadTrips() { if (window.fixtureInvite) return;')
      .replace(/\}\)\(\);\s*$/, `
      window.beginInviteFixture=(expected)=>{
        const actor="11111111-1111-4111-8111-111111111111", tripId="fixture-trip";
        window.fixtureInvite=true;
        window.rpcCalls=[];
        state.session={user:{id:actor}};
        state.trips=[{id:tripId,title:"東京散步",trip_members:[{user_id:actor,role:"viewer"}]}];
        state.client={
          rpc(name,body){
            window.rpcCalls.push(name);
            if(name==="create_trip_link_invite"){
              if(body.target_trip_id!==tripId||body.requested_role!=="editor")throw Error("wrong invitation target");
              return {data:expected};
            }
            if(body.invite_token!==expected)throw Error("wrong fixture token");
            if(name==="preview_trip_link_invite")return {data:{title:"東京散步",role:"viewer"}};
            if(name==="accept_trip_link_invite")return {data:{trip_id:tripId,role:"viewer"}};
            throw Error("unexpected RPC");
          },
          from(){return {select(){return this},eq(){return this},single(){return {data:{state:{
            itinerary:{days:[{theme:"藏前",items:[{time:"10:00",title:"咖啡散步"}]}]}},revision:2}}}}}
        };
        mount();
        return reviewCollaboratorLink();
      };
      window.showFixtureInviteForm=()=>{
        state.collaborationTripId="fixture-trip";
        ui.collaborationSection.hidden=false;
      };
    })();`);
    await page.addScriptTag({content:fixture});
    await page.evaluate(token=>beginInviteFixture(token),token);
    await page.getByText("你受邀加入「東京散步」。接受後可看旅程，無法修改。").waitFor();
    assert.deepEqual(await page.evaluate(()=>rpcCalls),["preview_trip_link_invite"]);
    await page.getByRole("button",{name:"接受邀請"}).click();
    await page.getByText("10:00 咖啡散步").waitFor();
    assert.deepEqual(await page.evaluate(()=>rpcCalls),["preview_trip_link_invite","accept_trip_link_invite"]);
    assert.equal(await page.evaluate(()=>VoyageTripInvite.token()),null);
    await page.evaluate(()=>showFixtureInviteForm());
    const panel=page.locator(".account-cloud-overlay.is-open");
    await panel.locator("[name=inviteRole]").selectOption("editor");
    await panel.getByRole("button",{name:"建立邀請連結"}).click();
    assert.equal(await panel.getByLabel("一次性邀請連結").inputValue(),origin+"/#trip-invite="+token);
    console.log("Login guidance, explicit acceptance, fragment removal and viewer itinerary PASS");
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
