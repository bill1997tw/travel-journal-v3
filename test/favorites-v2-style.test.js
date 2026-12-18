import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const read = file => fs.readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const html = read("index.html");
const source = read("account-favorites.js");
const css = read("favorites-v2.css");
const sw = read("sw.js");
const tagChips = read("tag-chips.js");
const favoritesView = html.slice(html.indexOf('<section id="view-favorites"'), html.indexOf("<!-- ================= 2. 我的旅程列表視圖"));

test("favorites v2 stylesheet is loaded after index.css and cached offline", () => {
  assert.ok(html.indexOf("favorites-v2.css?v=v1") > html.indexOf("index.css?v="), "loaded after index.css");
  assert.match(sw, /"\.\/favorites-v2\.css\?v=v1"/u);
  assert.match(html, /account-favorites\.js\?v=v11/u);
  assert.match(sw, /account-favorites\.js\?v=v11/u);
});

test("mint palette tokens match the measured spec values (light and dark)", () => {
  for (const value of ["#F3FAF6", "#E3F4EC", "#1F2D2A", "#4B5F58", "#0E6E5A", "#2E9C7F", "#5CC8A8", "#8A5A00", "#B42318", "#7FE3C3"]) {
    assert.match(css, new RegExp(value, "iu"), value);
  }
  assert.match(css, /\[data-theme="dark"\] #view-favorites[\s\S]*#0E1A17[\s\S]*#2DD4A7[\s\S]*#06201A/iu);
  for (const [bg, fg] of [["#D9F5E8", "#0E6B55"], ["#FFE1D3", "#8A3B12"], ["#FFF1BF", "#6B4E00"], ["#ECE6FF", "#5B3FA8"], ["#DDF0FF", "#1E5A8A"], ["#FFE0EA", "#9B2C55"]]) {
    assert.match(css, new RegExp(`${bg}[\\s\\S]{0,60}${fg}`, "iu"), `${bg}/${fg}`);
  }
});

test("rating uses the accessible token instead of the failing inline colour", () => {
  assert.doesNotMatch(source, /#a66b05/iu);
  assert.match(css, /\.favorite-rating\s*\{[^}]*color:\s*var\(--fav-rating\)/u);
});

test("no text glyph icons remain in the favorites view or cards", () => {
  for (const glyph of ["♡", "▦", "☷", "✎", "▤", "↗", "⌕"]) {
    assert.ok(!favoritesView.includes(glyph), `view has ${glyph}`);
    assert.ok(!source.includes(glyph), `script has ${glyph}`);
  }
  assert.doesNotMatch(html, /dashboard-favorites-icon">♡/u);
});

test("touch targets, sticky chips, safe-area FAB, focus ring and reduced motion are specified", () => {
  assert.match(css, /--fav-touch:\s*44px/u);
  assert.match(css, /\.favorite-more\s*\{[^}]*width:\s*48px[^}]*height:\s*48px/u);
  assert.match(css, /\.favorite-add-trip\s*\{[^}]*min-height:\s*48px/u);
  assert.match(css, /\.favorites-collections\s*\{[^}]*position:\s*sticky/u);
  assert.match(css, /\.favorite-fab\s*\{[^}]*width:\s*56px[^}]*height:\s*56px[^}]*bottom:\s*calc\(16px \+ env\(safe-area-inset-bottom, 0px\)\)/u);
  assert.match(css, /padding-bottom:\s*96px/u);
  assert.match(css, /body\[data-current-view="favorites"\] #favorite-fab\s*\{[^}]*display:\s*inline-flex/u);
  assert.match(css, /#favorite-fab\.favorite-fab\s*\{[^}]*bottom:\s*var\(--voyage-dock-clearance/u);
  assert.match(css, /#favorite-more-sheet\s*\{[^}]*z-index:\s*10050/u);
  assert.match(css, /:focus-visible\s*\{[^}]*outline:\s*2px solid var\(--fav-mint-line\)/u);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/u);
  assert.match(css, /\.favorite-tag button\s*\{[^}]*min-width:\s*44px[^}]*min-height:\s*44px/u);
  assert.match(tagChips, /aria-label="移除標籤/u);
});

test("ticket stub: perforation, side notches and a tilted sticker", () => {
  assert.match(css, /\.ticket-perforation::before\s*\{[^}]*dashed/u);
  assert.match(css, /radial-gradient\(circle at 0 /u);
  assert.match(css, /\.favorite-card-kind\s*\{[^}]*rotate\(-3deg\)/u);
});

test("favorites view has the floating add button, undo region and empty state action", () => {
  assert.match(favoritesView, /id="favorite-fab"[^>]*aria-label="新增收藏"/u);
  assert.match(source, /id="favorite-undo"|favorite-undo/u);
  assert.match(source, /新增第一個收藏/u);
  assert.match(source, /favorite-skeleton/u);
});
