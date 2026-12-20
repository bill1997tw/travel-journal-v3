"use strict";
const uuid={type:"string",format:"uuid"};
const version={type:"string",pattern:"^[a-f0-9]{32}$"};
const rating={type:"integer",minimum:1,maximum:5,nullable:true};
const object=(properties,required=[])=>({type:"object",additionalProperties:false,properties,...(required.length?{required}:{})});
const fields={title:{type:"string",minLength:1,maxLength:120},
  kind:{type:"string",enum:["place","food","video","article","note"]},
  source_url:{type:"string",maxLength:2000,description:"HTTP(S) URL or an empty string"},
  location:{type:"string",maxLength:120},notes:{type:"string",maxLength:2000}};
const create=object(fields,["title"]);
const batch=object({items:{type:"array",minItems:1,maxItems:50,items:create}},["items"]);
const duplicates={type:"array",description:"One-based indexes; warnings do not prevent approval or commit",items:{type:"integer",minimum:1,maximum:50}};
const plan=object({previewId:uuid,digest:{type:"string"},duplicates},["previewId","digest","duplicates"]);
const item=object({...fields,id:uuid,personal_rating:rating,version});
const media=schema=>({"application/json":{schema}});
function operation(operationId,scope,summary,response,request,parameters){
  const error=description=>({description,content:media(object({error:{type:"string"},requestId:uuid},["error","requestId"]))});
  return {operationId,summary,description:"Required API key permission: "+scope+".",
    ...(parameters&&{parameters}),
    ...(request&&{requestBody:{required:true,content:media(request)}}),
    responses:{200:{description:"Successful operation",content:media(response)},400:error("Invalid request"),
      401:error("Missing, invalid, expired or revoked key"),403:error("HTTPS or scope required"),
      404:error("Unknown or inaccessible resource"),409:error("Approval is missing, expired, or state has changed"),
      429:{...error("Rate limited"),headers:{"Retry-After":{schema:{type:"integer"}}}},503:error("Disabled or unavailable")}};
}
const id={in:"path",name:"id",required:true,schema:uuid};
const s=(maxLength,extra={})=>({type:"string",maxLength,...extra});
const time=s(13,{pattern:"^((?:[01]\\d|2[0-3]):[0-5]\\d( - (?:[01]\\d|2[0-3]):[0-5]\\d)?)?$"});
const itemFields={title:s(200,{minLength:1}),time,timeType:{type:"string",enum:["fixed","estimated","unset"]},
  type:{type:"string",enum:["sight","food","hotel","bike","train","flight","other"]},address:s(300),
  mapsUrl:s(2000),hours:s(120),highlight:{type:"boolean"}};
const spotFields={name:s(120,{minLength:1}),subtype:s(60),address:s(300),hours:s(120),price:s(60),mapsUrl:s(2000)};
const guideFields={title:s(120,{minLength:1}),kind:{type:"string",enum:["image","video","link","note"]},description:s(2000),
  url:s(2000),region:s(60),dayLabel:s(40),tags:{type:"array",maxItems:12,items:s(30,{minLength:1})}};
const listFields={name:s(120,{minLength:1}),date:s(40),category:s(40),checked:{type:"boolean"}};
const ref=s(80,{minLength:1});
const day={type:"integer",minimum:1,maximum:366};
const pos={type:"integer",minimum:0,maximum:500};
const op=(name,properties,required)=>object({op:{type:"string",enum:[name]},...properties},["op",...required]);
const partial=fieldsSchema=>({...object(fieldsSchema),minProperties:1});
const tripOperations={type:"array",minItems:1,maxItems:50,description:"Applied in order as one atomic change. Deleting is not supported.",
  items:{oneOf:[
    op("addDay",{date:s(40),theme:s(160)},[]),
    op("updateDay",{day,fields:partial({date:s(40),theme:s(160)})},["day","fields"]),
    op("addItem",{day,position:pos,item:object(itemFields,["title"])},["day","item"]),
    op("updateItem",{itemId:ref,fields:partial(itemFields)},["itemId","fields"]),
    op("moveItem",{itemId:ref,toDay:day,position:pos},["itemId","toDay"]),
    op("addAlternative",{group:{type:"string",enum:["sights","restaurants"]},spot:object(spotFields,["name"])},["group","spot"]),
    op("updateAlternative",{group:{type:"string",enum:["sights","restaurants"]},spotId:ref,fields:partial(spotFields)},["group","spotId","fields"]),
    op("addGuide",{guide:object(guideFields,["title"])},["guide"]),
    op("updateGuide",{guideId:ref,fields:partial(guideFields)},["guideId","fields"]),
    op("addListItem",{list:{type:"string",enum:["todo","packing"]},item:object(listFields,["name"])},["list","item"]),
    op("updateListItem",{list:{type:"string",enum:["todo","packing"]},itemId:ref,fields:partial(listFields)},["list","itemId","fields"])
  ]}};
const looseObject={type:"object"};
const expenseCategories=["住宿","交通","餐飲","景點","購物","雜支"];
const expenseFields={amount:{type:"integer",minimum:1,maximum:100000000,description:"Whole TWD, matching the website budget"},
  category:{type:"string",enum:expenseCategories},date:{type:"string",format:"date"},notes:{type:"string",maxLength:500}};
const tripSummary=object({id:uuid,title:{type:"string"},destination:{type:"string",nullable:true},
  start_date:{type:"string",nullable:true},end_date:{type:"string",nullable:true},role:{type:"string"},writable:{type:"boolean"}});
