"use strict";
const { createHandler } = require("../connector/handler");

async function configuration(env) {
  const {preview,production}=require("../connector/environment");
  const settings=env.VERCEL_ENV==="production"?production(env):preview(env);
  if (!settings) return {origin:"https://disabled.invalid"};
  const {origin,ref,dsn,pepper,publishable,v2Enabled,v1Enabled,requiredHost,productionMode,
    maintenanceSecret,retentionGuard=false,tripsEnabled=false,cronHost}=settings;
  const {default:postgres}=await import("postgres");
  const ca=require("node:fs").readFileSync(require("node:path").join(__dirname,"../connector/supabase-root.crt"),"utf8");
  const sql=postgres(dsn,{prepare:false,max:2,connect_timeout:5,idle_timeout:15,
    ssl:{ca,rejectUnauthorized:true},onnotice:()=>{}});
  return {
    origin,pepper,v2Enabled,v1Enabled,requiredHost,productionMode,maintenanceSecret,retentionGuard,tripsEnabled,cronHost,
    async transaction(fn) {
      let stage="connect";
      try {
        return await sql.begin(async tx=>{
          stage="role";
          await tx.unsafe("set local role voyage_connector");
          stage="query";
          return fn(async (statement,params=[])=>tx.unsafe(statement,params));
        });
      } catch (err) {
        // Never log database error text, parameters, credentials or request data.
        const code=/^[A-Z0-9_]{4,48}$/.test(err?.code) ? err.code : "UNKNOWN";
        console.error("connector_db",stage,code);
        throw err;
      }
    },
    verify:async authorization=>{
      const response=await fetch("https://"+ref+".supabase.co/auth/v1/user",{
        headers:{apikey:publishable,authorization},cache:"no-store",redirect:"error",signal:AbortSignal.timeout(5000)
      });
      if (!response.ok) return null;
      const user=await response.json();
      return !user.is_anonymous && user.email_confirmed_at ? user.id:null;
    }
  };
}
let handler;
module.exports = async (req,res)=>{
  try {
    handler ??= configuration(process.env).then(createHandler);
    await (await handler)(req,res);
  } catch {
    res.setHeader("Cache-Control","private, no-store");
    res.statusCode=503;
    res.end();
  }
};
module.exports.configuration=configuration;
