"use strict";
// Phase 3: projection and deterministic, validated edits of a trip document.
// Never returns ledger, tickets, repayment, media paths or free-text item content.
const {randomUUID,randomInt}=require("node:crypto");
const ITEM_TYPES=["sight","food","hotel","bike","train","flight","other"];
const TIME_TYPES=["fixed","estimated","unset"];
const GUIDE_KINDS=["image","video","link","note"];
const GROUPS=["sights","restaurants"];
const LISTS=["todo","packing"];
const MAX_OPERATIONS=50;
const HHMM="(?:[01]\\d|2[0-3]):[0-5]\\d";
const TIME=new RegExp("^(?:"+HHMM+"(?: - "+HHMM+")?)?$");
const object=x=>x&&typeof x==="object"&&!Array.isArray(x);
const exact=(x,allowed,required=[])=>object(x)&&Object.keys(x).every(k=>allowed.includes(k))&&required.every(k=>k in x);
const str=v=>typeof v==="string"?v:"";
const arr=v=>Array.isArray(v)?v:[];

class Invalid extends Error {}
const fail=()=>{throw new Invalid("invalid");};

function text(v,max,{required=false}={}) {
  if(typeof v!=="string"||v.length>max||v.includes("\u0000"))fail();
  const s=v.trim();
  if(required&&!s)fail();
  return s;
}
function url(v) {
  const s=text(v,2000);
  if(!s)return "";
  try{const u=new URL(s);if(!["https:","http:"].includes(u.protocol)||u.username||u.password)fail();}catch(e){if(e instanceof Invalid)throw e;fail();}
  return s;
}
const bool=v=>typeof v==="boolean"?v:fail();
const oneOf=(v,list)=>list.includes(v)?v:fail();
const SCHEMAS={
  item:{title:v=>text(v,200,{required:true}),time:v=>{const s=text(v,24);return TIME.test(s)?s:fail();},
    timeType:v=>oneOf(v,TIME_TYPES),type:v=>oneOf(v,ITEM_TYPES),address:v=>text(v,300),
    mapsUrl:url,hours:v=>text(v,120),highlight:bool},
  day:{date:v=>text(v,40),theme:v=>text(v,160)},
  spot:{name:v=>text(v,120,{required:true}),subtype:v=>text(v,60),address:v=>text(v,300),
    hours:v=>text(v,120),price:v=>text(v,60),mapsUrl:url},
  guide:{title:v=>text(v,120,{required:true}),kind:v=>oneOf(v,GUIDE_KINDS),description:v=>text(v,2000),
    url,region:v=>text(v,60),dayLabel:v=>text(v,40),
    tags:v=>{if(!Array.isArray(v)||v.length>12)fail();return v.map(t=>text(t,30,{required:true}));}},
  todo:{name:v=>text(v,120,{required:true}),date:v=>text(v,40),checked:bool},
  packing:{name:v=>text(v,120,{required:true}),category:v=>text(v,40),checked:bool}
};
const REQUIRED={item:["title"],day:[],spot:["name"],guide:["title"],todo:["name"],packing:["name"]};
function values(kind,input,creating) {
  const schema=SCHEMAS[kind];
  if(!object(input)||!Object.keys(input).every(k=>k in schema))fail();
  if(creating?!REQUIRED[kind].every(k=>k in input):!Object.keys(input).length)fail();
  return Object.fromEntries(Object.entries(input).map(([k,v])=>[k,schema[k](v)]));
}

function root(state) {
  if(!object(state))fail();
  return object(state.trip)?state.trip:state;
}
const dayNumber=(d,i)=>/^[1-9]\d{0,5}$/.test(String(d?.dayNum))?Number(d.dayNum):i+1;

function project(state) {
  const trip=root(state);
  const days=arr(trip.itinerary?.days).filter(object);
  const spot=s=>({id:String(s.id??""),name:str(s.name),subtype:str(s.subtype),address:str(s.address),
    hours:str(s.hours),price:str(s.price),mapsUrl:str(s.mapsUrl)});
  return {
    days:days.map((d,i)=>({day:dayNumber(d,i),date:str(d.date),theme:str(d.theme),
      items:arr(d.items).filter(object).map(x=>({id:String(x.id??""),time:str(x.time),
        timeType:TIME_TYPES.includes(x.timeType)?x.timeType:(str(x.time)?"estimated":"unset"),
        title:str(x.title),type:str(x.type),address:str(x.address),mapsUrl:str(x.mapsUrl),
        hours:str(x.hours),highlight:x.highlight===true}))})),
    alternatives:Object.fromEntries(GROUPS.map(g=>[g,arr(trip.alternativeSpots?.[g]).filter(object).map(spot)])),
    guides:arr(trip.guides).filter(object).map(g=>({id:String(g.id??""),kind:GUIDE_KINDS.includes(g.kind)?g.kind:"note",
      title:str(g.title),description:str(g.description),url:str(g.url),region:str(g.region),
      tags:arr(g.tags).filter(t=>typeof t==="string"),dayLabel:str(g.dayLabel)})),
    todo:arr(trip.todoList).filter(object).map(t=>({id:String(t.id??""),name:str(t.name),date:str(t.date),checked:t.checked===true})),
    packing:arr(trip.packingList).filter(object).map(t=>({id:String(t.id??""),name:str(t.name),category:str(t.category),checked:t.checked===true}))
  };
}

