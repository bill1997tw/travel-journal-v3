// 旅程備份：整趟旅程匯出成 JSON，之後可匯入還原。
// 匯入永遠「新增」一趟本機旅程（新 id、無雲端身分），絕不覆蓋既有旅程；
// 同名時加上「（匯入）」。檔案大小、格式版本與危險鍵名都會先檢查。
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.VoyageTripBackup = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  const FORMAT = "voyage-book-trip-backup";
  const VERSION = 1;
  const MAX_BYTES = 25 * 1024 * 1024;
  const IDENTITY_KEYS = ["_cloud", "clientTripUuid", "sample"];
  const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function stripIdentity(trip) {
    const copy = clone(trip);
    for (const key of IDENTITY_KEYS) delete copy[key];
    return copy;
  }

  function createBackup(trip, now = new Date()) {
    if (!trip || typeof trip !== "object") throw new TypeError("trip_required");
    return { format: FORMAT, version: VERSION, exportedAt: now.toISOString(), trip: stripIdentity(trip) };
  }

  function backupFileName(trip, now = new Date()) {
    const title = String(trip?.title || "trip").replace(/[\\/:*?"<>|\s]+/g, "-").replace(/-+/g, "-").slice(0, 40) || "trip";
    return `voyage-backup-${title}-${now.toISOString().slice(0, 10)}.json`;
  }

  function summarize(trip) {
    const days = Array.isArray(trip.itinerary?.days) ? trip.itinerary.days : [];
    const count = value => (Array.isArray(value) ? value.length : 0);
    return {
      title: String(trip.title || ""),
      location: String(trip.location || ""),
      dates: String(trip.dateRange || trip.date || ""),
      days: days.length,
      items: days.reduce((sum, day) => sum + count(day?.items), 0),
      expenses: count(trip.ledger),
      advances: count(trip.advances),
      vouchers: count(trip.vouchers),
      guides: count(trip.guides),
      checklist: count(trip.packingList) + count(trip.todoList) + count(trip.wishlist)
    };
  }

  function parseBackup(text) {
    const source = String(text ?? "");
    if (!source.trim()) return { ok: false, error: "empty" };
    if (source.length > MAX_BYTES) return { ok: false, error: "too_large" };
    let unsafe = false;
    let data;
    try {
      data = JSON.parse(source, (key, value) => {
        if (FORBIDDEN_KEYS.has(key)) unsafe = true;
        return value;
      });
    } catch {
      return { ok: false, error: "not_json" };
    }
    if (unsafe) return { ok: false, error: "unsafe_keys" };
    if (!data || data.format !== FORMAT) return { ok: false, error: "not_a_backup" };
    if (data.version !== VERSION) return { ok: false, error: "unsupported_version" };
    const trip = data.trip;
    if (!trip || typeof trip !== "object" || Array.isArray(trip) || !String(trip.title || "").trim()) {
      return { ok: false, error: "invalid_trip" };
    }
    return { ok: true, trip: stripIdentity(trip), exportedAt: String(data.exportedAt || ""), summary: summarize(trip) };
  }

  // Returns a new list with the restored trip first; existing trips are not changed.
  function importBackupTrip(trips, backupTrip, options = {}) {
    const list = Array.isArray(trips) ? trips : [];
    const now = options.now || Date.now();
    const trip = stripIdentity(backupTrip);
    let id = `trip-${now}`;
    for (let n = 1; list.some(existing => existing?.id === id); n += 1) id = `trip-${now}-${n}`;
    trip.id = id;
    const uuid = options.randomUuid?.();
    if (uuid) trip.clientTripUuid = uuid;
    const title = String(trip.title || "").trim();
    if (list.some(existing => String(existing?.title || "").trim() === title)) trip.title = `${title}（匯入）`;
    return { trips: [trip, ...list], trip };
  }

  const ERROR_MESSAGES = Object.freeze({
    empty: "檔案是空的。",
    too_large: "檔案太大（上限 25 MB）。",
    not_json: "這不是有效的 JSON 檔案。",
    unsafe_keys: "檔案含有不安全的欄位，已拒絕匯入。",
    not_a_backup: "這不是小本本的旅程備份檔（行程 JSON 請用「匯入行程 JSON」）。",
    unsupported_version: "備份檔版本不支援，請更新後再試。",
    invalid_trip: "備份檔內的旅程資料不完整。"
  });

  return { FORMAT, VERSION, MAX_BYTES, createBackup, backupFileName, parseBackup, importBackupTrip, summarize, stripIdentity, ERROR_MESSAGES };
});
