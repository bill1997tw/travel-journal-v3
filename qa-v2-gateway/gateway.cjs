"use strict";
const {randomUUID}=require("node:crypto");
const {v2Spec}=require("./contract.cjs");
const pinnedQA="https://voyage-book-muse-bdnvbqtit-bill1997tws-projects.vercel.app";
const gatewayOrigin="https://voyage-book-muse-v2-gateway.vercel.app";
const id="[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}";
const keyPattern=new RegExp("^vb2_"+id+"_[A-Za-z0-9_-]{43}$");
const pageId=new RegExp("^"+id+"$");
const patchPath=new RegExp("^/api/v2/favorites/"+id+"(?:/rating)?$");
// Phase 3 trip routes: the pinned QA deployment answers 503/403 unless CONNECTOR_V2_TRIPS_QA is on.
const tripPlan=new RegExp("^/api/v2/trips/"+id+"/plan$");
const tripPreview=new RegExp("^/api/v2/trips/"+id+"/(?:change-previews|expenses/(?:preview|edits/preview))$");
const paths=new Map([
  ["/api/v2/favorites",["GET","POST"]],
  ["/api/v2/favorites/duplicates:check",["POST"]],
  ["/api/v2/favorite-imports/preview",["POST"]],
  ["/api/v2/favorite-imports/commit",["POST"]],
  ["/api/v2/trips",["GET"]],
  ["/api/v2/trip-changes/commit",["POST"]],
  ["/api/v2/expenses/commit",["POST"]],
  ["/openapi.json",["GET"]],
  ["/api/v2/openapi.json",["GET"]]
]);
const headers={"Cache-Control":"private, no-store, max-age=0","Vercel-CDN-Cache-Control":"no-store",
  "X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"};
const fail=(status,error)=>Response.json({error,requestId:randomUUID()},{status,headers});
const maxBody=128000;

async function boundedJson(body,limit) {
  if (!body) throw Error("empty");
  const reader=body.getReader();
  const chunks=[];
  let size=0;
  try {
    while(true){
      const {value,done}=await reader.read();
      if(done)break;
      size+=value.byteLength;
      if(size>limit){await reader.cancel();throw Error("limit");}
      chunks.push(Buffer.from(value));
    }
    return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(Buffer.concat(chunks)));
  }finally{reader.releaseLock();}
}

function createGateway({origin,upstream,oidc,fetcher=fetch}) {
  return async function handle(req) {
    if(origin!==gatewayOrigin||upstream!==pinnedQA)return fail(503,"DISABLED");
    const {pathname,searchParams}=new URL(req.url);
    const methods=paths.get(pathname)||(patchPath.test(pathname)?["PATCH"]:
      tripPlan.test(pathname)?["GET"]:tripPreview.test(pathname)?["POST"]:null);
    if(!methods)return fail(404,"NOT_FOUND");
    const method=req.method;
    if(!methods.includes(method))return fail(405,"METHOD");
    const paged=pathname==="/api/v2/favorites"&&method==="GET";
    const dest=new URL(pathname,upstream);
    for(const [name,value] of searchParams){
      if(!paged||dest.searchParams.has(name)||!((name==="limit"&&/^(?:[1-9]\d?|100)$/.test(value))||
         (name==="after"&&pageId.test(value))))return fail(400,"INVALID_REQUEST");
      dest.searchParams.set(name,value);
    }
    if(pathname.endsWith("/openapi.json"))return Response.json(v2Spec(origin,{tripsEnabled:true}),{headers});
    const key=req.headers.get("x-api-key");
    if(!key||!keyPattern.test(key))return fail(401,"UNAUTHORIZED");
    let body;
    if(method!=="GET"){
      if(!/^application\/json(?:;|$)/i.test(req.headers.get("content-type")||""))return fail(400,"INVALID_REQUEST");
      const size=req.headers.get("content-length");
      if(size!==null&&(!/^\d+$/.test(size)||Number(size)>maxBody))return fail(400,"INVALID_REQUEST");
      try {
        const data=await boundedJson(req.body,maxBody);
        if(!data||typeof data!=="object"||Array.isArray(data))return fail(400,"INVALID_REQUEST");
        body=JSON.stringify(data);
      }catch{return fail(400,"INVALID_REQUEST");}
    }
    try{
      const token=await oidc();
      if(!token)return fail(503,"UNAVAILABLE");
      const r=await fetcher(dest,{method,body,redirect:"manual",cache:"no-store",signal:AbortSignal.timeout(10000),
        headers:{"x-api-key":key,"x-vercel-trusted-oidc-idp-token":token,...(body&&{"content-type":"application/json"})}});
      if(![200,400,401,403,404,405,409,429,503].includes(r.status)||
         !/^application\/json(?:;|$)/i.test(r.headers.get("content-type")||""))return fail(503,"UNAVAILABLE");
      const out={...headers};
      const retry=r.headers.get("retry-after");
      if(r.status===429&&/^\d{1,4}$/.test(retry||""))out["Retry-After"]=retry;
      return Response.json(await boundedJson(r.body,1500000),{status:r.status,headers:out});
    }catch{return fail(503,"UNAVAILABLE");}
  };
}
module.exports={createGateway,pinnedQA,gatewayOrigin};