// Validates shape and assigns ids once, at preview time, so approval shows exactly what commit writes.
const OPS={
  addDay:["date","theme"],updateDay:["day","fields"],
  addItem:["day","position","item"],updateItem:["itemId","fields"],moveItem:["itemId","toDay","position"],
  addAlternative:["group","spot"],updateAlternative:["group","spotId","fields"],
  addGuide:["guide"],updateGuide:["guideId","fields"],
  addListItem:["list","item"],updateListItem:["list","itemId","fields"]
};
const position=v=>v===undefined?undefined:(Number.isInteger(v)&&v>=0&&v<=500?v:fail());
const day=v=>Number.isInteger(v)&&v>=1&&v<=366?v:fail();
const ref=v=>typeof v==="string"&&v.length>=1&&v.length<=80?v:fail();
function resolve(operations,{now=()=>Date.now(),uuid=randomUUID,small=()=>randomInt(1000)}={}) {
  if(!Array.isArray(operations)||!operations.length||operations.length>MAX_OPERATIONS)fail();
  return operations.map(raw=>{
    if(!object(raw)||!(raw.op in OPS)||!exact(raw,["op",...OPS[raw.op]]))fail();
    const op=raw.op;
    switch(op){
      case "addDay":{const v=values("day",{...("date" in raw&&{date:raw.date}),...("theme" in raw&&{theme:raw.theme})},true);return {op,...v};}
      case "updateDay":return {op,day:day(raw.day),fields:values("day",raw.fields,false)};
      case "addItem":{if(!("day" in raw&&"item" in raw))fail();
        return {op,day:day(raw.day),position:position(raw.position),item:{id:"sche-api-"+uuid(),...values("item",raw.item,true)}};}
      case "updateItem":return {op,itemId:ref(raw.itemId),fields:values("item",raw.fields,false)};
      case "moveItem":{if(!("toDay" in raw))fail();return {op,itemId:ref(raw.itemId),toDay:day(raw.toDay),position:position(raw.position)};}
      case "addAlternative":return {op,group:oneOf(raw.group,GROUPS),spot:{id:"alt-api-"+uuid(),...values("spot",raw.spot,true)}};
      case "updateAlternative":return {op,group:oneOf(raw.group,GROUPS),spotId:ref(raw.spotId),fields:values("spot",raw.fields,false)};
      case "addGuide":return {op,guide:{id:"guide-api-"+uuid(),...values("guide",raw.guide,true)}};
      case "updateGuide":return {op,guideId:ref(raw.guideId),fields:values("guide",raw.fields,false)};
      case "addListItem":{const list=oneOf(raw.list,LISTS);
        // The website addresses list rows by numeric id in inline handlers.
        return {op,list,item:{id:now()*1000+small(),...values(list,raw.item,true)}};}
      case "updateListItem":{const list=oneOf(raw.list,LISTS);return {op,list,itemId:ref(raw.itemId),fields:values(list,raw.fields,false)};}
    }
    return fail();
  });
}

function ensureDay(trip,n,create) {
  if(!object(trip.itinerary))trip.itinerary={title:str(trip.title),dates:str(trip.dateRange||trip.date),days:[]};
  if(!Array.isArray(trip.itinerary.days))trip.itinerary.days=[];
  const days=trip.itinerary.days;
  let found=days.find((d,i)=>object(d)&&dayNumber(d,i)===n);
  if(!found&&create){
    found={dayNum:n,date:"Day "+n,theme:"自由行程",desc:"",items:[]};
    days.push(found);days.sort((a,b)=>(a?.dayNum||0)-(b?.dayNum||0));
  }
  if(found&&!Array.isArray(found.items))found.items=[];
  return found;
}
function findItem(trip,id) {
  for(const d of arr(trip.itinerary?.days)){
    if(!object(d))continue;
    const i=arr(d.items).findIndex(x=>object(x)&&String(x.id)===id);
    if(i>=0)return {day:d,index:i};
  }
  return null;
}
const insert=(list,value,at)=>{if(at===undefined||at>=list.length)list.push(value);else list.splice(at,0,value);};
const stamp=()=>new Date().toISOString();

