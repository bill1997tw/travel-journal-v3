import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import vm from "node:vm";

const read = file => fs.readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const app = read("app.js");
const html = read("index.html");
const sw = read("sw.js");

function loadModule() {
  const sandbox = { window: {} };
  vm.runInNewContext(read("workspace-memory.js"), sandbox);
  return sandbox.window.VoyageWorkspaceMemory;
}

function memoryStorage() {
  const rows = new Map();
  return { getItem: k => (rows.has(k) ? rows.get(k) : null), setItem: (k, v) => rows.set(k, String(v)), removeItem: k => rows.delete(k), rows };
}

const trips = [{ id: "t1", duration: 5 }, { id: "t2", duration: "2" }];

test("remembers trip, tab and day, and restores them while the trip is still listed", () => {
  const memory = loadModule();
  const storage = memoryStorage();
  memory.save(storage, { tripId: "t1", tab: "checklists", day: 3 });
  assert.deepEqual({ ...memory.load(storage, trips) }, { tripId: "t1", tab: "checklists", day: 3 });
});

test("a deleted or no-longer-accessible trip is not restored and the record is dropped", () => {
  const memory = loadModule();
  const storage = memoryStorage();
  memory.save(storage, { tripId: "gone", tab: "itinerary", day: 2 });
  assert.equal(memory.load(storage, trips), null);
  assert.equal(storage.getItem(memory.KEY), null);
});

test("unknown tabs fall back to itinerary and the day is clamped to the trip length", () => {
  const memory = loadModule();
  const storage = memoryStorage();
  memory.save(storage, { tripId: "t2", tab: "<script>", day: 9 });
  assert.deepEqual({ ...memory.load(storage, trips) }, { tripId: "t2", tab: "itinerary", day: 2 });
  storage.setItem(memory.KEY, "{not json");
  assert.equal(memory.load(storage, trips), null);
});

test("choosing 所有旅程 clears the memory", () => {
  const memory = loadModule();
  const storage = memoryStorage();
  memory.save(storage, { tripId: "t1", tab: "budget", day: 1 });
  memory.clear(storage);
  assert.equal(memory.load(storage, trips), null);
});

test("storage failures never break navigation", () => {
  const memory = loadModule();
  const broken = { getItem() { throw new Error("denied"); }, setItem() { throw new Error("quota"); }, removeItem() { throw new Error("denied"); } };
  assert.doesNotThrow(() => memory.save(broken, { tripId: "t1", tab: "itinerary", day: 1 }));
  assert.equal(memory.load(broken, trips), null);
  assert.doesNotThrow(() => memory.clear(broken));
});

test("app wires the memory into tabs, days, the trips nav, refresh and the 所有旅程 button", () => {
  assert.match(html, /<script src="workspace-memory\.js\?v=v2"><\/script>\s*<script src="app\.js/u);
  assert.match(sw, /"\.\/workspace-memory\.js\?v=v2"/u);
  assert.match(html, /id="workspace-back-btn"[\s\S]{0,400}所有旅程/u);
  assert.match(app, /function rememberWorkspaceState\(\)/u);
  assert.match(app, /function switchWorkspaceTab\(tabId\) \{[\s\S]*?rememberWorkspaceState\(\);[\s\S]*?\n\}/u);
  assert.match(app, /function renderWorkspaceItinerary\(\) \{[\s\S]{0,200}rememberWorkspaceState\(\);/u);
  assert.match(app, /function restoreWorkspaceState\(\)/u);
  assert.match(app, /targetView === "trips" && !activeTripId && currentPrimaryView !== "trips" && restoreWorkspaceState\(\)/u);
  assert.match(app, /workspace-back-btn"\)\.addEventListener\("click", \(\) => \{\s*window\.VoyageWorkspaceMemory\?\.clear\(localStorage\);\s*localStorage\.removeItem\(LAST_MOBILE_TRIP_KEY\);\s*switchView\("trips"\);/u);
  assert.match(app, /function applyInitialView\(\) \{\s*if \(restoreWorkspaceState\(\)\) \{/u);
});

test("shared trip memory stays with each account and guest and ignores unowned legacy state", () => {
  const memory = loadModule();
  const storage = memoryStorage();
  const scope = id => storage.setItem("voyage_local_active_scope_v1", id);
  const a = "account:" + "a".repeat(32);
  const b = "account:" + "b".repeat(32);
  scope(a);
  storage.setItem("voyage_workspace_state_v1", JSON.stringify({tripId:"t1",day:4}));
  assert.equal(memory.load(storage, trips), null);
  memory.save(storage, {tripId:"t1", tab:"budget", day:3});
  scope(b);
  assert.equal(memory.load(storage, trips), null);
  memory.save(storage, {tripId:"t1", tab:"guides", day:2});
  scope("guest");
  assert.equal(memory.load(storage, trips), null);
  scope(a);
  assert.deepEqual({...memory.load(storage,trips)}, {tripId:"t1",tab:"budget",day:3});
  assert.equal(memory.load(storage, []), null);
  scope(b);
  assert.equal(memory.load(storage,trips).day, 2);
});
