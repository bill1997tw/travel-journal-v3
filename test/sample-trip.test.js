"use strict";
// 範例旅程：一鍵載入、一鍵清除、不上傳雲端、不污染正式資料。
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const sample = require("../sample-trip.js");
const identity = require("../trip-identity.js");

const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const realTrips = () => [
  { id: "trip-1", title: "我的東京", ledger: [{ id: "e1", cost: 900 }], _cloud: { tripId: "11111111-1111-4111-8111-111111111111", revision: 3 } },
  { id: "trip-2", title: "本機草稿", ledger: [] }
];

test("sample trip shows the features and has no cloud identity", () => {
  const trip = sample.buildSampleTrip(new Date("2026-12-21T00:00:00Z"));
  assert.equal(trip.sample, true);
  assert.match(trip.id, /^sample-/);
  assert.equal(identity.getCloudTripId(trip), null);
  assert.equal(trip.clientTripUuid, undefined);
  assert.equal(trip._cloud, undefined);
  assert.equal(trip.itinerary.days.length, 3);
  assert.ok(trip.ledger.some(item => item.originalCurrency === "JPY" && item.exchangeRateSnapshot));
  assert.ok(trip.ledger.some(item => item.conversionPending === true));
  assert.ok(trip.advances.length > 0);
  assert.deepEqual(trip.repayInfo, [], "no payment details, even fake ones");
  assert.match(trip.image, /^assets\//);
});

test("load and clear never change real trips", () => {
  const before = realTrips();
  const loaded = sample.addSampleTrip(realTrips());
  assert.equal(loaded.added, true);
  assert.equal(loaded.trips.length, 3);
  assert.equal(sample.addSampleTrip(loaded.trips).added, false, "only one sample at a time");
  const cleared = sample.removeSampleTrips(loaded.trips);
  assert.equal(cleared.removed, 1);
  assert.deepEqual(cleared.trips, before);
});

test("sample trips are never offered for or accepted by cloud upload", () => {
  const cloud = read("account-cloud.js");
  assert.match(cloud, /localOnlyTrips = localTrips\.filter\(\(trip\) => !trip\?\._cloud\?\.tripId && !window\.VoyageSampleTrip\?\.isSampleTrip\(trip\)\)/);
  const importApi = require("../account-cloud-import.js");
  const store = new Map([["voyage_trips", JSON.stringify([sample.buildSampleTrip()])]]);
  const storage = { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) };
  const id = JSON.parse(store.get("voyage_trips"))[0].id;
  assert.throws(() => importApi.prepareLocalTripPromotion(storage, id), /sample_trip_not_promotable/);
});

test("the app loads, clears and excludes the sample from cross-trip totals", () => {
  const app = read("app.js");
  const html = read("index.html");
  assert.match(html, /<script src="sample-trip\.js\?v=v1"><\/script>/);
  assert.match(html, /id="dashboard-empty-sample-trip" onclick="loadSampleTrip\(\)"/);
  assert.match(html, /id="trips-sample-btn" onclick="loadSampleTrip\(\)"/);
  assert.match(read("sw.js"), /"\.\/sample-trip\.js\?v=v1"/);
  assert.match(read("scripts/preview.cjs"), /"sample-trip\.js"/);
  assert.match(app, /window\.loadSampleTrip = function/);
  assert.match(app, /window\.clearSampleTrips = function/);
  assert.match(app, /persistTrips\(\{ scheduleCloudSave: false \}\)/);
  // deleteTrip, clearSampleTrips and cloud archiving all call closeWorkspace; it must exist.
  assert.match(app, /function closeWorkspace\(\) \{\r?\n  switchView\("trips"\);\r?\n\}\r?\nwindow\.closeWorkspace = closeWorkspace;/);
  const dashboard = app.slice(app.indexOf("function renderDashboard()"), app.indexOf("function renderDashboard()") + 1500);
  assert.match(dashboard, /const countedTrips = realTrips\(\);/);
  const budget = app.slice(app.indexOf("function renderBudgetCharts()"));
  assert.match(budget, /^function renderBudgetCharts\(\) \{\r?\n  const countedTrips = realTrips\(\);/);
  assert.match(budget, /countedTrips\.forEach\(trip => \{/);
});
