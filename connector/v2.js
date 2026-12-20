"use strict";
const {randomUUID,randomBytes,timingSafeEqual}=require("node:crypto");
const uuid=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const id=x=>typeof x==="string"&&uuid.test(x);
const scopes=["favorites:read","favorites:write","rating:write"];
const {createTripKey,tripOperation,tripsAccessible,isTripPath}=require("./v2-trips");
const reply=(status,code)=>({status,body:{error:code}});
const ok=body=>({status:200,body});
const invalid=()=>reply(400,"INVALID_REQUEST");
const missing=()=>reply(404,"NOT_FOUND");
const denial=()=>reply(401,"UNAUTHORIZED");
const conflict=()=>reply(409,"CONFLICT");
const limited=()=>reply(429,"RATE_LIMITED");
const object=x=>x&&typeof x==="object"&&!Array.isArray(x);
const exact=(x,allowed)=>object(x)&&Object.keys(x).every(k=>allowed.includes(k));
function fields(body,creating) {
  if (!exact(body,["title","kind","source_url","location","notes"])||!Object.keys(body).length||(creating&&!body.title))return null;
  const max={title:120,kind:20,source_url:2000,location:120,notes:2000};
  const result={};
  for (const [k,v] of Object.entries(body)) {
    if(typeof v!=="string"||v.length>max[k]||v.includes("\u0000"))return null;
    const s=v.trim();
    if(k==="title"&&!s)return null;
    if(k==="kind"&&!["place","food","video","article","note"].includes(s))return null;
    if(k==="source_url"&&s){try{const u=new URL(s);if(!["https:","http:"].includes(u.protocol)||u.username||u.password)return null;}catch{return null;}}
    result[k]=s;
  }
  return result;
}
const active=async(q,account)=>{
  await q("select set_config('request.jwt.claim.sub',$1,true)",[account]);
  return (await q("select voyage_private.active() active"))[0].active;
};
const owns=async(q,c)=>(await q("select voyage_private.v2_collection($1) owned",[c]))[0].owned;
async function prune(q) {
  // Bounded, opportunistic cleanup while active; durable replays outlive their key's validity.
  await q(`delete from voyage_private.v2_events where id in
    (select id from voyage_private.v2_events where at<now()-interval '30 days' order by at limit 200)`);
  await q(`delete from voyage_private.v2_previews where id in
    (select id from voyage_private.v2_previews where expires_at<now()-interval '24 hours' limit 200)`);
  await q(`update voyage_private.v2_previews set payload='{}' where id in
    (select id from voyage_private.v2_previews where expires_at<now() and payload<>'{}' limit 200)`);
}

// Scheduled cleanup must have completed recently; reported to owners and enforced for production writes.
const RETENTION_WINDOW_HOURS=48;
async function retention(q) {
  const [row]=await q(`select max(ran_at) last_run,
    coalesce(bool_or(ran_at>now()-make_interval(hours=>$1::int)),false) fresh
    from voyage_private.v2_maintenance where complete`,[RETENTION_WINDOW_HOURS]);
  return {lastRun:row.last_run??null,fresh:row.fresh};
}
async function maintain(q,requestId) {
  const [row]=await q("select voyage_private.v2_maintain($1) result",[requestId]);
  return row.result;
}

