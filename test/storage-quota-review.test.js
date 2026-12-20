"use strict";
// Regression: a full localStorage (old voyage_cloud_backup_* copies) blocked sign-in,
// and "查看待審核內容" failed silently when a preview had expired.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { accountScope, switchScope, readVault, pruneBackups } = require("../local-account-vault.js");
const {
  importCandidate,
  replaceImportedCandidate,
  restoreImport,
  hydrateCloudCandidates
} = require("../account-cloud-import.js");

const USER_A = "11111111-1111-4111-8111-111111111111";
const USER_B = "22222222-2222-4222-8222-222222222222";

// Quota-limited storage: rejects any write that would push the total size over `limit` characters.
function quotaStorage(initial = {}, limit = Infinity) {
  const values = new Map(Object.entries(initial));
  const size = () => [...values].reduce((n, [k, v]) => n + k.length + v.length, 0);
  return {
    values,
    get length() { return values.size; },
    key(index) { return [...values.keys()][index] ?? null; },
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) {
      const next = size() - (values.has(key) ? key.length + values.get(key).length : 0) + key.length + String(value).length;
      if (next > limit) {
        const error = new Error(`Failed to execute 'setItem' on 'Storage': Setting the value of '${key}' exceeded the quota.`);
        error.name = "QuotaExceededError";
        throw error;
      }
      values.set(key, String(value));
    },
    removeItem(key) { values.delete(key); }
  };
}
const backups = (storage) => [...storage.values.keys()].filter((k) => k.startsWith("voyage_cloud_backup_"));
const big = (id, n) => JSON.stringify([{ id, note: "x".repeat(n) }]);

test("signing in with many old backups no longer exceeds the quota and keeps the trips", () => {
  const scopeA = accountScope(USER_A);
  const initial = { voyage_trips: big("mine", 400) };
  for (let i = 0; i < 6; i += 1) initial[`voyage_cloud_backup_2026-12-0${i + 1}T00-00-00-000Z`] = big("old" + i, 400);
  initial.voyage_cloud_latest_backup_key = "voyage_cloud_backup_2026-12-06T00-00-00-000Z";
  // Room for the data, one backup and their vault copy, but not for six backups twice.
  const storage = quotaStorage(initial, 4200);
  switchScope(storage, scopeA);
  assert.deepEqual(backups(storage), ["voyage_cloud_backup_2026-12-06T00-00-00-000Z"], "only the latest backup stays");
  assert.equal(JSON.parse(storage.getItem("voyage_trips"))[0].id, "mine");
  assert.equal(JSON.parse(readVault(storage, scopeA).voyage_trips)[0].id, "mine");
});

test("switching accounts skips a backup that no longer fits instead of failing", () => {
  const scopeA = accountScope(USER_A);
  const scopeB = accountScope(USER_B);
  const storage = quotaStorage({}, Infinity);
  switchScope(storage, scopeB);
  storage.setItem("voyage_trips", big("b", 50));
  switchScope(storage, scopeA);
  storage.setItem("voyage_trips", big("a", 50));
  storage.setItem("voyage_cloud_backup_2026-12-20T00-00-00-000Z", big("a-backup", 900));
  storage.setItem("voyage_cloud_latest_backup_key", "voyage_cloud_backup_2026-12-20T00-00-00-000Z");
  switchScope(storage, scopeB);
  // Shrink the quota so A's backup cannot come back, then return to A.
  const used = [...storage.values].reduce((n, [k, v]) => n + k.length + v.length, 0);
  const tight = quotaStorage(Object.fromEntries(storage.values), used + 200);
  switchScope(tight, scopeA);
  assert.equal(JSON.parse(tight.getItem("voyage_trips"))[0].id, "a", "trip data is restored");
  assert.equal(tight.getItem("voyage_cloud_latest_backup_key"), null, "no pointer to a missing backup");
});

test("pruneBackups keeps the newest backup when no pointer exists", () => {
  const storage = quotaStorage({
    "voyage_cloud_backup_2026-12-01T00-00-00-000Z": "[]",
    "voyage_cloud_backup_2026-12-03T00-00-00-000Z": "[]",
    "voyage_cloud_backup_2026-12-02T00-00-00-000Z": "[]"
  });
  assert.equal(pruneBackups(storage), "voyage_cloud_backup_2026-12-03T00-00-00-000Z");
  assert.deepEqual(backups(storage), ["voyage_cloud_backup_2026-12-03T00-00-00-000Z"]);
});

const candidate = (tripId, n = 50) => ({ id: "local-" + tripId, title: "雲端", note: "y".repeat(n),
  _cloud: { tripId, revision: 1 } });

test("an import keeps only the newest backup", () => {
  const storage = quotaStorage({
    voyage_trips: "[]",
    "voyage_cloud_backup_2026-12-01T00-00-00-000Z": "[]",
    "voyage_cloud_backup_2026-12-02T00-00-00-000Z": "[]"
  });
  const receipt = importCandidate(storage, candidate("t1"), new Date("2026-12-20T01:00:00.000Z"));
  assert.deepEqual(backups(storage), [receipt.backupKey]);
  assert.equal(storage.getItem("voyage_cloud_latest_backup_key"), receipt.backupKey);
});

