"use strict";
// 分享連結預覽：LINE 貼上 /s/<token> 會看到標題、地點與日期；只用唯讀分享本來就公開的資料。
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const handler = require("../api/share-preview.js");
const access = require("../api/_guest-share-access.js");

const TOKEN = "a".repeat(64);
const origin = "https://travel-journal-v3.vercel.app";
const SUPA = "https://fixtureref.supabase.co";
const KEY = "sb_publishable_fixtureonlykey123";
const env = { VERCEL_ENV: "production", VERCEL_PROJECT_PRODUCTION_URL: "travel-journal-v3.vercel.app", SUPABASE_URL: SUPA };

// The guest RPC only ever returns the public projection.
const publicTrip = { title: "東京 <賞楓> 之旅", location: "日本 東京", dateRange: "11/20 - 11/24", duration: 5, itinerary: { days: [] } };

function fakeFetch({ rpc = { ok: true, trip: publicTrip }, configUrl = SUPA, rpcStatus = 200 } = {}) {
  const calls = [];
  const impl = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    if (String(url).endsWith("/supabase-config.js")) {
      return { ok: true, text: async () => `window.VOYAGE_SUPABASE_CONFIG = {\n  url: "${configUrl}",\n  publishableKey: "${KEY}",\n};` };
    }
    return { ok: rpcStatus === 200, json: async () => rpc };
  };
  impl.calls = calls;
  return impl;
}

function run(req, options) {
  const res = {
    headers: {}, statusCode: 0, body: "",
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    status(code) { this.statusCode = code; return this; },
    send(body) { this.body = body; return this; }
  };
  return handler(req, res, options).then(() => res);
}
const get = token => ({ method: "GET", headers: { host: "travel-journal-v3.vercel.app" }, query: { token } });

test("a valid share shows title, location and dates via the public guest RPC", async () => {
  const fetchImpl = fakeFetch();
  const res = await run(get(TOKEN), { env, fetchImpl });
  assert.equal(res.statusCode, 200);
  assert.equal(res.headers["cache-control"], "no-store");
  assert.match(res.headers["x-robots-tag"], /noindex/);
  assert.match(res.body, /<meta property="og:title" content="東京 &lt;賞楓&gt; 之旅｜悠遊小本本 Voyage Book">/);
  assert.match(res.body, /og:description" content="📍 日本 東京 ｜ 📅 11\/20 - 11\/24（5 天）/);
  assert.ok(res.body.includes(`og:image" content="${origin}/assets/kyoto_street.png"`));
  assert.ok(res.body.includes(`location.replace("${origin}/?share=${TOKEN}")`));
  const rpcCall = fetchImpl.calls.find(call => call.url.includes("/rpc/"));
  assert.equal(rpcCall.url, `${SUPA}/rest/v1/rpc/get_trip_by_guest_readonly_token`);
  assert.equal(rpcCall.init.headers.apikey, KEY, "uses the public key, never a service key");
  assert.deepEqual(JSON.parse(rpcCall.init.body), { raw_token: TOKEN });
});

