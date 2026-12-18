"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const {JSDOM}=require("jsdom");

test("management revoke buttons name the key kind: favorites vs trips",async t=>{
  const dom=new JSDOM('<button class="account-cloud-assistant">API</button>',{runScripts:"outside-only",url:"https://travel-journal-v3.vercel.app"});
  t.after(()=>dom.window.close());
  const w=dom.window;
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
  const owner="00000000-0000-4000-8000-000000000001";
  const future=new Date(Date.now()+3600e3).toISOString();
  const keys=[
    {id:"11111111-1111-4111-8111-111111111111",scopes:["favorites:read"],trips:[],expires_at:future,revoked_at:null},
    {id:"22222222-2222-4222-8222-222222222222",scopes:["trips:read","itinerary:write"],trips:["33333333-3333-4333-8333-333333333333"],expires_at:future,revoked_at:null}
  ];
  w.getVoyageSupabaseClient=()=>({auth:{
    getSession:async()=>({data:{session:{user:{id:owner},access_token:"synthetic-session"}}}),
    onAuthStateChange:()=>{}
  },from:()=>({select:()=>({eq:()=>({order:async()=>({data:[{id:owner,name:"Synthetic folder"}]})})})})});
  const prompts=[];
  w.confirm=message=>{prompts.push(message);return false};
  w.fetch=async url=>url==="/api/v1/management"?new Response(null,{status:503}):Response.json({keys,tripsEnabled:false});
  w.eval(fs.readFileSync("assistant.js","utf8"));
  w.document.querySelector("button").click();
  for(let i=0;i<20&&w.document.querySelectorAll("dialog p button").length<2;i++)await new Promise(r=>setImmediate(r));
  const buttons=[...w.document.querySelectorAll("dialog p button")];
  assert.deepEqual(buttons.map(b=>b.textContent),["撤銷收藏金鑰","撤銷行程金鑰"]);
  buttons[1].click();
  assert.deepEqual(prompts,["確定撤銷這把行程金鑰？"]);
});
