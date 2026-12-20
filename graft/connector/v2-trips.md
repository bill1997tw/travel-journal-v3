# connector/v2-trips.js

- id · function · L8-L8 — id=x
- reply · function · L10-L10 — reply=(status,code)
- ok · function · L11-L11 — ok=body
- invalid · function · L12-L12 — invalid=()
- missing · function · L13-L13 — missing=()
- conflict · function · L14-L14 — conflict=()
- need · function · L15-L15 — need=()
- object · function · L16-L16 — object=x
- exact · function · L17-L17 — exact=(x,allowed)
- literal · function · L18-L18 — literal=list
- role · function · L19-L19 — role=async(q,trip)
- writable · function · L20-L20 — writable=r
- createTripKey · function · L22-L37 — async function createTripKey(q,ctx,actor,body)
- tripsAccessible · function · L40-L43 — async function tripsAccessible(q,trips,write)
- document · function · L45-L48 — async function document(q,trip)
- tripOperation · function · L50-L145 — async function tripOperation(q,key,ctx,method,path,query,body)
- has · function · L51-L51 — has=s
- isTripPath · function · L146-L146 — isTripPath=path