async function management(q,ctx,actor,method,body,tripsEnabled) {
  if(method==="GET"){
    const keys=await q("select id,collection,trips,scopes,created_at,expires_at,revoked_at from voyage_private.v2_keys where account=$1 order by created_at desc limit 100",[actor]);
    const rows=await q(`select p.id,p.payload,p.expires_at - interval '15 minutes' created_at,p.expires_at,k.collection
      from voyage_private.v2_previews p join voyage_private.v2_keys k on k.id=p.key_id
      where k.account=$1 and k.revoked_at is null and k.expires_at>now()
        and p.expires_at>now() and p.approved_at is null and p.result is null
      order by p.expires_at desc,p.id limit 40`,[actor]);
    const pending=[];
    for(const row of rows){
      const trip=row.payload?.trip;
      if(row.collection?!await owns(q,row.collection):!(tripsEnabled&&id(trip)&&await tripsAccessible(q,[trip],true)))continue;
      pending.push({id:row.id,title:trip?row.payload.title||"旅程":"收藏資料夾",
        collection:row.collection,summary:Array.isArray(row.payload.summary)?row.payload.summary.slice(0,3):[],
        created_at:row.created_at,expires_at:row.expires_at});
      if(pending.length===20)break;
    }
    return ok({keys,retention:await retention(q),tripsEnabled,pending});
  }
  if(method!=="POST"||!object(body))return invalid();
  if(body.action==="create"&&"trips" in body)return tripsEnabled?createTripKey(q,ctx,actor,body):invalid();
  if(body.action==="create") {
    if(!exact(body,["action","collection","scopes"])||!id(body.collection)||!Array.isArray(body.scopes)||
       body.scopes.length<1||body.scopes.length>3||new Set(body.scopes).size!==body.scopes.length||
       body.scopes.some(s=>!scopes.includes(s)))return invalid();
    if(!await owns(q,body.collection))return missing();
    const keyId=randomUUID(), key="vb2_"+keyId+"_"+randomBytes(32).toString("base64url");
    await q("insert into voyage_private.v2_keys(id,account,collection,digest,scopes) values($1,$2,$3,$4,$5::text[])",
      [keyId,actor,body.collection,ctx.hash(key),"{"+body.scopes.join(",")+"}"]);
    ctx.keyId=keyId;
    return ok({id:keyId,key});
  }
  if(body.action==="revoke"&&exact(body,["action","id"])&&id(body.id)){
    const rows=await q("update voyage_private.v2_keys set revoked_at=coalesce(revoked_at,now()) where id=$1 and account=$2 returning id",[body.id,actor]);
    if(!rows.length)return missing();
    ctx.keyId=body.id;
    return ok({revoked:true});
  }
  // The website session reviews the immutable content. A connector key can do neither.
  if(["review","approve"].includes(body.action)&&exact(body,["action","previewId","digest"])&&id(body.previewId)){
    const [p]=await q(`select p.id,p.payload,p.digest,p.approved_at,k.id as key_id,k.collection,k.trips
      from voyage_private.v2_previews p join voyage_private.v2_keys k on k.id=p.key_id
      where p.id=$1 and k.account=$2 and k.revoked_at is null and k.expires_at>now()
        and p.expires_at>now() and p.result is null for update of k,p`,[body.previewId,actor]);
    if(!p)return missing();
    if(p.collection?!await owns(q,p.collection):!(tripsEnabled&&await tripsAccessible(q,[p.payload.trip],true)))return missing();
    ctx.keyId=p.key_id;
    if(body.action==="review")return ok({id:p.id,collection:p.collection,trip:p.payload.trip??null,preview:p.payload,digest:p.digest});
    if(body.digest!==p.digest)return conflict();
    await q("update voyage_private.v2_previews set approved_at=now() where id=$1",[p.id]);
    return ok({approved:true});
  }
  return invalid();
}

