"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { mapsLinkKind, parseMapsLink, scheduleNavigation } = require("../daily-tools");
const handler = require("../api/google-maps-place");
const { formatAddress, resolvePlace } = handler._test;

// Real redirect targets of public maps.app.goo.gl links, recorded 2026-12-25 without tracking parameters.
const q = text => "https://maps.google.com?q=" + encodeURIComponent(text).replace(/%20/g, "+") + "&ftid=0x1:0x2&entry=gps";
const place = (name, tail) => "https://www.google.com/maps/place/" + encodeURIComponent(name).replace(/%20/g, "+") + "/" + tail;
const ZOO = place("臺北市立動物園", "@25.072675,121.4306387,12z/data=!4m7!3m6!1s0x3442aa604a32818f:0xaafe06fd09b4d766!8m2!3d24.9985635!4d121.5809857!16zL20vMGJyNTY3");

const read = url => {
  const { name, address, point, reason } = parseMapsLink(url);
  return [name, address, point && `${point.lat},${point.lng}`, reason];
};

test("the pin in the data block wins over the screen centre in the path", () => {
  assert.deepEqual(read(ZOO), ["臺北市立動物園", "", "24.9985635,121.5809857", ""]);
  // A named place without a pin has no trustworthy coordinates, only a viewport.
  assert.deepEqual(read(place("奇美博物館", "@22.93,120.22,17z")), ["奇美博物館", "", null, ""]);
  assert.deepEqual(read(place("摩茲工寮 / MozTW Space", "@25.04,121.51,738m/data=!8m2!3d25.043041!4d121.513371")),
    ["摩茲工寮 / MozTW Space", "", "25.043041,121.513371", ""]);
});

test("phone shares carry name and address as one text and are split only where the format is clear", () => {
  const cases = [
    [q("10090臺北市中正區水源里汀州路三段174-1號龜記茗品 公館店"), "龜記茗品 公館店", "10090臺北市中正區水源里汀州路三段174-1號"],
    [q("108台北市萬華區武昌街二段77號XRAGE西門店3F"), "XRAGE西門店3F", "108台北市萬華區武昌街二段77號"],
    [q("811高雄市楠梓區惠民路327號合理便當（健康飲食餐盒）"), "合理便當（健康飲食餐盒）", "811高雄市楠梓區惠民路327號"],
    [place("103臺北市大同區光能里南京西路25巷18之6號娘子家咖啡2樓", "data=!4m2!3m1!1s0x1:0x2!18m1!1e1"), "娘子家咖啡2樓", "103臺北市大同區光能里南京西路25巷18之6號"],
    [q("260宜蘭縣宜蘭市和睦路非橋下泉哥QQ蛋"), "", "260宜蘭縣宜蘭市和睦路非橋下泉哥QQ蛋"],
    [q("〒104-0045 東京都中央区築地２丁目１２−９ 築地すし兆 別館"), "築地すし兆 別館", "〒104-0045 東京都中央区築地２丁目１２−９"],
    [q("〒604-8016 京都府京都市中京区下樵木町１９９−６ RINSEN AVENUEビル 1F タイキッチン BARAMEE"), "タイキッチン BARAMEE", "〒604-8016 京都府京都市中京区下樵木町１９９−６ RINSEN AVENUEビル 1F"],
    [q("楊国福麻辣湯 銀座店 東京都中央区銀座 5-11-13 幸田ビル B1F～1F, 東京都 104-0061"), "楊国福麻辣湯 銀座店", "東京都中央区銀座 5-11-13 幸田ビル B1F～1F, 東京都 104-0061"],
    [q("一寸法師 4 Chome-148-6 Kiyomizu, Higashiyama Ward, Kyoto, 605-0862日本"), "一寸法師", "4 Chome-148-6 Kiyomizu, Higashiyama Ward, Kyoto, 605-0862日本"],
    [q("대한민국 서울특별시 종로구 삼일대로17길 19 청기와타운 종로점 (Blue Roof Town , Jongno)"), "청기와타운 종로점 (Blue Roof Town , Jongno)", "대한민국 서울특별시 종로구 삼일대로17길 19"],
    [q("Kodai-ji Temple, 526 Shimokawaracho, Higashiyama Ward, Kyoto, 605-0825, Japan"), "Kodai-ji Temple", "526 Shimokawaracho, Higashiyama Ward, Kyoto, 605-0825, Japan"],
    [q("Orla 6B, 00-143 Warszawa"), "", "Orla 6B, 00-143 Warszawa"]
  ];
  for (const [url, name, address] of cases) assert.deepEqual(read(url), [name, address, null, ""], url);
  // Names that merely start like an address stay names.
  for (const name of ["臺北市立動物園", "7-ELEVEN 鑫國際門市", "85度C", "台北101"]) {
    assert.deepEqual(read(place(name, "")), [name, "", null, ""]);
  }
});

