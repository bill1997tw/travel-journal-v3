"use strict";
// 行程表列印／PDF：只含行程，不含帳目、付款資訊、票券與任何連結。
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { buildPrintableItinerary, stripLinks } = require("../itinerary-print.js");

const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");

const trip = {
  title: "東京<三日>", location: "東京", dateRange: "2026/12/24 - 12/26",
  itinerary: { days: [
    { dayNum: 1, date: "2026-12-24", theme: "淺草", desc: "抵達後休息", items: [
      { time: "10:00", title: "淺草寺", content: "參拜 https://tickets.example.com/abc?token=secret\n記得帶零錢", address: "東京都台東區" },
      { time: "18:30", title: "<script>alert(1)</script>晚餐", content: "www.booking.example/xyz" }
    ] },
    { dayNum: 2, date: "2026-12-25", theme: "澀谷", items: [] }
  ] },
  ledger: [{ name: "機票", cost: 6500, originalCurrency: "TWD" }],
  advances: [{ payer: "小明", amount: 3000 }],
  repayInfo: [{ bank: "台灣銀行", account: "000-1234567890" }],
  vouchers: [{ title: "JR Pass", link: "https://voucher.example.com/qr", fileUrl: "data:application/pdf;base64,AAAA" }]
};

test("the printout has the itinerary and nothing private", () => {
  const html = buildPrintableItinerary(trip, { printedAt: new Date("2026-12-21T00:00:00Z") });
  for (const text of ["東京&lt;三日&gt;", "2026/12/24 - 12/26", "DAY 1", "淺草寺", "10:00", "記得帶零錢", "東京都台東區", "DAY 2", "這一天尚未安排行程"]) {
    assert.ok(html.includes(text), text);
  }
  for (const secret of ["https://", "www.", "token=secret", "6500", "6,500", "機票", "3000", "小明", "000-1234567890", "台灣銀行", "JR Pass", "voucher", "base64"]) {
    assert.ok(!html.includes(secret), `must not print ${secret}`);
  }
  assert.ok(!html.includes("<script>"), "escaped");
  assert.equal(stripLinks("a https://x.y/z b"), "a  b");
  assert.ok(!/<header|<footer/.test(html), "no generic header/footer that app styles would restyle");
});

test("print rule outranks the guest page rule that hides other body children", () => {
  const source = read("itinerary-print.js");
  // body.guest-readonly-active > :not(#a):not(#b) is (2 ids, 1 class, 1 element); ours must be higher.
  assert.match(source, /html body\.voyage-printing > div#\$\{ROOT_ID\}#\$\{ROOT_ID\} \{ display: block !important;/);
  assert.match(read("index.css"), /body\.guest-readonly-active > :not\(#guest-readonly-root\):not\(#guest-invalid-overlay\)/);
});

test("owner and guest pages offer print, and the asset is cached with the shell", () => {
  const html = read("index.html");
  const sw = read("sw.js");
  assert.match(html, /<script src="itinerary-print\.js\?v=v1"><\/script>/);
  assert.match(html, /id="ws-print-trip-btn" onclick="printActiveItinerary\(\)"/);
  assert.match(html, /data-mobile-workspace-action="print"/);
  assert.match(sw, /"\.\/itinerary-print\.js\?v=v1"/);
  assert.match(read("app.js"), /window\.printActiveItinerary = function/);
  const share = read("account-cloud-share.js");
  assert.match(share, /guest-share-print-button/);
  assert.match(share, /VoyageItineraryPrint\.printItinerary\(latestTrip\)/);
});