test("when the backup cannot fit, the import and the login sync still succeed without one", () => {
  const trips = big("existing", 600);
  const storage = quotaStorage({ voyage_trips: trips }, trips.length + 1100);
  const receipt = importCandidate(storage, candidate("t2", 300), new Date("2026-12-20T02:00:00.000Z"));
  assert.equal(receipt.backupKey, null);
  assert.equal(JSON.parse(storage.getItem("voyage_trips"))[0]._cloud.tripId, "t2");
  restoreImport(storage, receipt);
  assert.equal(storage.getItem("voyage_trips"), trips, "undo still works from memory");

  const replaced = importCandidate(quotaStorage({ voyage_trips: "[]" }), candidate("t3"));
  assert.ok(replaced.backupKey);
  const full = quotaStorage({ voyage_trips: JSON.stringify([candidate("t3", 600)]) }, 1500);
  const update = replaceImportedCandidate(full, { ...candidate("t3", 650), _cloud: { tripId: "t3", revision: 2 } });
  assert.equal(update.backupKey, null);
  assert.equal(JSON.parse(full.getItem("voyage_trips"))[0]._cloud.revision, 2);
});

test("the sign-in sync (hydrateCloudCandidates) does not fail because of an old backup", () => {
  const storage = quotaStorage({
    voyage_trips: "[]",
    "voyage_cloud_backup_2026-12-01T00-00-00-000Z": "z".repeat(900)
  }, 1400);
  const outcome = hydrateCloudCandidates(storage, [candidate("t4", 200)], [], new Date("2026-12-20T03:00:00.000Z"));
  assert.equal(outcome.changed, true);
  assert.equal(JSON.parse(storage.getItem("voyage_trips"))[0]._cloud.tripId, "t4");
  assert.ok(!storage.getItem("voyage_cloud_backup_2026-12-01T00-00-00-000Z"), "the old backup was cleared");
});

test("storage-full errors are shown in plain Chinese", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "account-cloud.js"), "utf8");
  assert.match(source, /瀏覽器儲存空間已滿/);
  assert.match(source, /function plainStorageMessage/);
  assert.match(source, /friendlyCloudAuthError\(error\) \{\s*if \(error\?\.name === "QuotaExceededError"/);
});

test("preview review shows loading, Chinese errors next to the button, and validates the ID", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "assistant.js"), "utf8");
  assert.match(source, /err\.status=response\.status/);
  assert.match(source, /預覽只在建立後 15 分鐘內有效/);
  assert.match(source, /讀取預覽中…/);
  assert.match(source, /showReviewError\(reviewError\(e,"review"\)\)/);
  assert.match(source, /role","alert"/);
  assert.doesNotMatch(source, /\}catch\(e\)\{failed\(e\)\}finally\{reviewButton/);
});

test("rev2 to rev40 reclaims old snapshots and opens cloud without changing the other three trips", () => {
  const local = {...candidate("shared", 450), _cloud:{tripId:"shared",revision:2}};
  const remote = {...candidate("shared", 720), _cloud:{tripId:"shared",revision:40}};
  const others = Array.from({length:3}, (_,i)=>({id:"similar-"+i,title:"相似旅程",notes:"x".repeat(220)}));
  const old = "voyage_cloud_backup_2026-12-19T00-00-00-000Z";
  const storage = quotaStorage({voyage_trips:JSON.stringify([local,...others]),[old]:big("cache",1150)},2600);
  const receipt = importCandidate(storage,remote);
  const next = JSON.parse(storage.getItem("voyage_trips"));
  assert.equal(next[0]._cloud.revision,40);
  assert.equal(next[0].id,local.id);
  assert.deepEqual(next.slice(1),others);
  assert.equal(storage.getItem(old),null);
  restoreImport(storage,{backupKey:receipt.backupKey});
  assert.deepEqual(JSON.parse(storage.getItem("voyage_trips")),[local,...others]);
  assert.throws(()=>importCandidate(quotaStorage({voyage_trips:JSON.stringify(next)}),local), {name:"DuplicateCloudTripError"});
});

test("the conflict action frees old snapshot space before writing rev40 and keeps an undo", () => {
  const { fingerprintTrip } = require("../account-cloud-import.js");
  const local = {...candidate("shared", 500), _cloud:{tripId:"shared",revision:2}};
  const cloud = {...candidate("shared", 660), _cloud:{tripId:"shared",revision:40}};
  const storage = quotaStorage({voyage_trips:JSON.stringify([local]),
    "voyage_cloud_backup_2026-12-19T00-00-00-000Z":big("old",800)}, 1750);
  const receipt = replaceImportedCandidate(storage,cloud,new Date(),
    {id:local.id,revision:2,fingerprint:fingerprintTrip(local)});
  assert.equal(JSON.parse(storage.getItem("voyage_trips"))[0]._cloud.revision,40);
  restoreImport(storage,{backupKey:receipt.backupKey});
  assert.deepEqual(JSON.parse(storage.getItem("voyage_trips")),[local]);
});