test("coordinate links are read in every form Google produces", () => {
  const point = "25.027714,121.508244";
  assert.deepEqual(read("https://www.google.com/maps/search/25.027714,+121.508244"), ["", "", point, ""]);
  assert.deepEqual(read("https://www.google.com/maps?q=25.027714,121.508244"), ["", "", point, ""]);
  assert.deepEqual(read("https://www.google.com/maps/search/?api=1&query=25.027714%2C121.508244"), ["", "", point, ""]);
  const dms = parseMapsLink(`https://www.google.com.tw/maps/place/25%C2%B017'26.6%22N+121%C2%B030'37.7%22E/@25.2,121.5,144m`);
  assert.equal(dms.name, "");
  assert.ok(Math.abs(dms.point.lat - 25.290722) < 1e-4 && Math.abs(dms.point.lng - 121.510472) < 1e-4);
  const centre = parseMapsLink("https://www.google.com/maps/@25.0339,121.5645,17z");
  assert.equal(centre.approximate, true);
  assert.deepEqual(read("https://www.google.com/maps?q=95.1,200.2")[2], null);
});

test("links that are not one place are refused with a reason", () => {
  const reason = url => parseMapsLink(url).reason;
  assert.equal(reason("https://www.google.com/maps/dir/A/B/data=!8m2!3d42.0!4d-93.6"), "directions");
  assert.equal(reason("https://maps.google.com/?daddr=A&saddr=1,2"), "directions");
  assert.equal(reason("https://www.google.com/maps/d/viewer?mid=abc"), "custom_map");
  assert.equal(reason("https://www.google.com/maps/placelists/list/abc"), "saved_list");
  assert.equal(reason("https://www.google.com/maps/@/data=!3m1!4b1!4m3!11m2!2sabc!3e3"), "saved_list");
  assert.equal(reason("https://www.google.com/maps/@22.96,120.31,3a,75y,284h,79t/data=!3m4!1e1"), "street_view");
  assert.equal(reason("https://www.google.com/maps/place//data=!4m2!3m1!1s0x1:0x2"), "no_place");
  assert.equal(reason("https://maps.app.goo.gl/abc"), "short_link");
  for (const url of ["", "台北101", "https://example.com/?u=google.com/maps", "https://maps.app.goo.gl.example.com/a",
    "https://google.com.example.com/maps/place/a", "https://user@maps.app.goo.gl/a", "https://maps.app.goo.gl:8443/a",
    "https://www.google.com/search?q=a", "file:///maps/place/a", "https://goo.gl/abc"]) {
    assert.equal(mapsLinkKind(url), "", url);
    assert.equal(reason(url), "not_google_maps", url);
  }
});