async function operation(q,key,ctx,method,path,query,body) {
  const has=s=>key.scopes.includes(s);
  const need=()=>reply(403,"SCOPE_REQUIRED");
  if(method==="GET"&&path==="/favorites"){
    if(!has(scopes[0]))return need();
    const limit=query.get("limit")??"20",after=query.get("after");
    if([...query.keys()].some(k=>!["limit","after"].includes(k)||query.getAll(k).length!==1)||
       !/^(?:[1-9]\d?|100)$/.test(limit)||(after!==null&&!id(after)))return invalid();
    const n=Number(limit),items=await q("select * from voyage_private.v2_favorites($1,$2,$3)",[key.collection,after,n+1]);
    return ok({items:items.slice(0,n),next:items.length>n?items[n-1].id:null});
  }
  if(query.size)return invalid();
  if(path==="/favorite-imports/commit"&&method==="POST"){
    if(!exact(body,["previewId","idempotencyKey"])||!id(body.previewId)||!id(body.idempotencyKey))return invalid();
    const [p]=await q(`select *,expires_at>now() fresh from voyage_private.v2_previews
      where id=$1 and key_id=$2 for update`,[body.previewId,key.id]);
    if(!p)return missing();
    if(!has(p.scope))return need();
    const [previous]=await q("select id from voyage_private.v2_previews where key_id=$1 and commit_id=$2",[key.id,body.idempotencyKey]);
    if(previous&&previous.id!==p.id)return conflict();
    if(p.result)return p.commit_id===body.idempotencyKey?ok(p.result):conflict();
    if(!p.approved_at||!p.fresh)return conflict();
    const {mode,target,version,entries}=p.payload;
    const [row]=await q("select voyage_private.v2_apply($1,$2,$3,$4,$5::text::jsonb) result",
      [key.collection,mode,target??null,version??null,JSON.stringify(entries)]);
    if(!row.result)return conflict();
    await q("update voyage_private.v2_previews set commit_id=$2,result=$3::text::jsonb,payload='{}' where id=$1",
      [p.id,body.idempotencyKey,JSON.stringify(row.result)]);
    return ok(row.result);
  }
  const edit=path.match(/^\/favorites\/([0-9a-f-]{36})(\/rating)?$/);
  const dedup=path==="/favorites/duplicates:check";
  let mode="create",scope=scopes[1],target,version,entries;
  if(method==="PATCH"&&edit&&id(edit[1])){
    mode=edit[2]?"rating":"edit";
    if(edit[2])scope=scopes[2];
    if(!has(scope))return need();
    target=edit[1];
    const [current]=await q("select id,version from voyage_private.v2_favorites($1,null,1,$2)",[key.collection,target]);
    if(!current)return missing();
    if(!object(body))return invalid();
    const {version:expected,...values}=body;
    if(expected!==current.version)return conflict();
    version=expected;
    if(edit[2]){
      if(!exact(values,["rating"])||!(values.rating===null||Number.isInteger(values.rating)&&values.rating>=1&&values.rating<=5))return invalid();
      entries=values;
    }else entries=fields(values,false);
    if(!entries)return invalid();
  }else if(method==="POST"&&[dedup?path:"/favorite-imports/preview","/favorites"].includes(path)){
    if(!has(scope))return need();
    const raw=path==="/favorites"?[body]:body?.items;
    if(path!=="/favorites"&&!exact(body,["items"]))return invalid();
    if(!Array.isArray(raw)||!raw.length||raw.length>50)return invalid();
    entries=raw.map(x=>fields(x,true));
    if(entries.some(x=>!x))return invalid();
  }else return missing();
  let duplicates=[];
  if(mode==="create"){
    // These parameters are already JSON text; bind as text before converting to jsonb.
    duplicates=(await q("select voyage_private.v2_duplicates($1,$2::text::jsonb) matches",[key.collection,JSON.stringify(entries)]))[0].matches;
    const seenTitles=new Set(),seenUrls=new Set(),indexes=new Set(duplicates);
    entries.forEach((item,i)=>{const title=item.title.toLowerCase();
      if(seenTitles.has(title)||(item.source_url&&seenUrls.has(item.source_url)))indexes.add(i+1);
      seenTitles.add(title); if(item.source_url)seenUrls.add(item.source_url);
    });
    duplicates=[...indexes].sort((a,b)=>a-b);
  }
  if(dedup)return ok({duplicates});
  const previewId=randomUUID(),payload=JSON.stringify({mode,target,version,entries,duplicates});
  const digest=ctx.hash("preview:"+previewId+":"+payload);
  await q("insert into voyage_private.v2_previews(id,key_id,scope,payload,digest) values($1,$2,$3,$4::text::jsonb,$5)",
    [previewId,key.id,scope,payload,digest]);
  return ok({previewId,digest,duplicates});
}

