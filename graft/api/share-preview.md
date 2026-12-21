# api/share-preview.js

- escapeHtml · function · L21-L25 — function escapeHtml(value)
- clip · function · L27-L30 — function clip(value, max)
- requestOrigin · function · L32-L37 — function requestOrigin(req)
- coverImageUrl · function · L39-L50 — function coverImageUrl(source, origin, token = "")
- describeTrip · function · L52-L61 — function describeTrip(trip)
- renderPage · function · L63-L95 — function renderPage({ title, description, image, url, target })
- normalizeUrl · function · L97-L99 — function normalizeUrl(value)
- resolvePublicConfig · function · L105-L119 — async function resolvePublicConfig(env, fetchImpl)
- loadSharedTrip · function · L121-L133 — async function loadSharedTrip(token, options = {})
- buildPreview · function · L135-L172 — async function buildPreview(token, origin, options = {})
- handler · function · L174-L188 — async function handler(req, res, options = {})