test("revoked/expired tokens, bad tokens, RPC errors and mismatched config all give the generic card", async () => {
  const cases = [
    [TOKEN, fakeFetch({ rpc: { ok: false, error: "invalid_or_expired" } })],
    [TOKEN, fakeFetch({ rpcStatus: 500 })],
    [TOKEN, fakeFetch({ configUrl: "https://otherref.supabase.co" })],
    [TOKEN, async () => { throw new Error("down"); }],
    ["not-a-token", fakeFetch()]
  ];
  for (const [token, fetchImpl] of cases) {
    const res = await run(get(token), { env, fetchImpl });
    assert.equal(res.statusCode, 200);
    assert.match(res.body, /og:title" content="悠遊小本本 Voyage Book"/);
    assert.ok(!res.body.includes("東京"));
  }
  const res = await run(get("not-a-token"), { env, fetchImpl: fakeFetch() });
  assert.ok(res.body.includes(`location.replace("${origin}/")`));
});

test("outside production without an explicit public key nothing is fetched", async () => {
  const fetchImpl = fakeFetch();
  const res = await run(get(TOKEN), { env: { ...env, VERCEL_ENV: "preview" }, fetchImpl });
  assert.match(res.body, /og:title" content="悠遊小本本 Voyage Book"/);
  assert.equal(fetchImpl.calls.length, 0);
});

test("cover sources: bundled asset, public https, everything else default; bad host rejected", async () => {
  assert.equal(handler.coverImageUrl("assets/paris_cafe.png", origin), `${origin}/assets/paris_cafe.png`);
  assert.equal(handler.coverImageUrl("https://img.example/c.jpg", origin), "https://img.example/c.jpg");
  assert.equal(handler.coverImageUrl("storage://travel-assets/a/trips/b/c.jpg", origin), `${origin}/assets/kyoto_street.png`, "no token: default");
  assert.equal(handler.coverImageUrl("data:image/png;base64,AAAA", origin), `${origin}/assets/kyoto_street.png`);
  assert.equal(handler.coverImageUrl("http://insecure.example/c.jpg", origin), `${origin}/assets/kyoto_street.png`);
  const res = await run({ method: "GET", headers: { host: "evil.example\"><script>" }, query: { token: TOKEN } }, { env, fetchImpl: fakeFetch() });
  assert.equal(res.statusCode, 400);
});

const TRIP_ID = "11111111-1111-4111-8111-111111111111";
const serverConfig = { supabaseUrl: SUPA, serviceRoleKey: "fixture-service-key" };
function serverFetch(sourceTrip, share = {}) {
  return async url => {
    const table = new URL(url).pathname.split("/").pop();
    const rows = {
      trip_guest_shares: [{ trip_id: TRIP_ID, include_ledger: false, expires_at: null, revoked_at: null, ...share }],
      trips: [{ id: TRIP_ID, owner_id: "o", archived_at: null }],
      trip_documents: [{ state: { trip: sourceTrip }, revision: 1 }]
    }[table];
    if (!rows) throw new Error("unexpected request " + url);
    return { ok: true, json: async () => rows };
  };
}
const fullTrip = {
  ...publicTrip, id: "trip-1", image: `storage://travel-assets/${TRIP_ID}/trips/${TRIP_ID}/22222222-2222-4222-8222-222222222222.jpg`,
  ledger: [{ name: "SECRET-LEDGER", cost: 98765 }], repayInfo: [{ account: "SECRET-ACCOUNT" }],
  vouchers: [{ link: "https://tickets.example/SECRET-TICKET" }]
};

test("with server access an uploaded cover goes through the token-checked proxy, and nothing private leaks", async () => {
  const res = await run(get(TOKEN), { env, serverConfig, fetchImpl: serverFetch(fullTrip) });
  assert.match(res.body, /og:title" content="東京 &lt;賞楓&gt; 之旅/);
  assert.ok(res.body.includes(`og:image" content="${origin}/api/guest-share-media?token=${TOKEN}&amp;media=trip%3Acover"`));
  for (const secret of ["SECRET-LEDGER", "SECRET-ACCOUNT", "SECRET-TICKET", "98765"]) assert.ok(!res.body.includes(secret), secret);
});

test("a revoked or expired share read on the server gives the generic card", async () => {
  for (const share of [{ revoked_at: "2026-01-01T00:00:00Z" }, { expires_at: "2020-01-01T00:00:00Z" }]) {
    const res = await run(get(TOKEN), { env, serverConfig, fetchImpl: serverFetch(fullTrip, share) });
    assert.match(res.body, /og:title" content="悠遊小本本 Voyage Book"/);
  }
});

test("the media proxy authorizes only the shared trip's own cover", () => {
  const context = { share: {}, trip: { id: TRIP_ID }, sourceTrip: { id: "trip-1", image: fullTrip.image } };
  assert.ok(access.parseAuthorizedStorageReference(context, "trip:cover"));
  context.sourceTrip.image = `storage://travel-assets/${TRIP_ID}/trips/33333333-3333-4333-8333-333333333333/22222222-2222-4222-8222-222222222222.jpg`;
  assert.equal(access.parseAuthorizedStorageReference(context, "trip:cover"), null);
  assert.equal(access.parseAuthorizedStorageReference({ ...context, sourceTrip: { image: "" } }, "trip:cover"), null);
});

test("the server read grants are column-level and read-only", () => {
  const sql = fs.readFileSync(path.join(__dirname, "..", "supabase/migrations/20261221110000_guest_share_server_read_grants.sql"), "utf8");
  const body = sql.split(/\r?\n/).filter(line => !line.startsWith("--")).join(" ");
  const statements = body.split(";").map(x => x.replace(/\s+/g, " ").trim()).filter(Boolean);
  assert.equal(statements.length, 3);
  for (const statement of statements) {
    assert.match(statement, /^grant select \([a-z_, ]+\) on public\.(trip_guest_shares|trips|trip_documents) to service_role$/);
  }
  assert.doesNotMatch(body, /\b(insert|update|delete|revoke|all)\b/i);
});

test("share links use /s/<token>, routed to the preview function; home page has generic tags", () => {
  const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
  assert.match(read("account-cloud-share.js"), /linkInput\.value = `\$\{window\.location\.origin\}\/s\/\$\{result\.token\}`;/);
  const vercel = JSON.parse(read("vercel.json"));
  assert.deepEqual(vercel.rewrites.at(-1), { source: "/s/:token", destination: "/api/share-preview?token=:token" });
  assert.match(read("index.html"), /<meta property="og:image" content="https:\/\/travel-journal-v3\.vercel\.app\/assets\/kyoto_street\.png">/);
});
