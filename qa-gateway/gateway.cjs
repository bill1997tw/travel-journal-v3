"use strict";
const {randomUUID}=require("node:crypto");
const {spec}=require("./contract.cjs");
const pinnedQA="https://voyage-book-muse-bma6pbbv8-bill1997tws-projects.vercel.app";
const id="[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}";
const trip=new RegExp("^/api/v1/trips/"+id+"(?:/(?:days|companions))?$");
const keyPattern=new RegExp("^vb1_"+id+"_[A-Za-z0-9_-]{43}$");
const pageId=new RegExp("^"+id+"$");
const headers={"Cache-Control":"private, no-store, max-age=0","Vercel-CDN-Cache-Control":"no-store",
  "X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"};
const fail=(status,error)=>Response.json({error,requestId:randomUUID()},{status,headers});

function createGateway({origin,upstream,oidc,fetcher=fetch}) {
  return async function handle(req) {
    if (upstream!==pinnedQA || !/^https:\/\/voyage-book-muse-gateway\.vercel\.app$/.test(origin)) return fail(503,"DISABLED");
    const {pathname,searchParams}=new URL(req.url);
    const paged=pathname==="/api/v1/trips"||pathname==="/api/v1/favorites";
    const isSpec=pathname==="/openapi.json";
    if (!isSpec&&!paged&&pathname!=="/api/v1/capabilities"&&!trip.test(pathname)) return fail(404,"NOT_FOUND");
    if (req.method!=="GET") return fail(405,"READ_ONLY");
    const dest=new URL(pathname,upstream);
    for(const [name,value] of searchParams) {
      if(!paged||dest.searchParams.has(name)||!(
        (name==="limit"&&/^(?:[1-9]\d?|100)$/.test(value))||
        (name==="after"&&pageId.test(value))
      )) return fail(400,"INVALID_REQUEST");
      dest.searchParams.set(name,value);
    }
    if(isSpec)return Response.json(spec(origin),{headers});
    const key=req.headers.get("X-API-Key");
    if(!key||!keyPattern.test(key))return fail(401,"UNAUTHORIZED");
    try {
      const token=await oidc();
      if(!token)return fail(503,"UNAVAILABLE");
      const r=await fetcher(dest,{method:"GET",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(8000),
        headers:{"x-api-key":key,"x-vercel-trusted-oidc-idp-token":token}});
      if(![200,400,401,403,404,405,429,503].includes(r.status)||
          !/^application\/json(?:;|$)/i.test(r.headers.get("Content-Type")||""))return fail(503,"UNAVAILABLE");
      const retry=r.headers.get("Retry-After");
      const out={...headers};
      if(r.status===429&&/^\d{1,4}$/.test(retry||""))out["Retry-After"]=retry;
      return Response.json(await r.json(),{status:r.status,headers:out});
    }catch{return fail(503,"UNAVAILABLE");}
  };
}
module.exports={createGateway,pinnedQA};
