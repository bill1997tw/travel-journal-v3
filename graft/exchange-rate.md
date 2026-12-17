# exchange-rate.js

- clone · function · L29-L31 — function clone(value)
- normalizeRates · function · L33-L49 — function normalizeRates(rates)
- normalizeTimestamp · function · L51-L57 — function normalizeTimestamp(value, fallback)
- normalizeApiResponse · function · L59-L78 — function normalizeApiResponse(payload, now = new Date())
- fallbackSnapshot · function · L80-L89 — function fallbackSnapshot()
- saveSnapshot · function · L91-L99 — function saveSnapshot(storage, snapshot)
- loadSnapshot · function · L101-L120 — function loadSnapshot(storage, now = new Date())
- convertReference · function · L122-L134 — function convertReference(amount, fromCurrency, toCurrency, snapshot)
- createRateAudit · function · L136-L151 — function createRateAudit(snapshot, quoteCurrency)
