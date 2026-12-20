"use strict";
// Distinct deployment settings: never use production inputs in a Preview or vice versa.
const LIVE_REF="fpwxlljsgltzfoutxtyx";
const LIVE_HOST="travel-journal-v3.vercel.app";
const PROD_PREFIX="CONNECTOR_PROD_";
const projectId=value=>/^prj_[a-zA-Z0-9]+$/.test(value||"");
function validPool(dsn,ref) {
  try {
    const db=new URL(dsn);
    return db.protocol==="postgresql:" && db.username==="voyage_runtime."+ref && !!db.password &&
      /^[a-z0-9-]+\.pooler\.supabase\.com$/.test(db.hostname) &&
      !db.search && !db.hash && db.pathname==="/postgres" && db.port==="6543";
  } catch { return false; }
}
function productionSite(env) {
  return env.VERCEL_ENV==="production" && projectId(env.VERCEL_PROJECT_ID) &&
    env.VERCEL_PROJECT_PRODUCTION_URL===LIVE_HOST;
}
function production(env) {
  if (!productionSite(env) || env.CONNECTOR_V2_PRODUCTION!=="enabled") return null;
  if (Object.keys(env).some(k=>env[k] && (k.startsWith("CONNECTOR_") &&
      !k.startsWith(PROD_PREFIX) && k!=="CONNECTOR_V2_PRODUCTION"))) return null;
  const {CONNECTOR_PROD_PROJECT_ID:id,CONNECTOR_PROD_ORIGIN:origin,CONNECTOR_PROD_PROJECT_REF:ref,
    CONNECTOR_PROD_DB_URL:dsn,CONNECTOR_PROD_PEPPER:pepper,CONNECTOR_PROD_PUBLISHABLE_KEY:publishable}=env;
  if (id!==env.VERCEL_PROJECT_ID || origin!=="https://"+LIVE_HOST || ref!==LIVE_REF ||
      !/^sb_publishable_[\w-]{12,}$/.test(publishable||"") || !(pepper?.length>=32) ||
      !validPool(dsn,ref)) return null;
  // CRON_SECRET is the existing Vercel scheduler secret; without it maintenance stays 401 and writes fail closed.
  const maintenanceSecret=env.CRON_SECRET?.length>=32?env.CRON_SECRET:undefined;
  // Phase 3 trip/itinerary routes in production: separate, exact opt-in (owner approved 2026-12-20).
  // Writes stay behind the retention guard, website approval and per-call membership checks.
  const tripsEnabled=env.CONNECTOR_PROD_TRIPS==="enabled";
  // Vercel Cron calls this deployment's own *.vercel.app host, not the production alias. That host is accepted
  // for the secret-checked maintenance route only (see handler), and only when a scheduler secret exists.
  const cronHost=maintenanceSecret && /^travel-journal-v3-[a-z0-9]+-[a-z0-9-]+\.vercel\.app$/.test(env.VERCEL_URL||"")
    ? env.VERCEL_URL : undefined;
  return {origin,ref,dsn,pepper,publishable,requiredHost:LIVE_HOST,v1Enabled:false,v2Enabled:true,productionMode:true,
    maintenanceSecret,retentionGuard:true,tripsEnabled,cronHost};
}
function preview(env) {
  const {VERCEL_ENV, VERCEL_URL, VERCEL_PROJECT_ID, CONNECTOR_VERCEL_PROJECT_ID,
    CONNECTOR_PROJECT_REF:ref, CONNECTOR_DB_URL:dsn, CONNECTOR_PEPPER:pepper,
    CONNECTOR_PUBLISHABLE_KEY:publishable} = env;
  if (VERCEL_ENV!=="preview" || !projectId(VERCEL_PROJECT_ID) ||
      VERCEL_PROJECT_ID!==CONNECTOR_VERCEL_PROJECT_ID ||
      !/^[a-z0-9-]+\.vercel\.app$/.test(VERCEL_URL) || VERCEL_URL==="travel-journal-v3.vercel.app" ||
      !/^[a-z]{20}$/.test(ref) || ref===LIVE_REF ||
      !/^sb_publishable_[\w-]{12,}$/.test(publishable) || !dsn || !(pepper?.length>=32) ||
      env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_URL || env.CRON_SECRET ||
      env.CONNECTOR_V2_PRODUCTION || Object.keys(env).some(k=>k.startsWith(PROD_PREFIX)&&env[k]) ||
      !validPool(dsn,ref)) return null;
  const v2Enabled=env.CONNECTOR_V2_QA==="enabled"&&ref==="agbetfwlvfqrkdkkvyoz"&&
    VERCEL_PROJECT_ID==="prj_KuemqHfJVNmRCEhw55xQITxRMBeP";
  // Phase 3 trip/itinerary routes: QA opt-in here; production uses its own CONNECTOR_PROD_TRIPS switch.
  return {origin:"https://"+VERCEL_URL,ref,dsn,pepper,publishable,v2Enabled,
    tripsEnabled:v2Enabled&&env.CONNECTOR_V2_TRIPS_QA==="enabled"};
}
module.exports={preview,production,productionSite,LIVE_REF};
