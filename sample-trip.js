// One-click sample trip ("範例旅程"): shows every feature with made-up data.
// It is always local-only: flagged sample:true, id prefix "sample-", no cloud
// identity, never promoted to the cloud, left out of cross-trip totals, and
// removed in one click without touching any other trip.
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.VoyageSampleTrip = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  const SAMPLE_PREFIX = "sample-";

  function isSampleTrip(trip) {
    return Boolean(trip && (trip.sample === true || String(trip.id || "").startsWith(SAMPLE_PREFIX)));
  }

  function isoDate(date) {
    return date.toISOString().slice(0, 10);
  }

  function buildSampleTrip(now = new Date()) {
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 30));
    const day = offset => {
      const d = new Date(start);
      d.setUTCDate(start.getUTCDate() + offset);
      return d;
    };
    const mmdd = d => `${String(d.getUTCMonth() + 1).padStart(2, "0")}/${String(d.getUTCDate()).padStart(2, "0")}`;
    const stamp = now.getTime();
    const item = (n, time, title, content, type, extra = {}) => ({
      id: `${SAMPLE_PREFIX}item-${n}`, time, title, content, type, highlight: false, ...extra
    });
    const rateTime = new Date(stamp - 60 * 60 * 1000).toISOString();

    return {
      id: `${SAMPLE_PREFIX}${stamp}`,
      sample: true,
      title: "範例｜京都・大阪三日小旅行",
      location: "日本 京都・大阪",
      date: isoDate(day(0)),
      duration: 3,
      dateRange: `${mmdd(day(0))} - ${mmdd(day(2))}`,
      travelers: "3人同行",
      members: ["我", "小美", "阿傑"],
      companion: "大學同學",
      luggage: "一人一個登機箱",
      rental: "不租車，搭電車",
      hotel: "京都車站附近的飯店",
      continent: "Asia",
      image: "assets/kyoto_street.png",
      itinerary: {
        title: "京都・大阪三日小旅行",
        dates: `${mmdd(day(0))} - ${mmdd(day(2))}`,
        subInfo: "旅伴: 大學同學 | 住宿: 京都車站附近",
        days: [
          { dayNum: 1, date: isoDate(day(0)), theme: "抵達京都・祇園散步", desc: "下午抵達，先放行李再出門。", items: [
            item(1, "13:30", "關西機場 → 京都", "搭 HARUKA 特急，約 75 分鐘。", "train"),
            item(2, "15:30", "飯店入住", "先寄放行李，休息一下。", "hotel", { address: "京都市下京區東塩小路町" }),
            item(3, "17:00", "祇園・花見小路", "傍晚的石板路很好拍照。", "sight", { address: "京都市東山區祇園町南側", highlight: true }),
            item(4, "19:00", "晚餐：京都拉麵", "範例資料：可以把餐廳加進備案庫。", "food")
          ] },
          { dayNum: 2, date: isoDate(day(1)), theme: "清水寺・伏見稻荷", desc: "早起避開人潮。", items: [
            item(5, "08:00", "清水寺", "早上人比較少。", "sight", { address: "京都市東山區清水1丁目294" }),
            item(6, "11:30", "二年坂・三年坂", "邊走邊吃。", "sight"),
            item(7, "15:00", "伏見稻荷大社", "千本鳥居，往上爬約 1 小時。", "sight", { highlight: true })
          ] },
          { dayNum: 3, date: isoDate(day(2)), theme: "大阪道頓堀・回程", desc: "下午搭機回台灣。", items: [
            item(8, "09:30", "京都 → 大阪", "JR 新快速約 30 分鐘。", "train"),
            item(9, "10:30", "道頓堀・黑門市場", "早午餐吃市場小吃。", "food"),
            item(10, "15:00", "關西機場報到", "預留 2 小時。", "flight")
          ] }
        ]
      },
      alternativeSpots: {
        sights: [{ id: `${SAMPLE_PREFIX}alt-1`, name: "嵐山竹林", subtype: "景點備案", rating: "⭐ 4.5", notes: "下雨天也很美，適合當備案。", hours: "全天開放", address: "京都市右京區嵯峨天龍寺芒ノ馬場町",
          mapsUrl: "https://www.google.com/maps/search/?api=1&query=%E5%B5%90%E5%B1%B1%E7%AB%B9%E6%9E%97" }],
        restaurants: [{ id: `${SAMPLE_PREFIX}alt-2`, name: "錦市場", subtype: "美食備案", rating: "⭐ 4.3", notes: "京都的廚房，邊走邊吃。", hours: "10:00-17:00", address: "京都市中京區錦小路通",
          mapsUrl: "https://www.google.com/maps/search/?api=1&query=%E9%8C%A6%E5%B8%82%E5%A0%B4" }]
      },
      routePlans: [],
      packingList: [
        { id: 1, category: "重要證件 📄", name: "護照", checked: true },
        { id: 2, category: "重要證件 📄", name: "日幣現金與信用卡", checked: false },
        { id: 3, category: "電子配件 🔌", name: "行動電源與轉接頭", checked: false }
      ],
      packingCategories: ["重要證件 📄", "電子配件 🔌"],
      todoList: [{ id: `${SAMPLE_PREFIX}todo-1`, text: "買 ICOCA 卡", done: false }],
      wishlist: [{ id: `${SAMPLE_PREFIX}wish-1`, text: "抹茶甜點", done: false }],
      ledger: [
        { id: `${SAMPLE_PREFIX}exp-1`, name: "HARUKA 車票", day: 1, category: "交通", cost: 1500, splitCount: 3, notes: "", payer: "小美",
          originalCurrency: "TWD", originalAmount: 1500, exchangeRateSnapshot: null },
        { id: `${SAMPLE_PREFIX}exp-2`, name: "京都拉麵", day: 1, category: "餐飲", cost: 625, splitCount: 3, notes: "範例匯率，非真實報價", payer: "",
          originalCurrency: "JPY", originalAmount: 3000,
          exchangeRateSnapshot: { provider: "範例資料（非真實匯率）", status: "sample", observedAt: rateTime, fetchedAt: rateTime, quoteCurrency: "JPY", rate: 4.8 } },
        { id: `${SAMPLE_PREFIX}exp-3`, name: "伏見稻荷御守", day: 2, category: "購物", cost: 0, splitCount: 1, notes: "", payer: "",
          originalCurrency: "JPY", originalAmount: 800, exchangeRateSnapshot: null, conversionPending: true }
      ],
      advances: [
        { id: `${SAMPLE_PREFIX}adv-1`, expenseId: `${SAMPLE_PREFIX}exp-1`, payer: "小美", date: "DAY 1", item: "HARUKA 車票", amount: 1500, splitCount: 3, notes: "" }
      ],
      repayInfo: [],
      vouchers: [],
      guides: [],
      diary: {
        content: "", rating: 5, weather: "晴天", companion: "大學同學", image: "", cost: 0, mode: "post",
        storyTitle: "範例旅程", hashtags: [], locationTag: "京都", status: "draft", publishedAt: null, updatedAt: null, memories: []
      }
    };
  }

  // Returns a new array; existing trips are kept as they are.
  function addSampleTrip(trips, now = new Date()) {
    const list = Array.isArray(trips) ? trips : [];
    const existing = list.find(isSampleTrip);
    if (existing) return { trips: list, trip: existing, added: false };
    const trip = buildSampleTrip(now);
    return { trips: [trip, ...list], trip, added: true };
  }

  function removeSampleTrips(trips) {
    const list = Array.isArray(trips) ? trips : [];
    const kept = list.filter(trip => !isSampleTrip(trip));
    return { trips: kept, removed: list.length - kept.length };
  }

  return { SAMPLE_PREFIX, isSampleTrip, buildSampleTrip, addSampleTrip, removeSampleTrips };
});
