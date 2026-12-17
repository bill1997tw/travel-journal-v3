# account-lifecycle.js

- AccountLifecycleError · class · L8-L17 — class AccountLifecycleError extends Error
- constructor · method · L9-L16 — constructor(code, options = {})
- assertClient · function · L19-L27 — function assertClient(client)
- assertNonEmpty · function · L29-L34 — function assertNonEmpty(value, field)
- assertBoolean · function · L36-L41 — function assertBoolean(value, field)
- assertCount · function · L43-L48 — function assertCount(value, field)
- assertActionResult · function · L50-L55 — function assertActionResult(data, action)
- normalizeStatus · function · L57-L126 — function normalizeStatus(data)
- callRpc · function · L128-L132 — async function callRpc(client, name, payload)
- readJsonResponse · function · L134-L143 — async function readJsonResponse(response)
- createAccountLifecycle · function · L145-L305 — function createAccountLifecycle(client, options = {})
- getStatus · method · L155-L161 — async getStatus()
- retire · method · L163-L184 — async retire(confirmationText)
- restore · method · L186-L200 — async restore()
- requestPermanentDeletion · method · L202-L220 — async requestPermanentDeletion(confirmationText)
- cancelPermanentDeletion · method · L222-L232 — async cancelPermanentDeletion()
- completePermanentDeletion · method · L234-L303 — async completePermanentDeletion(retirementId)
