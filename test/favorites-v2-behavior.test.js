import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { JSDOM } from "jsdom";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const source = fs.readFileSync(new URL("../account-favorites.js", import.meta.url), "utf8");
const tagChips = fs.readFileSync(new URL("../tag-chips.js", import.meta.url), "utf8");

const ITEMS = [
  { id: "f3", user_id: "u1", collection_id: null, title: "宜蘭必吃蔥油餅", kind: "food", source_url: "https://example.com/a",
    cover_url: "", location: "台灣・宜蘭", tags: ["小吃"], notes: "排隊", personal_rating: 4, created_at: "2026-12-03" },
  { id: "f2", user_id: "u1", collection_id: null, title: "清水寺", kind: "place", source_url: "", cover_url: "",
    location: "京都", tags: [], notes: "", personal_rating: null, created_at: "2026-12-02" },
  { id: "f1", user_id: "u1", collection_id: null, title: "首爾咖啡", kind: "note", source_url: "", cover_url: "",
    location: "", tags: [], notes: "", personal_rating: null, created_at: "2026-12-01" }
];

async function settle() {
  for (let i = 0; i < 8; i += 1) await new Promise(resolve => setImmediate(resolve));
}

async function boot({ deleteError = null, pending = null } = {}) {
  const dom = new JSDOM(html, { url: "https://travel-journal-v3.vercel.app/", runScripts: "outside-only", pretendToBeVisual: true });
  const { window } = dom;
  const timers = [];
  window.setTimeout = (fn, ms) => { timers.push({ fn, ms, done: false }); return timers.length; };
  window.clearTimeout = id => { if (timers[id - 1]) timers[id - 1].done = true; };
  const runTimers = ms => timers.filter(t => !t.done && t.ms === ms).forEach(t => { t.done = true; t.fn(); });
  const calls = [];
  const toasts = [];
  if (pending) window.localStorage.setItem("voyage-favorite-pending-delete", JSON.stringify(pending));
  window.voyageApp = { showToast: (message, type) => toasts.push([message, type]) };
  window.getVoyageSupabaseClient = () => ({
    auth: {
      getSession: async () => ({ data: { session: { user: { id: "u1" } } }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } })
    },
    from(table) {
      const query = { table, op: "select", filters: [] };
      const builder = {
        select() { return builder; },
        order() { return builder; },
        eq(key, value) { query.filters.push([key, value]); return builder; },
        delete() { query.op = "delete"; return builder; },
        then(resolve, reject) {
          calls.push(query);
          const result = query.op === "delete"
            ? { error: deleteError }
            : { data: table === "favorite_items" ? structuredClone(ITEMS) : [], error: null };
          return Promise.resolve(result).then(resolve, reject);
        }
      };
      return builder;
    },
    storage: { from: () => ({ remove: async () => ({ error: null }) }) }
  });
  window.confirm = () => { throw new Error("delete must not use window.confirm"); };
  window.eval(tagChips);
  window.eval(source);
  await settle();
  const doc = window.document;
  const deletes = () => calls.filter(c => c.op === "delete");
  const cardIds = () => [...doc.querySelectorAll("#favorite-card-grid .favorite-card")].map(c => c.dataset.favoriteId);
  return { window, doc, deletes, cardIds, runTimers, toasts };
}

test("ticket card shows only the primary action and a more button", async () => {
  const { doc } = await boot();
  const card = doc.querySelector('.favorite-card[data-favorite-id="f3"]');
  assert.ok(card, "card rendered");
  const buttons = [...card.querySelectorAll("button, a")].filter(el => !el.closest("details"));
  assert.deepEqual(buttons.map(b => b.className.split(" ")[0]), ["favorite-add-trip", "favorite-more"]);
  assert.match(card.querySelector(".favorite-more").getAttribute("aria-label"), /更多動作.*宜蘭必吃蔥油餅/u);
  assert.equal(card.querySelector(".favorite-rating").textContent.trim(), "個人評分 ★★★★☆ 4/5");
  assert.equal(card.querySelector(".favorite-rating").getAttribute("style"), null);
  assert.ok(card.querySelector(".favorite-card-kind.sticker-peach svg"));
  assert.ok(card.querySelector(".ticket-perforation"));
});

