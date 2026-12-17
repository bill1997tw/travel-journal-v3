# connector/handler.js

- validId · function · L6-L6 — validId = x
- error · function · L7-L7 — error = (status,code)
- ok · function · L8-L8 — ok = body
- digest · function · L9-L9 — digest = (pepper,value)
- deny · function · L10-L10 — deny = ()
- missing · function · L11-L11 — missing = ()
- invalid · function · L12-L12 — invalid = ()
- limited · function · L13-L13 — limited = ()
- take · function · L14-L20 — async function take(q,bucket,limit)
- manage · function · L22-L58 — async function manage(q,ctx,method,body)
- arrayLiteral · function · L60-L60 — arrayLiteral = list
- read · function · L62-L84 — async function read(q,ctx,route,query,key)
- page · function · L72-L72 — page = rows
- createHandler · function · L86-L190 — function createHandler({transaction,verify,pepper,origin,v2Enabled=false})
- send · function · L93-L97 — send = ({status,body})
- hash · function · L135-L135 — hash=str
- run · function · L145-L172 — run=async q
- audit · function · L173-L174 — audit=(q,status)
