"use strict";

// /s/<token> → a tiny page with Open Graph tags so a shared link shows the
// trip title, dates and cover when pasted into LINE, then forwards the browser
// to the normal guest reader at /?share=<token>.
// It shows only the title, location, dates and cover of the shared trip. The
// token-checked server read (loadShareContext) supplies the cover; uploaded
// covers go through the same token-checked media proxy as the guest page. If
// that read is unavailable it falls back to the public guest RPC
// (get_trip_by_guest_readonly_token) with the default image. Invalid, revoked
// or expired tokens and any failure get the generic site card.
const { loadShareContext, guestMediaUrl } = require("./_guest-share-access");
const SHARE_TOKEN_PATTERN = /^[0-9a-f]{64}$/;
const PUBLIC_KEY_PATTERN = /^(sb_publishable_[A-Za-z0-9_-]{10,200}|eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/;

const SITE_TITLE = "悠遊小本本 Voyage Book";
const SITE_DESCRIPTION = "您的專屬旅行規劃與分帳管家：行程、帳本、行李清單一次搞定。";
const DEFAULT_IMAGE_PATH = "/assets/kyoto_street.png";
const HOST_PATTERN = /^[a-z0-9.-]+(?::\d{1,5})?$/i;

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
  })[ch]);
}

function clip(value, max) {
  const text = String(value ?? "").replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function requestOrigin(req) {
  const host = String(req.headers?.["x-forwarded-host"] || req.headers?.host || "").split(",")[0].trim();
  if (!HOST_PATTERN.test(host)) return "";
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host);
  return `${local ? "http" : "https"}://${host}`;
}

function coverImageUrl(source, origin, token = "") {
  const value = String(source || "").trim();
  if (token && value.startsWith("storage://")) return `${origin}${guestMediaUrl(token, "trip:cover")}`;
  if (/^assets\/[a-z0-9._-]+\.(png|jpe?g|webp)$/i.test(value)) return `${origin}/${value}`;
  try {
    const url = new URL(value);
    if (url.protocol === "https:") return url.toString();
  } catch {
    // data: URLs and anything else fall back to the default image.
  }
  return `${origin}${DEFAULT_IMAGE_PATH}`;
}

function describeTrip(trip) {
  const parts = [];
  const location = clip(trip.location, 40);
  const dates = clip(trip.dateRange || trip.date, 30);
  const days = Number(trip.duration);
  if (location) parts.push(`📍 ${location}`);
  if (dates) parts.push(`📅 ${dates}${Number.isSafeInteger(days) && days > 0 ? `（${days} 天）` : ""}`);
  parts.push("點開查看行程（唯讀分享，免登入）");
  return parts.join(" ｜ ");
}

function renderPage({ title, description, image, url, target }) {
  const t = escapeHtml(title);
  const d = escapeHtml(description);
  const i = escapeHtml(image);
  const u = escapeHtml(url);
  const go = escapeHtml(target);
  return `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="referrer" content="no-referrer">
<title>${t}</title>
<meta name="description" content="${d}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${escapeHtml(SITE_TITLE)}">
<meta property="og:title" content="${t}">
<meta property="og:description" content="${d}">
<meta property="og:image" content="${i}">
<meta property="og:url" content="${u}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${t}">
<meta name="twitter:description" content="${d}">
<meta name="twitter:image" content="${i}">
<meta http-equiv="refresh" content="0; url=${go}">
</head>
<body>
<p>正在開啟旅程… <a href="${go}">若沒有自動開啟，請點這裡</a></p>
<script>location.replace(${JSON.stringify(target).replace(/</g, "\\u003c")});</script>
</body>
</html>`;
}

function normalizeUrl(value) {
  return String(value || "").trim().replace(/\/+$/, "");
}

// The publishable key is public (it ships in supabase-config.js). Read it from
// this environment's own production site and only trust it when its Supabase
// URL matches this function's SUPABASE_URL. Other environments use
// SUPABASE_PUBLISHABLE_KEY when set, otherwise the generic card.
async function resolvePublicConfig(env, fetchImpl) {
  const supabaseUrl = normalizeUrl(env.SUPABASE_URL);
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(supabaseUrl)) return null;
  const explicitKey = String(env.SUPABASE_PUBLISHABLE_KEY || "").trim();
  if (PUBLIC_KEY_PATTERN.test(explicitKey)) return { supabaseUrl, key: explicitKey };
  const host = String(env.VERCEL_PROJECT_PRODUCTION_URL || "").trim();
  if (env.VERCEL_ENV !== "production" || !/^[a-z0-9.-]+$/i.test(host)) return null;
  const response = await fetchImpl(`https://${host}/supabase-config.js`, { headers: { Accept: "application/javascript" } });
  if (!response.ok) return null;
  const text = await response.text();
  const url = normalizeUrl(text.match(/\burl:\s*"([^"]+)"/)?.[1]);
  const key = text.match(/\b(?:publishableKey|anonKey):\s*"([^"]+)"/)?.[1] || "";
  if (url !== supabaseUrl || !PUBLIC_KEY_PATTERN.test(key)) return null;
  return { supabaseUrl, key };
}

async function loadSharedTrip(token, options = {}) {
  const fetchImpl = options.fetchImpl || fetch;
  const config = options.publicConfig || await resolvePublicConfig(options.env || process.env, fetchImpl);
  if (!config) return null;
  const response = await fetchImpl(`${config.supabaseUrl}/rest/v1/rpc/get_trip_by_guest_readonly_token`, {
    method: "POST",
    headers: { apikey: config.key, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ raw_token: token })
  });
  if (!response.ok) return null;
  const data = await response.json().catch(() => null);
  return data?.ok === true && data.trip && typeof data.trip === "object" ? data.trip : null;
}

async function buildPreview(token, origin, options = {}) {
  const valid = SHARE_TOKEN_PATTERN.test(token);
  const target = valid ? `${origin}/?share=${token}` : `${origin}/`;
  const generic = {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    image: `${origin}${DEFAULT_IMAGE_PATH}`,
    url: target,
    target
  };
  if (!valid) return generic;
  try {
    let trip = null;
    let image = "";
    const context = await loadShareContext(token, {
      env: options.env, fetchImpl: options.fetchImpl, config: options.serverConfig
    }).catch(() => ({ ok: false, status: 503 }));
    if (context.ok) {
      trip = context.sourceTrip;
      image = coverImageUrl(trip.image, origin, token);
    } else if (context.status === 404) {
      return generic;
    } else {
      trip = await loadSharedTrip(token, options);
      image = coverImageUrl(trip?.image, origin);
    }
    if (!trip) return generic;
    return {
      title: `${clip(trip.title, 60) || "旅程分享"}｜${SITE_TITLE}`,
      description: describeTrip(trip),
      image,
      url: `${origin}/s/${token}`,
      target
    };
  } catch {
    return generic;
  }
}

async function handler(req, res, options = {}) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.setHeader("Referrer-Policy", "no-referrer");
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return res.status(405).send("method_not_allowed");
  }
  const origin = requestOrigin(req);
  if (!origin) return res.status(400).send("bad_request");
  const token = String(req.query?.token || "").trim().toLowerCase();
  const page = await buildPreview(token, origin, options);
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  return res.status(200).send(renderPage(page));
}

module.exports = handler;
module.exports.buildPreview = buildPreview;
module.exports.renderPage = renderPage;
module.exports.coverImageUrl = coverImageUrl;
