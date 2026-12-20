"use strict";
const { randomUUID, randomBytes, createHmac, timingSafeEqual } = require("node:crypto");
const {routes,scopes,spec} = require("./contract");
const {v2,maintain} = require("./v2");
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const validId = x => typeof x==="string" && uuid.test(x);
const error = (status,code) => ({status,body:{error:code}});
const ok = body => ({status:200,body});
const digest = (pepper,value) => createHmac("sha256",pepper).update(value).digest("hex");
const deny = () => error(401,"UNAUTHORIZED");
const missing = () => error(404,"NOT_FOUND");
const invalid = () => error(400,"INVALID_REQUEST");
const limited = () => error(429,"RATE_LIMITED");
async function take(q,bucket,limit) {
  const [row] = await q(`insert into voyage_private.windows as w(bucket,minute,hits)
    values ($1,floor(extract(epoch from now())/60),1)
    on conflict(bucket) do update set minute=excluded.minute,
    hits=case when w.minute=excluded.minute then least(w.hits+1,10000) else 1 end returning hits`,[bucket]);
  return row.hits<=limit;
}

async function manage(q,ctx,method,body) {
  const {account} = ctx;
  if (method==="GET") {
    const keys = await q(`select id,label,scopes,trips,created_at,expires_at,revoked_at,last_used
      from voyage_private.keys where account=$1 order by created_at desc`,[account]);
    const events = await q(`select at,key_id,operation,target,status from voyage_private.events
      where account=$1 order by at desc limit 30`,[account]);
    const trips = await q("select id,title from voyage_private.list_trips(null,null,100)");
    return ok({keys,events,trips});
  }
  if (method!=="POST") return error(405,"METHOD");
  if (!body || typeof body!=="object" || Array.isArray(body)) return invalid();
  if (body.action==="revoke" && validId(body.id)) {
    ctx.op="revoke";
    const revoked = await q(`update voyage_private.keys set revoked_at=coalesce(revoked_at,now())
      where id=$1 and account=$2 returning id`,[body.id,account]);
    if (!revoked.length) return missing();
    ctx.keyId=body.id;
    return ok({revoked:true});
  }
  ctx.op="create";
  const {label,days=30,trips,scopes:requested} = body;
  if (body.action!=="create" || typeof label!=="string" || !label.trim() || label.length>60 ||
      !Number.isInteger(days) || days<1 || days>90 ||
      !Array.isArray(requested) || !requested.length || requested.length>2 ||
      !requested.every(x=>scopes.includes(x)) || !Array.isArray(trips) ||
      trips.length>100 || !trips.every(validId) || (trips.length>0)!==requested.includes(scopes[0])) return invalid();
  const eligible = await q("select id from voyage_private.list_trips($1::uuid[],null,100)",[arrayLiteral(trips)]);
  if (eligible.length!==trips.length) return error(403,"TRIP_DENIED");
  const id=randomUUID();
  const key="vb1_"+id+"_"+randomBytes(32).toString("base64url");
  await q(`insert into voyage_private.keys(id,account,label,digest,scopes,trips,expires_at)
    values($1,$2,$3,$4,$5::text[],$6::uuid[],now()+$7::int * interval '1 day')`,
    [id,account,label.trim(),ctx.hash(key),arrayLiteral(requested),arrayLiteral(trips),days]);
  ctx.keyId=id;
  return ok({id,key});
}
// Only validated UUIDs or static scope names, passed as bound values on both drivers.
const arrayLiteral = list => "{"+list.join(",")+"}";