// Applies resolved operations to a deep copy; throws Invalid if any target is missing (whole batch rejected).
function apply(state,resolved) {
  const copy=structuredClone(state);
  const trip=root(copy);
  const summary=[];
  for(const o of resolved){
    switch(o.op){
      case "addDay":{
        const days=arr(trip.itinerary?.days);
        const n=days.reduce((m,d,i)=>Math.max(m,dayNumber(d,i)),0)+1;
        if(n>366)fail();
        const d=ensureDay(trip,n,true);
        if("date" in o)d.date=o.date; if("theme" in o)d.theme=o.theme;
        summary.push("新增第 "+n+" 天");break;}
      case "updateDay":{const d=ensureDay(trip,o.day,false)||fail();Object.assign(d,o.fields);summary.push("修改第 "+o.day+" 天");break;}
      case "addItem":{
        if(findItem(trip,o.item.id))fail();
        const d=ensureDay(trip,o.day,false)||fail();
        const {id,...rest}=o.item;
        const item={id,time:"",timeType:rest.time?"estimated":"unset",title:"",type:"sight",content:"",
          highlight:false,mapsUrl:"",address:"",rating:"",hours:"",...rest};
        insert(d.items,item,o.position);summary.push("第 "+o.day+" 天新增「"+item.title+"」");break;}
      case "updateItem":{const f=findItem(trip,o.itemId)||fail();Object.assign(f.day.items[f.index],o.fields);
        summary.push("修改行程「"+f.day.items[f.index].title+"」");break;}
      case "moveItem":{const f=findItem(trip,o.itemId)||fail();const target=ensureDay(trip,o.toDay,false)||fail();
        const [item]=f.day.items.splice(f.index,1);insert(target.items,item,o.position);
        summary.push("移動「"+item.title+"」到第 "+o.toDay+" 天");break;}
      case "addAlternative":{
        if(!object(trip.alternativeSpots))trip.alternativeSpots={sights:[],restaurants:[]};
        if(!Array.isArray(trip.alternativeSpots[o.group]))trip.alternativeSpots[o.group]=[];
        trip.alternativeSpots[o.group].push({notes:"",rating:"",...o.spot});
        summary.push("新增備案「"+o.spot.name+"」");break;}
      case "updateAlternative":{const s=arr(trip.alternativeSpots?.[o.group]).find(x=>object(x)&&String(x.id)===o.spotId)||fail();
        Object.assign(s,o.fields);summary.push("修改備案「"+s.name+"」");break;}
      case "addGuide":{if(!Array.isArray(trip.guides))trip.guides=[];
        const at=stamp();
        trip.guides.push({kind:"note",description:"",url:"",coverUrl:"",region:"",tags:[],dayLabel:"",
          favoriteSnapshotId:"",coverStoragePath:"",...o.guide,createdAt:at,updatedAt:at});
        summary.push("新增攻略「"+o.guide.title+"」");break;}
      case "updateGuide":{const g=arr(trip.guides).find(x=>object(x)&&String(x.id)===o.guideId)||fail();
        Object.assign(g,o.fields,{updatedAt:stamp()});summary.push("修改攻略「"+g.title+"」");break;}
      case "addListItem":{const key=o.list==="todo"?"todoList":"packingList";
        if(!Array.isArray(trip[key]))trip[key]=[];
        const item=o.list==="todo"?{date:"",checked:false,...o.item}:{category:"其他",checked:false,...o.item};
        trip[key].push(item);
        if(o.list==="packing"&&Array.isArray(trip.packingCategories)&&!trip.packingCategories.includes(item.category))
          trip.packingCategories.push(item.category);
        summary.push((o.list==="todo"?"新增待辦「":"新增打包「")+item.name+"」");break;}
      case "updateListItem":{const key=o.list==="todo"?"todoList":"packingList";
        const t=arr(trip[key]).find(x=>object(x)&&String(x.id)===o.itemId)||fail();
        Object.assign(t,o.fields);summary.push("修改清單「"+t.name+"」");break;}
      default:fail();
    }
  }
  return {state:copy,summary};
}
module.exports={project,resolve,apply,Invalid,MAX_OPERATIONS,ITEM_TYPES,TIME_TYPES,GUIDE_KINDS};
