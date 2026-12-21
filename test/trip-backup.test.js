"use strict";
// 旅程備份往返：匯出 → 匯入 → 再匯出內容一致；匯入前可預覽；永遠新增、不覆蓋。
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const backup = require("../trip-backup.js");
const identity = require("../trip-identity.js");
const sample = require("../sample-trip.js");

function cloudTrip() {
  const trip = sample.buildSampleTrip(new Date("2026-12-21T00:00:00Z"));
  delete trip.sample;
  trip.id = "trip-owner-1";
  trip.title = "老闆的京都";
  trip.clientTripUuid = "22222222-2222-4222-8222-222222222222";
  trip._cloud = { tripId: "11111111-1111-4111-8111-111111111111", revision: 7, savedFingerprint: "fnv1a32:abc" };
  trip.repayInfo = [{ id: "rp1", name: "我", method: "轉帳", account: "fixture-0000" }];
  trip.vouchers = [{ id: "v1", title: "車票", link: "https://tickets.example/fixture" }];
  return trip;
}
const withoutIdentity = trip => {
  const copy = JSON.parse(JSON.stringify(trip));
  for (const key of ["id", "title", "_cloud", "clientTripUuid", "sample"]) delete copy[key];
  return copy;
};

test("export → import → export round-trips every field except identity", () => {
  const original = cloudTrip();
  const first = backup.createBackup(original, new Date("2026-12-21T01:00:00Z"));
  assert.equal(first.format, "voyage-book-trip-backup");
  assert.equal(first.trip._cloud, undefined);
  assert.equal(first.trip.clientTripUuid, undefined);

  const parsed = backup.parseBackup(JSON.stringify(first));
  assert.equal(parsed.ok, true);
  const restored = backup.importBackupTrip([], parsed.trip, { now: 1000, randomUuid: () => "33333333-3333-4333-8333-333333333333" }).trip;
  const second = backup.createBackup(restored, new Date("2026-12-21T02:00:00Z"));
  assert.deepEqual(withoutIdentity(second.trip), withoutIdentity(first.trip));
  assert.deepEqual(withoutIdentity(restored), withoutIdentity(original));
  assert.ok(restored.ledger.some(item => item.conversionPending === true));
  assert.ok(restored.ledger.some(item => item.exchangeRateSnapshot?.rate === 4.8));
});

test("an imported trip never points at the owner's cloud trip and never replaces an existing trip", () => {
  const owner = cloudTrip();
  const before = JSON.parse(JSON.stringify(owner));
  const parsed = backup.parseBackup(JSON.stringify(backup.createBackup(owner)));
  const result = backup.importBackupTrip([owner], parsed.trip, { now: 5, randomUuid: () => "44444444-4444-4444-8444-444444444444" });
  assert.equal(result.trips.length, 2);
  assert.deepEqual(result.trips[1], before, "the owner's trip is unchanged");
  assert.equal(identity.getCloudTripId(result.trip), null);
  assert.notEqual(result.trip.id, owner.id);
  assert.equal(result.trip.clientTripUuid, "44444444-4444-4444-8444-444444444444");
  assert.equal(result.trip.title, "老闆的京都（匯入）");
});

test("an id clash gets a fresh id", () => {
  const result = backup.importBackupTrip([{ id: "trip-9", title: "x" }], { title: "y" }, { now: 9 });
  assert.equal(result.trip.id, "trip-9-1");
});

test("preview summary counts what will be imported", () => {
  const parsed = backup.parseBackup(JSON.stringify(backup.createBackup(cloudTrip())));
  assert.deepEqual(parsed.summary, {
    title: "老闆的京都", location: "日本 京都・大阪", dates: parsed.trip.dateRange,
    days: 3, items: 10, expenses: 3, advances: 1, vouchers: 1, guides: 0, checklist: 5
  });
});

test("bad files are rejected before anything changes", () => {
  const good = backup.createBackup({ title: "ok" });
  assert.equal(backup.parseBackup("").error, "empty");
  assert.equal(backup.parseBackup("{not json").error, "not_json");
  assert.equal(backup.parseBackup(JSON.stringify({ itinerary: {} })).error, "not_a_backup");
  assert.equal(backup.parseBackup(JSON.stringify({ ...good, version: 2 })).error, "unsupported_version");
  assert.equal(backup.parseBackup(JSON.stringify({ ...good, trip: { title: " " } })).error, "invalid_trip");
  assert.equal(backup.parseBackup(`{"format":"voyage-book-trip-backup","version":1,"trip":{"title":"x","__proto__":{"polluted":true}}}`).error, "unsafe_keys");
  assert.equal(({}).polluted, undefined);
  assert.equal(backup.parseBackup("x".repeat(backup.MAX_BYTES + 1)).error, "too_large");
  for (const code of ["empty", "too_large", "not_json", "unsafe_keys", "not_a_backup", "unsupported_version", "invalid_trip"]) {
    assert.ok(backup.ERROR_MESSAGES[code]);
  }
});

test("the app wires export, preview-then-import and the buttons; old 匯入行程 JSON stays", () => {
  const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
  const app = read("app.js");
  const html = read("index.html");
  assert.match(html, /<script src="trip-backup\.js\?v=v1"><\/script>/);
  assert.match(read("sw.js"), /"\.\/trip-backup\.js\?v=v1"/);
  assert.match(read("scripts/preview.cjs"), /"trip-backup\.js"/);
  assert.match(html, /id="ws-backup-trip-btn" onclick="exportActiveTripBackup\(\)"/);
  assert.match(html, /data-mobile-workspace-action="backup"/);
  assert.match(html, /id="trips-restore-backup-btn" onclick="startTripBackupRestore\(\)"/);
  assert.match(html, /id="trips-import-btn">匯入行程 JSON<\/button>/);
  const restore = app.slice(app.indexOf("async function restoreTripBackupFile"));
  assert.ok(restore.indexOf("if (!confirm(preview)) return;") < restore.indexOf("trips = result.trips;"), "preview before any change");
  assert.match(restore, /persistTrips\(\{ scheduleCloudSave: false \}\)/);
  assert.match(restore, /trips = previous;/);
});
