# connector/v2-trips.js

- id · function · L7-L7 — id=x
- reply · function · L9-L9 — reply=(status,code)
- ok · function · L10-L10 — ok=body
- invalid · function · L11-L11 — invalid=()
- missing · function · L12-L12 — missing=()
- conflict · function · L13-L13 — conflict=()
- need · function · L14-L14 — need=()
- object · function · L15-L15 — object=x
- exact · function · L16-L16 — exact=(x,allowed)
- literal · function · L17-L17 — literal=list
- role · function · L18-L18 — role=async(q,trip)
- writable · function · L19-L19 — writable=r
- createTripKey · function · L21-L36 — async function createTripKey(q,ctx,actor,body)
- tripsAccessible · function · L39-L42 — async function tripsAccessible(q,trips,write)
- document · function · L44-L47 — async function document(q,trip)
- tripOperation · function · L49-L114 — async function tripOperation(q,key,ctx,method,path,query,body)
- has · function · L50-L50 — has=s
- isTripPath · function · L115-L115 — isTripPath=path