const plan_=object({trip:uuid,role:{type:"string"},revision:{type:"integer"},days:{type:"array",items:looseObject},
  alternatives:looseObject,guides:{type:"array",items:looseObject},todo:{type:"array",items:looseObject},
  packing:{type:"array",items:looseObject}});
function tripPaths(){
  return {
    "/trips":{get:operation("listAuthorizedTrips","trips:read",
      "List the trips this key is authorized for. Ask the user to choose when more than one could match; never guess.",
      object({trips:{type:"array",items:tripSummary}},["trips"]))},
    "/trips/{id}/plan":{get:operation("getTripPlan","trips:read",
      "Read days, items, alternatives, guides and lists with the document revision",plan_,null,[id])},
    "/trips/{id}/change-previews":{post:operation("previewTripChanges","itinerary:write",
      "Preview an atomic itinerary change against the current revision; nothing is written",
      object({previewId:uuid,digest:{type:"string"},summary:{type:"array",items:{type:"string"}},operations:{type:"array",items:looseObject}},
        ["previewId","digest","summary","operations"]),
      object({revision:{type:"integer",minimum:0},operations:tripOperations},["revision","operations"]),[id])},
    "/trip-changes/commit":{post:operation("commitTripChanges","itinerary:write",
      "Commit the exact website-approved preview; 409 if the trip changed since the preview. Retry with the same idempotency key.",
      object({trip:uuid,revision:{type:"integer"}},["trip","revision"]),
      object({previewId:uuid,idempotencyKey:uuid},["previewId","idempotencyKey"]))},
    "/trips/{id}/expenses/preview":{post:operation("previewTripExpense","expenses:write",
      "Preview a new TWD expense dated within the trip. Use the current revision from getTripPlan. Requires exact website approval.",
      object({previewId:uuid,digest:{type:"string"},summary:{type:"array",items:{type:"string"}},
        expense:object({...expenseFields,id:{type:"string"},day:{type:"integer"}},["id","amount","category","date","day","notes"])},
        ["previewId","digest","summary","expense"]),
      object({revision:{type:"integer",minimum:0},...expenseFields},["revision","amount","category","date"]),[id])},
    "/trips/{id}/expenses/edits/preview":{post:operation("previewTripExpenseEdit","expenses:write",
      "Propose updating or deleting one known expense ID. Ask the user for the ID if unknown. Update requires at least one field; delete omits fields. Linked advances require editing on the website. A website user must approve the exact preview before commit.",
      object({previewId:uuid,digest:{type:"string"},summary:{type:"array",items:{type:"string"}}},["previewId","digest","summary"]),
      object({revision:{type:"integer",minimum:0},action:{type:"string",enum:["update","delete"]},
        expenseId:{type:"string",pattern:"^[A-Za-z0-9_-]{1,96}$"},fields:object(expenseFields)},["revision","action","expenseId"]),[id])},
    "/expenses/commit":{post:operation("commitTripExpense","expenses:write",
      "Append the exact approved expense to the trip budget. Retry with the same idempotency key.",
      object({trip:uuid,revision:{type:"integer"}},["trip","revision"]),
      object({previewId:uuid,idempotencyKey:uuid},["previewId","idempotencyKey"]))}
  };
}
function v2Spec(origin,{productionMode=false,tripsEnabled=false}={}){
  return {openapi:"3.0.3",info:{title:productionMode?"Voyage Book – Collection Connector":"Voyage Book QA – Collection Connector",version:"2.0.0",
    description:(productionMode?"Production access requires an enabled deployment and a scoped "+(tripsEnabled?"collection or trip":"collection")+" key.":"Only the isolated QA deployment supports this API.")+" Every write requires a verified website owner to approve the exact preview before commit."},
    servers:[{url:origin+"/api/v2"}],security:[{ApiKey:[]}],
    components:{securitySchemes:{ApiKey:{type:"apiKey",in:"header",name:"X-API-Key"}}},
    paths:{
      "/favorites":{
        get:operation("listCollectionFavorites","favorites:read","Read scoped favorites",
          object({items:{type:"array",items:item},next:{...uuid,nullable:true}},["items","next"]),null,
          [{in:"query",name:"limit",schema:{type:"integer",minimum:1,maximum:100,default:20}},{in:"query",name:"after",schema:uuid}]),
        post:operation("previewFavoriteCreate","favorites:write","Preview one new favorite",plan,create)
      },
      "/favorites/{id}":{patch:operation("previewFavoriteEdit","favorites:write","Preview an edit",
        plan,{...object({...fields,version},["version"]),minProperties:2},[id])},
      "/favorites/{id}/rating":{patch:operation("previewFavoriteRating","rating:write","Preview a user-supplied rating or clear it",
        plan,object({rating,version},["rating","version"]),[id])},
      "/favorites/duplicates:check":{post:operation("checkFavoriteDuplicates","favorites:write","Check duplicate hints without writing",
        object({duplicates},["duplicates"]),batch)},
      "/favorite-imports/preview":{post:operation("previewFavoritesBatch","favorites:write","Preview an atomic batch",plan,batch)},
      "/favorite-imports/commit":{post:operation("commitFavoritePreview","the permission used to create the preview",
        "Commit the exact approved preview; retry with the same idempotency key",
        object({ids:{type:"array",items:uuid}},["ids"]),object({previewId:uuid,idempotencyKey:uuid},["previewId","idempotencyKey"]))},
      ...(tripsEnabled?tripPaths():{})
    }};
}
module.exports={v2Spec,expenseCategories};
