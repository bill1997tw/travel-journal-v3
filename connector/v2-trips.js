"use strict";
// Phase 3 trip/itinerary routes. Same model as favorites: scoped 24-hour keys,
// exact website-approved previews bound to a document revision, idempotent commit.
const {randomUUID}=require("node:crypto");
const {project,resolve,apply,Invalid}=require("./itinerary");
const uuid=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const id=x=>typeof x==="string"&&uuid.test(x);
const TRIP_SCOPES=["trips:read","itinerary:write"];
const reply=(status,code)=>({status,body:{error:code}});
const ok=body=>({status:200,body});
const invalid=()=>reply(400,"INVALID_REQUEST");
const missing=()=>reply(404,"NOT_FOUND");
const conflict=()=>reply(409,"CONFLICT");
const need=()=>reply(403,"SCOPE_REQUIRED");
const object=x=>x&&typeof x==="object"&&!Array.isArray(x);
const exact=(x,allowed)=>object(x)&&Object.keys(x).every(k=>allowed.includes(k));
const literal=list=>"{"+list.join(",")+"}";
const role=async(q,trip)=>(await q("select voyage_private.v2_trip_role($1) r",[trip]))[0].r;
const writable=r=>r==="owner"||r==="editor";

async function createTripKey(q,ctx,actor,body) {
  if(!exact(body,["action","trips","scopes"])||!Array.isArray(body.trips)||body.trips.length<1||body.trips.length>20||
     new Set(body.trips).size!==body.trips.length||!body.trips.every(id)||!Array.isArray(body.scopes)||
     body.scopes.length<1||body.scopes.length>2||new Set(body.scopes).size!==body.scopes.length||
     body.scopes.some(s=>!TRIP_SCOPES.includes(s)))return invalid();
  for(const trip of body.trips){
    const r=await role(q,trip);
    if(!r)return missing();
    if(body.scopes.includes("itinerary:write")&&!writable(r))return reply(403,"TRIP_EDIT_REQUIRED");
  }
  const keyId=randomUUID(),key="vb2_"+keyId+"_"+require("node:crypto").randomBytes(32).toString("base64url");
  await q("insert into voyage_private.v2_keys(id,account,collection,trips,digest,scopes) values($1,$2,null,$3::uuid[],$4,$5::text[])",
    [keyId,actor,literal(body.trips),ctx.hash(key),literal(body.scopes)]);
  ctx.keyId=keyId;
  return ok({id:keyId,key});
}

// Every listed trip must still be accessible for a preview to be reviewed or committed.
async function tripsAccessible(q,trips,write) {
  for(const trip of trips){const r=await role(q,trip);if(!r||(write&&!writable(r)))return false;}
  return true;
}

async function document(q,trip) {
  const [doc]=await q("select revision::text revision,schema_version,state from voyage_private.v2_trip_document($1)",[trip]);
  return doc?{revision:Number(doc.revision),schemaVersion:doc.schema_version,state:doc.state}:null;
}

async function tripOperation(q,key,ctx,method,path,query,body) {
  const has=s=>key.scopes.includes(s);
  if(query.size)return invalid();
  if(method==="GET"&&path==="/trips"){
    if(!has("trips:read"))return need();
    const rows=await q("select id,title,destination,start_date,end_date,role from voyage_private.list_trips($1::uuid[],null,20)",
      [literal(key.trips)]);
    return ok({trips:rows.map(t=>({...t,writable:writable(t.role)&&has("itinerary:write")}))});
  }
  if(path==="/trip-changes/commit"&&method==="POST"){
    if(!has("itinerary:write"))return need();
    if(!exact(body,["previewId","idempotencyKey"])||!id(body.previewId)||!id(body.idempotencyKey))return invalid();
    const [p]=await q(`select *,expires_at>now() fresh from voyage_private.v2_previews where id=$1 and key_id=$2 for update`,
      [body.previewId,key.id]);
    if(!p||p.scope!=="itinerary:write")return missing();
    const [previous]=await q("select id from voyage_private.v2_previews where key_id=$1 and commit_id=$2",[key.id,body.idempotencyKey]);
    if(previous&&previous.id!==p.id)return conflict();
    if(p.result)return p.commit_id===body.idempotencyKey?ok(p.result):conflict();
    if(!p.approved_at||!p.fresh)return conflict();
    const {trip,revision,operations}=p.payload;
    if(!await tripsAccessible(q,[trip],true))return missing();
    const doc=await document(q,trip);
    if(!doc)return missing();
    if(doc.revision!==revision)return conflict();
    let next;
    try{next=apply(doc.state,operations).state;}catch(e){if(e instanceof Invalid)return conflict();throw e;}
    const [row]=await q("select voyage_private.v2_trip_save($1,$2::bigint,$3,$4::text::jsonb) saved",
      [trip,String(revision),doc.schemaVersion,JSON.stringify(next)]);
    if(row.saved===null||row.saved===undefined)return conflict();
    const result={trip,revision:Number(row.saved)};
    await q("update voyage_private.v2_previews set commit_id=$2,result=$3::text::jsonb,payload='{}' where id=$1",
      [p.id,body.idempotencyKey,JSON.stringify(result)]);
    return ok(result);
  }
  const m=path.match(/^\/trips\/([0-9a-f-]{36})\/(plan|change-previews)$/);
  if(!m||!id(m[1]))return missing();
  const trip=m[1];
  // Keys are pinned to trips at issue time; membership is re-checked on every call.
  if(!key.trips.includes(trip))return missing();
  if(m[2]==="plan"&&method==="GET"){
    if(!has("trips:read"))return need();
    const r=await role(q,trip);
    if(!r)return missing();
    const doc=await document(q,trip);
    if(!doc)return missing();
    return ok({trip,role:r,revision:doc.revision,...project(doc.state)});
  }
  if(m[2]==="change-previews"&&method==="POST"){
    if(!has("itinerary:write"))return need();
    if(!exact(body,["revision","operations"])||!Number.isSafeInteger(body.revision)||body.revision<0)return invalid();
    if(!await tripsAccessible(q,[trip],true))return reply(403,"TRIP_EDIT_REQUIRED");
    const doc=await document(q,trip);
    if(!doc)return missing();
    if(doc.revision!==body.revision)return conflict();
    let operations,summary;
    try{operations=resolve(body.operations);({summary}=apply(doc.state,operations));}
    catch(e){if(e instanceof Invalid)return invalid();throw e;}
    const [{title}]=await q("select title from voyage_private.list_trips(array[$1::uuid],null,1)",[trip]);
    const previewId=randomUUID(),payload=JSON.stringify({mode:"trip",trip,title,revision:doc.revision,operations,summary});
    const digest=ctx.hash("preview:"+previewId+":"+payload);
    await q("insert into voyage_private.v2_previews(id,key_id,scope,payload,digest) values($1,$2,$3,$4::text::jsonb,$5)",
      [previewId,key.id,"itinerary:write",payload,digest]);
    return ok({previewId,digest,summary,operations});
  }
  return missing();
}
const isTripPath=path=>path==="/trips"||path==="/trip-changes/commit"||path.startsWith("/trips/");
module.exports={createTripKey,tripOperation,tripsAccessible,isTripPath,TRIP_SCOPES};
