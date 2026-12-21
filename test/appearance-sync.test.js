"use strict";
// 主題跨裝置同步：帳號外觀存雲端、換裝置自動套用；訪客維持本機；預設經典旅遊手帳。
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const api = require("../appearance-sync.js");

function harness(initial = { palette: "classic", style: "classic", theme: "light" }) {
  const store = new Map();
  const storage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
  let local = { ...initial };
  const saved = [];
  const timers = [];
  const sync = api.createAppearanceSync({
    storage,
    readLocal: () => ({ ...local }),
    applyLocal: a => { local = { ...a }; },
    saveRemote: async a => { saved.push(a); },
    setTimer: fn => { timers.push(fn); return timers.length; },
    clearTimer: () => {}
  });
  return {
    sync, saved, store,
    get local() { return local; },
    choose(a) { local = { ...local, ...a }; return sync.localChanged(); },
    async flush() { while (timers.length) await timers.shift()(); }
  };
}
const user = (id, appearance) => ({ id, user_metadata: appearance ? { voyage_appearance: appearance } : {} });

test("default stays 經典旅遊手帳 and guests never upload", async () => {
  assert.deepEqual(api.DEFAULTS, { palette: "classic", style: "classic", theme: "light" });
  const h = harness();
  assert.equal(h.choose({ style: "pixel" }), "guest_local_only");
  await h.flush();
  assert.deepEqual(h.saved, []);
});

test("all seven looks (4 palettes + 3 travel styles) and dark mode round-trip through the account", async () => {
  const looks = [
    ...api.PALETTES.map(palette => ({ palette, style: "classic", theme: "light" })),
    ...api.STYLES.filter(s => s !== "classic").map(style => ({ palette: "classic", style, theme: "dark" }))
  ];
  assert.equal(looks.length, 7);
  for (const look of looks) {
    const deviceA = harness();
    deviceA.sync.signedIn(user("u1"));
    deviceA.choose(look);
    await deviceA.flush();
    const { updatedAt, ...stored } = deviceA.saved.at(-1);
    assert.deepEqual(stored, look);
    assert.ok(updatedAt);
    const deviceB = harness();
    assert.equal(deviceB.sync.signedIn(user("u1", deviceA.saved.at(-1))), look.palette === "classic" && look.style === "classic" && look.theme === "light" ? "unchanged" : "applied");
    assert.deepEqual(deviceB.local, look);
  }
});

test("signing in never pushes the device's look; no or invalid cloud value changes nothing", async () => {
  const h = harness({ palette: "mint", style: "journal", theme: "dark" });
  assert.equal(h.sync.signedIn(user("u1")), "no_remote_value");
  assert.equal(h.sync.signedIn(user("u1", { palette: "neon", style: "pixel", theme: "dark" })), "no_remote_value");
  await h.flush();
  assert.deepEqual(h.saved, []);
  assert.deepEqual(h.local, { palette: "mint", style: "journal", theme: "dark" });
});

test("guest look is restored on logout and a second account never inherits the first", async () => {
  const guest = { palette: "japan", style: "europe", theme: "light" };
  const h = harness(guest);
  h.sync.signedIn(user("A", { palette: "minimal", style: "pixel", theme: "dark" }));
  assert.deepEqual(h.local, { palette: "minimal", style: "pixel", theme: "dark" });
  assert.equal(h.sync.signedOut(), "restored_guest");
  assert.deepEqual(h.local, guest);
  assert.equal(h.store.has(api.GUEST_STASH_KEY), false);

  h.sync.signedIn(user("A", { palette: "minimal", style: "pixel", theme: "dark" }));
  h.sync.signedIn(user("B"));
  assert.deepEqual(h.local, guest, "B has nothing saved: shows the guest look, not A's");
  h.sync.signedOut();
  assert.deepEqual(h.local, guest);
});

test("a pending local change is not overwritten by a stale refresh, and changes are debounced", async () => {
  const h = harness();
  h.sync.signedIn(user("u1", { palette: "classic", style: "classic", theme: "light" }));
  h.choose({ palette: "mint" });
  h.choose({ style: "pixel" });
  assert.equal(h.sync.signedIn(user("u1", { palette: "classic", style: "classic", theme: "light" })), "pending_local_change");
  await h.flush();
  assert.equal(h.saved.length, 1);
  assert.equal(h.saved[0].palette, "mint");
  assert.equal(h.saved[0].style, "pixel");
  assert.deepEqual(h.local, { palette: "mint", style: "pixel", theme: "light" });
});

test("the app and account cloud are wired together", () => {
  const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
  const app = read("app.js");
  const cloud = read("account-cloud.js");
  assert.match(read("index.html"), /<script src="appearance-sync\.js\?v=v1"><\/script>/);
  assert.match(read("sw.js"), /"\.\/appearance-sync\.js\?v=v1"/);
  assert.match(read("scripts/preview.cjs"), /"appearance-sync\.js"/);
  assert.equal((app.match(/window\.voyageAppearanceSync\?\.localChanged\(\);/g) || []).length, 3);
  assert.match(cloud, /auth\.updateUser\(\{ data: \{ voyage_appearance: appearance \} \}\)/);
  assert.match(cloud, /saveAppearance: saveAccountAppearance,/);
  assert.equal((cloud.match(/syncAccountAppearance\(\);/g) || []).length, 4);
  assert.match(cloud, /refreshAccountAppearance\(\);/);
});