async function read(q,ctx,route,query,key) {
  if (!route) return missing();
  const [,op,scope,,paged] = route;
  if (scope && !key.scopes.includes(scope)) return error(403,"SCOPE_REQUIRED");
  for (const param of query.keys()) {
    if (!paged || !["limit","after"].includes(param) || query.getAll(param).length!==1) return invalid();
  }
  const after=query.get("after"), count=query.get("limit")??"20";
  if (!/^(?:[1-9]\d?|100)$/.test(count) || (after!==null && !validId(after))) return invalid();
  const limit=Number(count);
  const page = rows => ok({items:rows.slice(0,limit),next:rows.length>limit?rows[limit-1].id:null});
  if (op==="getCapabilities") return ok({readOnly:true,scopes:key.scopes,expires_at:key.expires_at});
  if (op==="listFavorites") return page(await q("select * from voyage_private.favorites($1,$2)",[after,limit+1]));
  if (op==="listTrips") return page(await q("select * from voyage_private.list_trips($1::uuid[],$2,$3)",
    [arrayLiteral(key.trips),after,limit+1]));
  if (!key.trips.includes(ctx.target)) return missing();
  const [trip]=await q("select * from voyage_private.list_trips(array[$1::uuid],null,1)",[ctx.target]);
  if (!trip) return missing();
  if (op==="getTrip") return ok(trip);
  const field=op==="listDays"?"days":"companions";
  const [row]=await q("select voyage_private.details($1,$2) as data",[ctx.target,field]);
  return ok({[field]:row.data??[]});
}

// Scheduler-only entry point (Vercel Cron sends "Authorization: Bearer <CRON_SECRET>").
async function maintenance({transaction,maintenanceSecret,headers,method,url,requestId}) {
  if (method!=="GET" || url.search) return invalid();
  const supplied=Buffer.from(headers.authorization||"");
  const expected=Buffer.from("Bearer "+(maintenanceSecret||""));
  if (!maintenanceSecret || maintenanceSecret.length<32 || supplied.length!==expected.length ||
      !timingSafeEqual(supplied,expected)) return deny();
  const result=await transaction(q=>maintain(q,requestId));
  return ok(result);
}

