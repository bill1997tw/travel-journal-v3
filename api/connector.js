"use strict";
const { default: postgres } = require("postgres");
const { createHandler } = require("../connector/handler");

function configuration(env) {
  const settings=require("../connector/environment").preview(env);
  if (!settings) return {origin:"https://disabled.invalid"};
  const {origin,ref,dsn,pepper,publishable}=settings;
  const sql=postgres(dsn,{prepare:false,max:2,connect_timeout:5,idle_timeout:15,
    ssl:{rejectUnauthorized:true},onnotice:()=>{}});
  return {
    origin,pepper,
    transaction:fn=>sql.begin(async tx=>{
      await tx.unsafe("set local role voyage_connector");
      return fn(async (statement,params=[])=>tx.unsafe(statement,params));
    }),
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
    handler ??= createHandler(configuration(process.env));
    await handler(req,res);
  } catch {
    res.setHeader("Cache-Control","private, no-store");
    res.statusCode=503;
    res.end();
  }
};
module.exports.configuration=configuration;