test("navigation uses the pin, then the address, and keeps Korea on NAVER", () => {
  const destination = item => new URL(scheduleNavigation(item, "台北").url).searchParams.get("destination");
  assert.equal(destination({ title: "看動物", address: "臺北市文山區新光路二段30號", mapsUrl: ZOO }), "24.9985635,121.5809857");
  assert.equal(new URL(scheduleNavigation({ title: "看動物", mapsUrl: ZOO }, "台北").url).pathname, "/maps/dir/");
  // A free-form title next to an address sends Google to another shop, so the address stands alone.
  assert.equal(destination({ title: "午餐吃拉麵", address: "臺南市仁德區文華路二段66號", mapsUrl: "https://maps.app.goo.gl/x" }), "臺南市仁德區文華路二段66號");
  assert.equal(destination({ title: "龍山寺", mapsUrl: "https://maps.app.goo.gl/x" }), "龍山寺 台北");
  assert.equal(destination({ mapsUrl: ZOO }), "24.9985635,121.5809857");
  // A screen centre only helps when nothing better was entered.
  const centre = "https://www.google.com/maps/@25.0339,121.5645,17z";
  assert.equal(destination({ title: "看動物", address: "臺北市文山區新光路二段30號", mapsUrl: centre }), "臺北市文山區新光路二段30號");
  assert.equal(destination({ title: "看動物", mapsUrl: centre }), "25.0339,121.5645");
  const palace = place("景福宮", "@37.5,126.9,17z/data=!8m2!3d37.579617!4d126.977041");
  const korea = scheduleNavigation({ title: "景福宮", address: "서울특별시 종로구 사직로 161", mapsUrl: palace }, "首爾");
  assert.equal(korea.provider, "NAVER");
  assert.equal(decodeURIComponent(new URL(korea.url).pathname), "/p/search/서울특별시 종로구 사직로 161");
});

const osm = (address, extra = {}) => ({ lat: "25.0", lon: "121.5", name: "", address, ...extra });
const at = { lat: 25, lng: 121.5 };

test("reverse geocoded addresses read naturally and never borrow a neighbour's name or number", () => {
  const taipei = { shop: "Devialet", house_number: "45", road: "市府路", neighbourhood: "西村里", suburb: "信義區", village: "信義商圈", city: "臺北市", postcode: "110", country: "臺灣", country_code: "tw" };
  assert.equal(formatAddress(osm(taipei, { name: "Devialet" }), at, "台北101"), "臺北市信義區市府路45號");
  // 28 m away: the number belongs to something else, the road is still right.
  assert.equal(formatAddress(osm(taipei, { name: "Devialet", lat: "25.00025" }), at, "台北101"), "臺北市信義區市府路");
  assert.equal(formatAddress(osm(taipei, { name: "台北101", lat: "25.00025" }), at, "台北101 購物中心"), "臺北市信義區市府路45號");
  assert.equal(formatAddress(osm(taipei, { lat: "25.01" }), at), "臺北市信義區西村里");
  assert.equal(formatAddress(osm({ road: "祝山林道支線", city_district: "中正村", town: "阿里山鄉", county: "嘉義縣", country_code: "tw" }), at), "嘉義縣阿里山鄉祝山林道支線");
  assert.equal(formatAddress(osm({ house_number: "46號", road: "永福路二段", suburb: "中西區", city: "臺南市", country_code: "tw" }), at), "臺南市中西區永福路二段46號");
  assert.equal(formatAddress(osm({ information: "西境内案内図", house_number: "1", administrative: "浅草二丁目", quarter: "浅草", city: "臺東區", "ISO3166-2-lvl4": "JP-13", country: "日本", country_code: "jp" }), at), "日本東京都臺東區浅草二丁目1");
  assert.equal(formatAddress(osm({ house_number: "105", road: "남산공원길", quarter: "龍山洞2街", borough: "龍山區", city: "首爾特別市", country: "南韓", country_code: "kr" }), at), "韓國首爾特別市龍山區龍山洞2街 남산공원길 105");
  assert.equal(formatAddress(osm({ country: "臺灣", country_code: "tw" }), at), "");
  assert.equal(formatAddress({ error: "Unable to geocode" }, at), "");
});

