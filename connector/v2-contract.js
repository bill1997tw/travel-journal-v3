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
function v2Spec(origin,{productionMode=false}={}){
  return {openapi:"3.0.3",info:{title:productionMode?"Voyage Book – Collection Connector":"Voyage Book QA – Collection Connector",version:"2.0.0",
    description:(productionMode?"Production access requires an enabled deployment and a scoped collection key.":"Only the isolated QA deployment supports this API.")+" Every write requires a verified website owner to approve the exact preview before commit."},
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
        object({ids:{type:"array",items:uuid}},["ids"]),object({previewId:uuid,idempotencyKey:uuid},["previewId","idempotencyKey"]))}
    }};
}
module.exports={v2Spec};