async function v2({transaction,verify,origin,take,hash,req,path,query,requestId=null,retentionGuard=false,tripsEnabled=false}) {
  const {headers,method,body}=req;
  const manage=path==="/management";
  if(!["GET","POST","PATCH"].includes(method))return reply(405,"METHOD");
  if(method!=="GET"&&(headers["content-type"]?.split(";")[0]!=="application/json"||
     !object(body)||Buffer.byteLength(JSON.stringify(body))>128000))return invalid();
  const source=headers["x-vercel-forwarded-for"]||req.socket?.remoteAddress||"unknown";
  if(!await transaction(q=>take(q,"v2:ip:"+hash(source).slice(0,32),180)))return limited();
  let actor=null;
  if(manage&&!headers["x-api-key"]&&/^Bearer [^\s]{1,4096}$/.test(headers.authorization||"")){
    actor=await verify(headers.authorization);
  }
  const ctx={hash,keyId:null,account:actor};
  const audit=(q,status)=>q("insert into voyage_private.v2_events(key_id,account,operation,status,request_id) values($1,$2,$3,$4,$5)",
    [ctx.keyId,ctx.account,manage?"management":["/favorite-imports/commit","/trip-changes/commit","/expenses/commit"].includes(path)?"commit":method==="GET"?"read":"preview",status,requestId]);
  try{
    return await transaction(async q=>{
      const run=async()=>{
        if(manage){
          if(!id(actor))return denial();
          if(query.size||(method==="POST"&&headers.origin!==origin))return invalid();
          if(!await take(q,"v2:manage:"+actor,30))return limited();
          if(!await active(q,actor))return denial();
          await prune(q);
          return management(q,ctx,actor,method,body,tripsEnabled);
        }
        const token=headers["x-api-key"];
        if(typeof token!=="string"||!/^vb2_.{36}_[\w-]{43}$/.test(token)||!id(token.slice(4,40)))return denial();
        // One lock per key serializes commits, approval and revocation.
        const [key]=await q("select * from voyage_private.v2_keys where id=$1 and revoked_at is null and expires_at>now() for update",
          [token.slice(4,40)]);
        if(!key||!timingSafeEqual(Buffer.from(hash(token)),Buffer.from(key.digest)))return denial();
        ctx.keyId=key.id;ctx.account=key.account;
        const write=method!=="GET";
        if(!await take(q,"v2:"+methodGroup(write)+key.id,write?10:60))return limited();
        if(!await take(q,"v2:account:"+key.account,120))return limited();
        if(!await active(q,key.account))return denial();
        const tripKey=!key.collection;
        if(tripKey&&!tripsEnabled)return denial();
        if(!tripKey&&!await owns(q,key.collection))return denial();
        // Fail closed: no external writes unless scheduled retention is demonstrably running.
        if(write&&retentionGuard&&!(await retention(q)).fresh)return reply(503,"RETENTION_UNVERIFIED");
        if(isTripPath(path))return tripKey?tripOperation(q,key,ctx,method,path,query,body):reply(403,"SCOPE_REQUIRED");
        if(tripKey)return reply(403,"SCOPE_REQUIRED");
        return operation(q,key,ctx,method,path,query,body);
      };
      const result=await run();
      await audit(q,result.status);
      return result;
    });
  }catch(err){
    const status=/^(?:22|23|40)/.test(err?.code||"")?409:503;
    await transaction(q=>audit(q,status));
    return status===409?conflict():reply(503,"UNAVAILABLE");
  }
}
const methodGroup=write=>write?"write:":"read:";
module.exports={v2,maintain,retention,RETENTION_WINDOW_HOURS};
