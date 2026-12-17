# api/account-deletion-recovery.js

- sendJson · function · L7-L11 — function sendJson(res, statusCode, payload)
- readHeader · function · L13-L16 — function readHeader(req, name)
- safeEqual · function · L18-L23 — function safeEqual(left, right)
- isAuthorizedCronRequest · function · L25-L28 — function isAuthorizedCronRequest(req, cronSecret)
- getRecoveryConfig · function · L30-L42 — function getRecoveryConfig(env = process.env)
- createServiceHeaders · function · L44-L50 — function createServiceHeaders(serviceRoleKey, extra = {})
- readPayload · function · L52-L60 — async function readPayload(response)
- listProcessingDeletions · function · L62-L83 — async function listProcessingDeletions(config, fetchImpl)
- authUserExists · function · L85-L96 — async function authUserExists(config, userId, fetchImpl)
- callServiceRpc · function · L98-L113 — async function callServiceRpc(config, functionName, record, fetchImpl)
- recoverRecord · function · L115-L133 — async function recoverRecord(config, record, fetchImpl)
- handler · function · L135-L177 — async function handler(req, res)