function createHandler({transaction,verify,pepper,origin,v2Enabled=false,v1Enabled=true,requiredHost,productionMode=false,
  maintenanceSecret,retentionGuard=productionMode,tripsEnabled=false,cronHost}) {
  return async function handle(req,res) {
    const requestId=randomUUID();
    res.setHeader("X-Request-Id",requestId);
    res.setHeader("Cache-Control","private, no-store, max-age=0");
    res.setHeader("Vercel-CDN-Cache-Control","no-store");
    res.setHeader("X-Content-Type-Options","nosniff");
    res.setHeader("Content-Type","application/json; charset=utf-8");
    const send = ({status,body}) => {
      if (status===429) res.setHeader("Retry-After","60");
      res.statusCode=status;
      res.end(JSON.stringify(status>=400 ? {...body,requestId}:body));
    };
    try {
      const {headers,method}=req;
      if (!req.socket?.encrypted && headers["x-forwarded-proto"]!=="https") return send(error(403,"HTTPS_REQUIRED"));
      // The deployment's own host (Vercel Cron) may reach the secret-checked maintenance route and nothing else.
      const cronOnly=!!cronHost && !!requiredHost && headers.host===cronHost;
      if (requiredHost && headers.host!==requiredHost && !cronOnly) return send(missing());
      const url = new URL(req.url,origin);
      // Vercel can preserve the public path while appending the rewrite query.
      // Never let a query choose a different public route.
      const rewrites=url.searchParams.getAll("__route");
      if (rewrites.length) {
        const [suffix]=rewrites;
        const validSuffix=/^[a-z0-9./-]+$/.test(suffix)||suffix==="v2/favorites/duplicates:check";
        if (rewrites.length!==1 || !validSuffix || suffix.includes("..")) return send(missing());
        const version=suffix.startsWith("v2/")?"v2":"v1";
        const expected="/api/"+version+"/"+(version==="v2"?suffix.slice(3):suffix);
        if (url.pathname==="/api/connector") url.pathname=expected;
        else if (url.pathname!==expected) return send(missing());
        url.searchParams.delete("__route");
      }
      if (url.origin!==origin || !/^\/api\/v[12]\//.test(url.pathname)) return send(missing());
      const path=url.pathname.slice(7);
      if (cronOnly && (path!=="/maintenance" || !url.pathname.startsWith("/api/v2/"))) return send(missing());
      // The deployed :path* rewrite also injects "path" into the original URL.
      const captures=url.searchParams.getAll("path");
      if (captures.length) {
        if (captures.length!==1 || captures[0]!==path.slice(1)) return send(invalid());
        url.searchParams.delete("path");
      }
      if (!transaction || !pepper || pepper.length<32) return send(error(503,"DISABLED"));
      if(url.pathname.startsWith("/api/v2/")) {
        if(!v2Enabled)return send(error(503,"DISABLED"));
        if(path==="/openapi.json"&&method==="GET"&&!url.search)return send(ok(require("./v2-contract").v2Spec(origin,{productionMode,tripsEnabled})));
        if(path==="/maintenance"){
          try { return send(await maintenance({transaction,maintenanceSecret,headers,method,url,requestId})); }
          catch { console.error("connector_maintenance_failed",requestId); return send(error(503,"UNAVAILABLE")); }
        }
        return send(await v2({transaction,verify,origin,take,hash:str=>digest(pepper,str),req,path,
          query:url.searchParams,requestId,retentionGuard,tripsEnabled}));
      }
      if(!v1Enabled)return send(error(503,"DISABLED"));
      if (path==="/openapi.json" && method==="GET" && !url.search) return send(ok(spec(origin)));
      const management=path==="/management";
      const segment=path.split("/")[2];
      const target=path.startsWith("/trips/") && validId(segment)?segment:null;
      const route=routes.find(([template])=>template===(target?path.replace(target,"{id}"):path) &&
        (target || !template.includes("{id}")));
      const hash=str=>digest(pepper,str);
      const ctx={hash,op:management?"manage":route?.[1]??"unknown",target,keyId:null,account:null};
      const source=headers["x-vercel-forwarded-for"] || req.socket?.remoteAddress || "unknown";
      const bucket="ip:"+hash(source).slice(0,32);
      // Bound failed attempts before making any remote Auth calls.
      if (!await transaction(q=>take(q,bucket,180))) return send(limited());
      let actor=null;
      if (management && !headers["x-api-key"] && /^Bearer [^\s]{1,4096}$/.test(headers.authorization||"")) {
        actor=await verify(headers.authorization);
      }
      const run=async q=>{
        let key;
        if (management) {
          if (!validId(actor)) return deny();
          if (url.search || (method==="POST" && (headers.origin!==origin ||
              headers["content-type"]?.split(";")[0]!=="application/json"))) return invalid();
          ctx.account=actor;
        } else {
          const token=headers["x-api-key"];
          if (typeof token!=="string" || !/^vb1_.{36}_[\w-]{43}$/.test(token) || !validId(token.slice(4,40))) return deny();
          [key]=await q(`select id,digest,account,scopes,trips,expires_at from voyage_private.keys
            where id=$1 and revoked_at is null and expires_at>now()`,[token.slice(4,40)]);
          if (!timingSafeEqual(Buffer.from(hash(token)),Buffer.from(key?.digest??"0".repeat(64))) || !key) return deny();
          ctx.account=key.account;
          ctx.keyId=key.id;
          if (!await take(q,"key:"+key.id,60)) return limited();
          if (method!=="GET") return error(405,"READ_ONLY");
        }
        if (!await take(q,(management?"manage:":"user:")+ctx.account,management?30:120)) return limited();
        await q("select set_config('request.jwt.claim.sub',$1,true)",[ctx.account]);
        const [profile]=await q("select voyage_private.active() as active");
        if (!profile.active) return deny();
        if (management) return manage(q,ctx,method,req.body);
        const active=await q(`update voyage_private.keys set last_used=now()
          where id=$1 and revoked_at is null and expires_at>now() returning id`,[key.id]);
        if (!active.length) return deny();
        return read(q,ctx,route,url.searchParams,key);
      };
      const audit=(q,status)=>q(`insert into voyage_private.events(request_id,account,key_id,operation,target,status)
        values($1,$2,$3,$4,$5,$6)`,[requestId,ctx.account,ctx.keyId,ctx.op,target,status]);
      try {
        const result=await transaction(async q=>{
          const reply=await run(q);
          await audit(q,reply.status);
          return reply;
        });
        send(result);
      } catch {
        await transaction(q=>audit(q,503));
        send(error(503,"UNAVAILABLE"));
      }
    } catch {
      send(error(503,"UNAVAILABLE"));
    }
  };
}
module.exports={createHandler};