test("more sheet lists guide, source, edit then delete, and Escape returns focus", async () => {
  const { doc, window } = await boot();
  const more = doc.querySelector('.favorite-card[data-favorite-id="f3"] .favorite-more');
  more.click();
  const sheet = doc.getElementById("favorite-more-sheet");
  assert.equal(sheet.hidden, false);
  const labels = [...sheet.querySelectorAll("[data-sheet-action]")].map(el => el.textContent.trim());
  assert.deepEqual(labels, ["加入攻略庫", "查看來源", "編輯", "刪除"]);
  assert.equal(sheet.querySelector('[data-sheet-action="source"]').getAttribute("href"), "https://example.com/a");
  assert.equal(doc.activeElement, sheet.querySelector("[data-sheet-action]"));
  doc.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  assert.equal(sheet.hidden, true);
  assert.equal(doc.activeElement?.dataset.favoriteMore, "f3");

  doc.querySelector('.favorite-card[data-favorite-id="f2"] .favorite-more').click();
  assert.deepEqual([...sheet.querySelectorAll("[data-sheet-action]")].map(el => el.dataset.sheetAction), ["guide", "edit", "delete"]);
});

async function deleteFromSheet(doc, id) {
  doc.querySelector(`.favorite-card[data-favorite-id="${id}"] .favorite-more`).click();
  doc.querySelector('#favorite-more-sheet [data-sheet-action="delete"]').click();
  await settle();
}

test("delete removes the card at once and undo within 5 seconds restores it untouched", async () => {
  const { doc, deletes, cardIds, runTimers, window } = await boot();
  await deleteFromSheet(doc, "f2");
  assert.deepEqual(cardIds(), ["f3", "f1"]);
  const undo = doc.getElementById("favorite-undo");
  assert.equal(undo.hidden, false);
  assert.equal(undo.getAttribute("role"), "status");
  assert.match(undo.textContent, /已刪除「清水寺」/u);
  assert.ok(window.localStorage.getItem("voyage-favorite-pending-delete"));
  undo.querySelector("[data-favorite-undo]").click();
  await settle();
  assert.deepEqual(cardIds(), ["f3", "f2", "f1"]);
  assert.equal(undo.hidden, true);
  runTimers(5000);
  await settle();
  assert.equal(deletes().length, 0);
  assert.equal(window.localStorage.getItem("voyage-favorite-pending-delete"), null);
});

test("without undo the delete is sent after 5 seconds, scoped to the user", async () => {
  const { doc, deletes, runTimers, window } = await boot();
  await deleteFromSheet(doc, "f2");
  assert.equal(deletes().length, 0);
  runTimers(5000);
  await settle();
  assert.deepEqual(deletes().map(d => d.filters), [[["id", "f2"], ["user_id", "u1"]]]);
  assert.equal(doc.getElementById("favorite-undo").hidden, true);
  assert.equal(window.localStorage.getItem("voyage-favorite-pending-delete"), null);
});

test("a second delete confirms the first immediately and only the second can be undone", async () => {
  const { doc, deletes, cardIds } = await boot();
  await deleteFromSheet(doc, "f3");
  await deleteFromSheet(doc, "f2");
  assert.deepEqual(deletes().map(d => d.filters[0][1]), ["f3"]);
  assert.match(doc.getElementById("favorite-undo").textContent, /清水寺/u);
  doc.querySelector("[data-favorite-undo]").click();
  await settle();
  assert.deepEqual(cardIds(), ["f2", "f1"]);
});

test("leaving the page commits the pending delete", async () => {
  const { doc, deletes, window } = await boot();
  await deleteFromSheet(doc, "f1");
  window.dispatchEvent(new window.Event("pagehide"));
  await settle();
  assert.deepEqual(deletes().map(d => d.filters[0][1]), ["f1"]);
});

test("a failed delete puts the card back and shows an error", async () => {
  const { doc, cardIds, runTimers, toasts } = await boot({ deleteError: { message: "offline" } });
  await deleteFromSheet(doc, "f2");
  runTimers(5000);
  await settle();
  assert.deepEqual(cardIds(), ["f3", "f2", "f1"]);
  assert.ok(toasts.some(([message, type]) => type === "error" && /放回/u.test(message)));
});

test("a delete left pending by a closed tab is finished on the next load", async () => {
  const { deletes, cardIds, window } = await boot({ pending: { id: "f1", userId: "u1" } });
  assert.deepEqual(deletes().map(d => d.filters), [[["id", "f1"], ["user_id", "u1"]]]);
  assert.deepEqual(cardIds(), ["f3", "f2"]);
  assert.equal(window.localStorage.getItem("voyage-favorite-pending-delete"), null);
});

test("another user's pending record is ignored", async () => {
  const { deletes, cardIds } = await boot({ pending: { id: "f1", userId: "someone-else" } });
  assert.equal(deletes().length, 0);
  assert.deepEqual(cardIds(), ["f3", "f2", "f1"]);
});

test("floating add button opens the editor", async () => {
  const { doc } = await boot();
  const fab = doc.getElementById("favorite-fab");
  assert.equal(fab.getAttribute("aria-label"), "新增收藏");
  fab.click();
  assert.ok(doc.getElementById("favorite-modal").classList.contains("active"));
});