const reply = (status, location, body) => ({ status, ok: status === 200, headers: new Headers(location ? { location } : {}), json: async () => body });

test("a short link is followed by HEAD only and the Google page is never requested", async () => {
  const calls = [];
  const fetchImpl = async (url, options = {}) => {
    calls.push([options.method || "GET", new URL(url).hostname]);
    if (url.startsWith("https://maps.app.goo.gl/")) return reply(302, ZOO + "?entry=tts&skid=secret");
    assert.match(options.headers["user-agent"], /VoyageBook/);
    assert.match(new URL(url).searchParams.get("accept-language"), /^zh-TW/);
    return reply(200, "", osm({ house_number: "30號", road: "新光路二段", suburb: "文山區", city: "臺北市", country_code: "tw" }, { lat: "24.9985", lon: "121.5809", name: "臺北市立動物園" }));
  };
  const result = await resolvePlace("https://maps.app.goo.gl/zoo", fetchImpl);
  assert.deepEqual(calls, [["HEAD", "maps.app.goo.gl"], ["GET", "nominatim.openstreetmap.org"]]);
  assert.equal(result.name, "臺北市立動物園");
  assert.equal(result.address, "臺北市文山區新光路二段30號");
  assert.deepEqual([result.lat, result.lng, result.addressSource], [24.9985635, 121.5809857, "osm"]);
  assert.doesNotMatch(result.resolvedUrl, /skid|entry/);
  assert.deepEqual(parseMapsLink(result.resolvedUrl).point, { lat: 24.9985635, lng: 121.5809857 });
});

test("failures stay empty: dead links, unknown redirects, timeouts and a refused geocoder", async t => {
  t.mock.method(console, "error", () => {});
  const once = response => async () => response;
  assert.deepEqual(await resolvePlace("https://maps.app.goo.gl/x", once(reply(404))), { ok: false, reason: "short_link_dead" });
  assert.deepEqual(await resolvePlace("https://maps.app.goo.gl/x", once(reply(200))), { ok: false, reason: "lookup_failed" });
  assert.deepEqual(await resolvePlace("https://maps.app.goo.gl/x", async () => { throw new Error("timeout"); }), { ok: false, reason: "lookup_failed" });
  const contacted = [];
  assert.deepEqual(await resolvePlace("https://maps.app.goo.gl/x", async url => { contacted.push(url); return reply(302, "http://169.254.169.254/maps/"); }), { ok: false, reason: "no_place" });
  assert.deepEqual(contacted, ["https://maps.app.goo.gl/x"], "a foreign redirect target is never fetched");
  const refused = await resolvePlace("https://www.google.com/maps?q=23.5,120.8", once(reply(403)));
  assert.deepEqual([refused.ok, refused.address, refused.lat], [true, "", 23.5]);
  assert.equal(console.error.mock.calls.every(call => !JSON.stringify(call.arguments).includes("23.5")), true);
});

test("the endpoint rejects other hosts before any request and keeps the fields older pages read", async t => {
  const fetchMock = t.mock.method(globalThis, "fetch", async () => { throw new Error("must not fetch"); });
  const call = async url => {
    let status, body;
    await handler({ query: { url } }, { status(code) { status = code; return this; }, json(value) { body = value; } });
    return [status, body];
  };
  const [status, body] = await call("https://example.com/?next=https://www.google.com/maps");
  assert.deepEqual([status, body.ok, body.reason], [400, false, "not_google_maps"]);
  const [, phone] = await call(q("811高雄市楠梓區惠民路327號合理便當"));
  assert.deepEqual([phone.ok, phone.name, phone.address, phone.rating, phone.hours, phone.category], [true, "合理便當", "811高雄市楠梓區惠民路327號", "", "", ""]);
  assert.equal(fetchMock.mock.callCount(), 0);
});
