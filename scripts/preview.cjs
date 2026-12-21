"use strict";
const fs=require("node:fs");
const path=require("node:path");
const {preview,production,productionSite,LIVE_REF}=require("../connector/environment");
const {spec}=require("../connector/contract");
const root=path.resolve(__dirname,"..");
const assets=[
  "account-cloud-import.js","account-cloud-ledger.js","account-cloud-queue.js",
  "account-cloud-share.js","account-cloud.js","account-favorites.js","account-lifecycle.js",
  "app-entry.css","app-entry.js","app.js","assistant.css","assistant.js","cloud-sync.css","favorites-v2.css",
  "cloud-sync.js","exchange-rate.js","index.css","index.html","itinerary-print.js","itinerary-time.js","sample-trip.js","appearance-sync.js","trip-backup.js",
  "local-account-vault.js","manifest.webmanifest","media-uploader.js","mobile-viewport.css",
  "mobile-viewport.js","sw.js","tag-chips.js","trip-identity.js","workspace-memory.js","daily-tools.js","assets/app-icon.svg",
  "assets/kyoto_street.png","assets/paris_cafe.png","assets/swiss_alps.png"
];
function build(env,out) {
  if (productionSite(env)) {
    if (env.CONNECTOR_V2_PRODUCTION==="enabled" && !production(env)) throw Error("Invalid production connector configuration");
    const files=new Map([...assets,"supabase-config.js"].map(f=>[f,fs.readFileSync(path.join(root,f))]));
    return write(files,out);
  }
  const config=preview(env);
  if (!config) throw Error("Isolated preview required. No production defaults allowed.");
  const {ref,origin,publishable,pepper,dsn}=config;
  // Never copy the live config file. Reuse only the non-secret asset settings.
  const shell=fs.readFileSync(path.join(root,"supabase-config.js"),"utf8");
  const publicConfig=shell.replace(/^  url:.*$/m,'  url: "https://'+ref+'.supabase.co",')
    .replace(/^  publishableKey:.*$/m,'  publishableKey: "'+publishable+'",');
  if(!publicConfig.includes(publishable)||!publicConfig.includes(ref+".supabase.co")) throw Error("Config template mismatch");
  const files=new Map(assets.map(f=>[f,fs.readFileSync(path.join(root,f))]));
  files.set("supabase-config.js",Buffer.from(publicConfig));
  files.set("openapi.json",Buffer.from(JSON.stringify(spec(origin),null,2)));
  for(const bytes of files.values()) {
    if ([LIVE_REF,pepper,dsn,"SUPABASE_SERVICE_ROLE_KEY"].some(value=>bytes.includes(value)))
      throw Error("Forbidden data in preview");
  }
  return write(files,out);
}
function write(files,out) {
  // Only a new, empty destination is safe. No stale files carried across builds.
  fs.mkdirSync(out);
  fs.mkdirSync(path.join(out,"assets"));
  for(const [name,bytes] of files) fs.writeFileSync(path.join(out,name),bytes,{flag:"wx"});
  return files.size;
}
if(require.main===module) console.log("Isolated assets:",build(process.env,path.join(root,"dist")));
module.exports={build};
