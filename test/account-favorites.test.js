import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const source = fs.readFileSync(new URL("../account-favorites.js", import.meta.url), "utf8");
const app = fs.readFileSync(new URL("../app.js", import.meta.url), "utf8");
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const share = fs.readFileSync(new URL("../account-cloud-share.js", import.meta.url), "utf8");
const sw = fs.readFileSync(new URL("../sw.js", import.meta.url), "utf8");
const css = fs.readFileSync(new URL("../index.css", import.meta.url), "utf8");
const tagChips = fs.readFileSync(new URL("../tag-chips.js", import.meta.url), "utf8");

test("favorite journal has an account-level navigation view and editor", () => {
  assert.match(html, /data-view="favorites"/u);
  assert.match(html, /id="view-favorites"/u);
  assert.match(html, /id="favorite-form"/u);
  assert.match(html, /id="favorite-collection-form"/u);
  assert.match(html, /account-favorites\.js\?v=v11/u);
});

test("favorites load and write only through private account tables", () => {
  assert.match(source, /from\("favorite_collections"\)/u);
  assert.match(source, /from\("favorite_items"\)/u);
  assert.match(source, /user_id: state\.user\.id/u);
  assert.match(source, /\.eq\("user_id", state\.user\.id\)/u);
  assert.doesNotMatch(share, /favorite_items/u);
  assert.doesNotMatch(share, /favorite_collections/u);
});

test("favorite sources and covers accept web URLs only", () => {
  assert.match(source, /url\.protocol === "http:" \|\| url\.protocol === "https:"/u);
  assert.match(source, /來源網址格式不正確/u);
  assert.match(source, /封面網址格式不正確/u);
  assert.doesNotMatch(source, /<iframe/u);
});

test("favorite tags are entered and removed as separate colored chips", () => {
  assert.match(html, /id="favorite-tag-input"/u);
  assert.match(html, /id="favorite-tag-add"/u);
  assert.match(source, /data-favorite-tag-remove/u);
  assert.match(source, /VoyageTagChips\?\.render/u);
  assert.match(tagChips, /favorite-tag-color-/u);
  assert.match(source, /event\.key !== "Enter"/u);
});

test("favorite covers support private drag and drop uploads", () => {
  assert.match(html, /id="favorite-cover-upload"/u);
  assert.match(html, /accept="image\/jpeg,image\/png,image\/webp"/u);
  assert.match(source, /storage:\/\//u);
  assert.match(source, /\.storage\s*\.from\(STORAGE_BUCKET\)\s*\.upload/su);
  assert.match(source, /createSignedUrl\(path, 60 \* 60\)/u);
  assert.match(source, /favorite-cover-error/u);
});

test("favorite card actions keep one clear primary action and relaxed utility rows", () => {
  assert.match(source, /class="favorite-add-trip"/u);
  // v2 (spec 2026-12-18): the ticket stub keeps 加入行程 plus a 更多 menu; the rest lives in the sheet.
  const v2css = fs.readFileSync(new URL("../favorites-v2.css", import.meta.url), "utf8");
  assert.match(source, /class="favorite-card-actions ticket-stub"/u);
  assert.match(source, /data-favorite-more=/u);
  assert.match(source, /class="favorite-source-link" data-sheet-action="source"/u);
  assert.match(source, /data-sheet-action="edit"/u);
  assert.match(source, /class="favorite-delete" data-sheet-action="delete"/u);
  assert.doesNotMatch(source, /favorite-card-secondary-actions/u);
  assert.match(v2css, /\.favorite-card-actions\s*\{[^}]*display:\s*grid[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\) 48px/u);
  assert.match(v2css, /\.favorite-card-actions::before\s*\{[^}]*content:\s*none/u);
});

test("long favorite notes can be expanded and collapsed without losing content", () => {
  assert.match(source, /function favoriteNotesHtml\(notes\)/u);
  assert.match(source, /<details class="favorite-card-notes">/u);
  assert.match(source, /favorite-card-notes-expand">展開/u);
  assert.match(source, /favorite-card-notes-collapse">收合/u);
  assert.match(source, /value\.length <= 28/u);
  assert.match(css, /\.favorite-card-notes\[open\] \.favorite-card-notes-preview/u);
  assert.match(css, /white-space:\s*pre-wrap/u);
});

test("adding a favorite creates a trip snapshot instead of a live cloud link", () => {
  assert.match(app, /addFavoriteSnapshotToTrip\(tripId, dayNum, time, favorite\)/u);
  assert.match(app, /favoriteSnapshotId:/u);
  assert.match(app, /由私人收藏日記加入/u);
  assert.doesNotMatch(app, /from\("favorite_items"\)/u);
});

test("favorites can create independent travel guide snapshots", () => {
  assert.match(source, /data-favorite-add-guide/u);
  assert.match(html, /id="favorite-trip-mode"/u);
  assert.match(app, /addFavoriteSnapshotToGuide\(tripId, favorite\)/u);
  assert.match(app, /hasFavoriteSnapshotInGuide\(tripId, favoriteId\)/u);
  assert.match(app, /description: String\(favorite\.notes/u);
  assert.match(app, /region: String\(favorite\.location/u);
  assert.match(app, /favorite\.kind === "place" \|\| favorite\.kind === "food"/u);
  assert.match(app, /favoriteSnapshotId/u);
  assert.match(source, /這筆收藏已經加入該旅程的攻略庫/u);
});

test("private favorite covers are copied into durable guide snapshot assets", () => {
  assert.match(source, /const GUIDE_SNAPSHOT_BUCKET = "travel-guide-assets"/u);
  assert.match(source, /function prepareGuideSnapshotCover/u);
  assert.match(source, /\.storage\.from\(STORAGE_BUCKET\)\.download\(sourcePath\)/u);
  assert.match(source, /\.storage\.from\(GUIDE_SNAPSHOT_BUCKET\)\.upload/u);
  assert.match(source, /getPublicUrl\(targetPath\)/u);
  assert.match(source, /removeGuideSnapshotCover/u);
  assert.match(source, /原始私人收藏仍不會公開/u);
  assert.match(app, /coverStoragePath/u);
});

test("favorite release invalidates offline shell", () => {
  assert.match(sw, /voyage-book-shell-v108/u);
  assert.match(sw, /\.\/account-favorites\.js/u);
});
