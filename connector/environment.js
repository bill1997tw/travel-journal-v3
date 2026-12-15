"use strict";
// Shared gate: refuse a production/unknown environment before serving HTML or opening a pool.
const LIVE_REF="fpwxlljsgltzfoutxtyx";
function preview(env) {
  const {VERCEL_ENV, VERCEL_URL, VERCEL_PROJECT_ID, CONNECTOR_VERCEL_PROJECT_ID,
    CONNECTOR_PROJECT_REF:ref, CONNECTOR_DB_URL:dsn, CONNECTOR_PEPPER:pepper,
    CONNECTOR_PUBLISHABLE_KEY:publishable} = env;
  if (VERCEL_ENV!=="preview" || !/^prj_[a-zA-Z0-9]+$/.test(VERCEL_PROJECT_ID) ||
      VERCEL_PROJECT_ID!==CONNECTOR_VERCEL_PROJECT_ID ||
      !/^[a-z0-9-]+\.vercel\.app$/.test(VERCEL_URL) || VERCEL_URL==="travel-journal-v3.vercel.app" ||
      !/^[a-z]{20}$/.test(ref) || ref===LIVE_REF ||
      !/^sb_publishable_[\w-]{12,}$/.test(publishable) || !dsn || !(pepper?.length>=32) ||
      env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_URL || env.CRON_SECRET) return null;
  let db;
  try {db=new URL(dsn)} catch {return null}
  if (db.protocol!=="postgresql:" || db.username!=="voyage_runtime."+ref || !db.password ||
      !/^[a-z0-9-]+\.pooler\.supabase\.com$/.test(db.hostname) ||
      db.search || db.hash || db.pathname!=="/postgres" || db.port!=="6543") return null;
  return {origin:"https://"+VERCEL_URL,ref,dsn,pepper,publishable};
}
module.exports={preview,LIVE_REF};
