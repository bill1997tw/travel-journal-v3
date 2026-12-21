"use strict";
// 分享連結預覽：LINE 貼上 /s/<token> 會看到標題、日期與封面；未授權只看到通用卡片。
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const handler = require("../api/share-preview.js");
const access = require("../api/_guest-share-access.js");

const TOKEN = "a".repeat(64);
const TRIP_ID = "11111111-1111-4111-8111-111111111111";
const config = { supabaseUrl: "https://fixture.supabase.co", serviceRoleKey: "fixture-key" };
const origin = "https://travel-journal-v3.vercel.app";

function fakeFetch(sourceTrip, share = {}) {
  return async url => {
    const table = new URL(url).pathname.split("/").pop();
    const rows = {
      trip_guest_shares: [{ trip_id: TRIP_ID, include_ledger: false, expires_at: null, revoked_at: null, ...share }],
      trips: [{ id: TRIP_ID, owner_id: "o", archived_at: null }],
      trip_documents: [{ state: { trip: sourceTrip }, revision: 1 }]
    }[table];
    return { ok: true, json: async () => rows };
  };
}

const secretTrip = {
  id: "trip-1", title: "東京 <賞楓> 之旅", location: "日本 東京", dateRange: "11/20 - 11/24", duration: 5,
  image: "storage://travel-assets/x/trips/y/z.jpg",
  ledger: [{ name: "SECRET-LEDGER", cost: 999 }], repayInfo: [{ account: "SECRET-ACCOUNT" }],
  vouchers: [{ link: "https://tickets.example/SECRET-TICKET" }]
};

function run(req, options) {
  const res = {
    headers: {}, statusCode: 0, body: "",
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    status(code) { this.statusCode = code; return this; },
    send(body) { this.body = body; return this; }
  };
  return handler(req, res, options).then(() => res);
}

test("a valid share shows the title, dates and the cover through the token-checked proxy", async () => {
  const res = await run({ method: "GET", headers: { host: "travel-journal-v3.vercel.app" }, query: { token: TOKEN } },
    { config, fetchImpl: fakeFetch(secretTrip) });
  assert.equal(res.statusCode, 200);
  assert.equal(res.headers["cache-control"], "no-store");
  assert.match(res.headers["x-robots-tag"], /noindex/);
  assert.match(res.body, /<meta property="og:title" content="東京 &lt;賞楓&gt; 之旅｜悠遊小本本 Voyage Book">/);
  assert.match(res.body, /og:description" content="📍 日本 東京 ｜ 📅 11\/20 - 11\/24（5 天）/);
  assert.ok(res.body.includes(`og:image" content="${origin}/api/guest-share-media?token=${TOKEN}&amp;media=trip%3Acover"`));
  assert.ok(res.body.includes(`location.replace("${origin}/?share=${TOKEN}")`));
  for (const secret of ["SECRET-LEDGER", "SECRET-ACCOUNT", "SECRET-TICKET", "999"]) {
    assert.ok(!res.body.includes(secret), `${secret} must not leak into the preview`);
  }
});

test("revoked, expired and malformed tokens get only the generic card", async () => {
  const cases = [
    [{ query: { token: TOKEN } }, fakeFetch(secretTrip, { revoked_at: "2026-01-01T00:00:00Z" })],
    [{ query: { token: TOKEN } }, fakeFetch(secretTrip, { expires_at: "2020-01-01T00:00:00Z" })],
    [{ query: { token: "not-a-token" } }, fakeFetch(secretTrip)]
  ];
  for (const [req, fetchImpl] of cases) {
    const res = await run({ method: "GET", headers: { host: "travel-journal-v3.vercel.app" }, ...req }, { config, fetchImpl });
    assert.equal(res.statusCode, 200);
    assert.match(res.body, /og:title" content="悠遊小本本 Voyage Book"/);
    assert.ok(!res.body.includes("東京"));
    assert.ok(res.body.includes(`og:image" content="${origin}/assets/kyoto_street.png"`));
  }
});

test("a failing share service falls back to the generic card", async () => {
  const res = await run({ method: "GET", headers: { host: "travel-journal-v3.vercel.app" }, query: { token: TOKEN } },
    { config, fetchImpl: async () => { throw new Error("down"); } });
  assert.match(res.body, /og:title" content="悠遊小本本 Voyage Book"/);
});

test("cover sources: bundled asset, public https, data URL fallback; bad host rejected", async () => {
  assert.equal(handler.coverImageUrl("assets/paris_cafe.png", TOKEN, origin), `${origin}/assets/paris_cafe.png`);
  assert.equal(handler.coverImageUrl("https://img.example/c.jpg", TOKEN, origin), "https://img.example/c.jpg");
  assert.equal(handler.coverImageUrl("data:image/png;base64,AAAA", TOKEN, origin), `${origin}/assets/kyoto_street.png`);
  assert.equal(handler.coverImageUrl("http://insecure.example/c.jpg", TOKEN, origin), `${origin}/assets/kyoto_street.png`);
  const res = await run({ method: "GET", headers: { host: "evil.example\"><script>" }, query: { token: TOKEN } }, { config, fetchImpl: fakeFetch(secretTrip) });
  assert.equal(res.statusCode, 400);
});

test("the media proxy authorizes only this trip's own cover", () => {
  const context = { share: {}, trip: { id: TRIP_ID }, sourceTrip: { id: "trip-1", image: `storage://travel-assets/${TRIP_ID}/trips/${TRIP_ID}/22222222-2222-4222-8222-222222222222.jpg` } };
  assert.ok(access.parseAuthorizedStorageReference(context, "trip:cover"));
  context.sourceTrip.image = `storage://travel-assets/${TRIP_ID}/trips/33333333-3333-4333-8333-333333333333/22222222-2222-4222-8222-222222222222.jpg`;
  assert.equal(access.parseAuthorizedStorageReference(context, "trip:cover"), null, "another trip's file is refused");
});

test("share links use /s/<token>, routed to the preview function; home page has generic tags", () => {
  const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
  assert.match(read("account-cloud-share.js"), /linkInput\.value = `\$\{window\.location\.origin\}\/s\/\$\{result\.token\}`;/);
  const vercel = JSON.parse(read("vercel.json"));
  assert.deepEqual(vercel.rewrites.at(-1), { source: "/s/:token", destination: "/api/share-preview?token=:token" });
  assert.match(read("index.html"), /<meta property="og:image" content="https:\/\/travel-journal-v3\.vercel\.app\/assets\/kyoto_street\.png">/);
});
