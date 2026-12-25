(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.VoyageDailyTools = Object.freeze(api);
})(typeof window === "undefined" ? globalThis : window, function () {
  "use strict";

  const text = value => typeof value === "string" ? value.trim() : "";
  const label = value => text(value).normalize("NFKC").toLowerCase().replace(/\s+/g," ");
  const korea = /韓國|韩国|首爾|首尔|釜山|濟州|济州|仁川|大邱|江陵|慶州|庆州|대한민국|한국|서울|부산|제주|인천|대구|경주|\b(?:korea|seoul|busan|jeju|incheon|daegu|gyeongju)\b/i;

  // --- Google Maps links -------------------------------------------------
  // Everything here reads the link text only. Nothing is fetched.
  const GOOGLE_HOST = /^(?:(?:www|maps)\.)?google\.(?:com|[a-z]{2}|com?\.[a-z]{2})$/;
  const CJK = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;
  const COORDINATE_TEXT = /^(?:loc:)?\s*\(?\s*([+-]?\d{1,3}(?:\.\d+)?)\s*[,，]\s*([+-]?\d{1,3}(?:\.\d+)?)\s*\)?$/;
  const DMS_TEXT = /^(\d{1,3})°(\d{1,2})['′](\d{1,2}(?:\.\d+)?)["″]([NS])[\s,]+(\d{1,3})°(\d{1,2})['′](\d{1,2}(?:\.\d+)?)["″]([EW])$/;

  function mapsPoint(lat, lng) {
    const point = {lat:Number(lat), lng:Number(lng)};
    return Number.isFinite(point.lat) && Number.isFinite(point.lng) && Math.abs(point.lat) <= 90 &&
      Math.abs(point.lng) <= 180 && (point.lat !== 0 || point.lng !== 0) ? point : null;
  }

  function parseCoordinateText(value) {
    const plain = COORDINATE_TEXT.exec(value);
    if (plain) return mapsPoint(plain[1], plain[2]);
    const dms = DMS_TEXT.exec(value);
    if (!dms) return null;
    const degrees = (d, m, s, side) => (Number(d) + m / 60 + s / 3600) * (/[SW]/.test(side) ? -1 : 1);
    return mapsPoint(degrees(...dms.slice(1, 5)), degrees(...dms.slice(5, 9)));
  }

  // Phone shares put name and address into one string. Split only where the format is unambiguous;
  // otherwise keep the whole string as the address and leave the name to the traveller.
  function splitPlaceText(value, listing) {
    const all = text(value);
    const split = (address, name) => ({name:text(name).replace(/^[,，、\s-]+/, ""), address:text(address)});
    const taiwan = /^((?:台灣|臺灣)?(?:\d{3,6})?\s?(?:台灣|臺灣)?[^\s\d,]{2}[縣市][^,]*?[區鄉鎮市村里鄰路街道段巷弄][^,]*?\d+(?:[-之‐−]\d+)*號(?:之\d+)?(?:(?:地下)?[B\d一二三四五六七八九十]+樓(?:之\d+)?)?)(.*)$/.exec(all) ||
      /^(\d{3,6}, .*?\d+(?:-\d+)?號)(.*)$/.exec(all);
    if (taiwan) return split(taiwan[1], taiwan[2]);
    if (/^\d{3,6}\s?(?:台灣|臺灣)?[^\s\d,]{2}[縣市]/.test(all)) return split(all, "");

    if (/^(?:日本[\s、,]*)?〒/.test(all)) {
      const japan = /^((?:日本[\s、,]*)?〒\d{3}-?\d{4} .*?[0-9０-９](?:番地?|号)?) (?!Chome)(.+)$/.exec(all);
      if (!japan) return split(all, "");
      const building = /^(.*?ビル(?:ディング)?(?: (?:地下|B)?\d+(?:F|階)?)?) (.+)$/.exec(japan[2]);
      return building ? split(japan[1] + " " + building[1], building[2]) : split(japan[1], japan[2]);
    }
    const prefecture = /^(.+?)\s((?:東京都|北海道|(?:京都|大阪)府|[^\s\d]{2,3}県)\S*[市区郡町村].*)$/.exec(all);
    if (prefecture) return split(prefecture[2], prefecture[1]);

    const korea = /^((?:대한민국 )?\S+[시도] (?:\S+[시군구] )?(?:\S+[읍면구] )?\S+(?:로|길|동|리|가) \d+(?:-\d+)?)(?:\s(.+))?$/.exec(all);
    if (korea) return split(korea[1], korea[2]);
    if (!listing || !all.includes(",")) return {name:all, address:""};

    const comma = all.indexOf(",");
    const first = all.slice(0, comma), rest = text(all.slice(comma + 1));
    const local = /^(.*?\D)\s?(\d+(?:[-−]\d+)*(?: Chome[-−][\d−-]+)? [A-Za-z].*)$/.exec(first);
    if (local && CJK.test(local[1])) return split(local[2] + ", " + rest, local[1]);
    return /\d/.test(first) || /^\d+[A-Za-z]?(?:,|$)/.test(rest) ? split(all, "") : split(rest, first);
  }

  function readMapsUrl(value) {
    try {
      if (text(value).length > 4000) return null;
      const url = new URL(text(value));
      return /^https?:$/.test(url.protocol) && !url.username && !url.password && !url.port ? url : null;
    } catch { return null; }
  }

  function mapsLinkKind(value) {
    const url = readMapsUrl(value);
    if (!url) return "";
    if (url.hostname === "maps.app.goo.gl" || (url.hostname === "goo.gl" && url.pathname.startsWith("/maps/"))) return "short";
    return GOOGLE_HOST.test(url.hostname) && (url.hostname.startsWith("maps.") || /^\/maps(?:\/|$)/.test(url.pathname)) ? "full" : "";
  }

  // {name, address, point, approximate, reason}. reason says why the link is not a single place.
  function parseMapsLink(value) {
    const result = {name:"", address:"", point:null, approximate:false, reason:""};
    const refuse = reason => ({...result, reason});
    const kind = mapsLinkKind(value);
    if (kind !== "full") return refuse(kind === "short" ? "short_link" : "not_google_maps");
    const url = readMapsUrl(value);
    const decode = part => {
      try { return decodeURIComponent(part.replace(/\+/g, " ")); } catch { return ""; }
    };
    // Split before decoding: a place name may itself contain "/", "@" or "?".
    const parts = url.pathname.split("/").slice(1).map(decode);
    const section = parts[0] === "maps" ? parts[1] || "" : "";
    const data = parts.find((part, index) => index > 1 && part.startsWith("data=")) || "";
    const view = /^@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)(,.*)?$/.exec(parts.find((part, index) => index && part.startsWith("@")) || "");
    if (section === "dir" || url.searchParams.has("daddr") || url.searchParams.has("saddr")) return refuse("directions");
    if (section === "d") return refuse("custom_map");
    if (section === "placelists" || (section.startsWith("@") && /!11m\d+!2s/.test(data))) return refuse("saved_list");
    if (section === "contrib" || section === "reviews") return refuse("no_place");
    if (section.startsWith("@") && /,3a,/.test(view?.[3] || "")) return refuse("street_view");

    const clean = raw => text(String(raw || "").replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "").replace(/\s+/g, " ").slice(0, 300));
    const query = clean(url.searchParams.get("q") || url.searchParams.get("query") || url.searchParams.get("destination"));
    const label = clean(section === "place" || section === "search" ? parts[2]?.startsWith("@") ? "" : parts[2] : "") || query;
    // !3d/!4d is the pin. The "@" pair is only the centre of the screen and can be kilometres away.
    const pin = /!8m2!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/.exec(data) || /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/.exec(data);
    const typed = parseCoordinateText(label);
    result.point = (pin && mapsPoint(pin[1], pin[2])) || typed;
    if (label && !typed) {
      Object.assign(result, splitPlaceText(label, !result.point && (section === "place" || url.searchParams.has("ftid"))));
    }
    if (!result.point && !label && view) {
      result.point = mapsPoint(view[1], view[2]);
      result.approximate = Boolean(result.point);
    }
    return result.point || result.name || result.address ? result : refuse("no_place");
  }

  function findScheduleAddress(item, places = []) {
    if (text(item?.address)) return text(item.address);
    const title = label(item?.title);
    if (!title) return "";
    const matches = new Set(places.filter(place =>
      [place?.title,place?.name,place?.lookupName].some(name => label(name) === title))
      .map(place => text(place.address)).filter(Boolean));
    return matches.size === 1 ? [...matches][0] : "";
  }

  function scheduleNavigation(item, tripLocation, places) {
    const title = text(item?.title);
    const address = findScheduleAddress(item, places);
    const location = text(tripLocation);
    const link = parseMapsLink(item?.mapsUrl);
    const point = link.approximate && address ? null : link.point;
    const query = address || [title,location].filter(Boolean).join(" ");
    if (!title && !address && !point) return null;
    if (query && korea.test([address,location].join(" "))) {
      return { provider:"NAVER", url:"https://map.naver.com/p/search/"+encodeURIComponent(query), address };
    }
    const url = new URL("https://www.google.com/maps/dir/");
    url.searchParams.set("api","1");
    url.searchParams.set("destination",point ? point.lat+","+point.lng : query);
    return { provider:"Google", url:url.href, address };
  }

  const packingTemplates = [
    { name: "海島", items: ["泳衣", "防曬乳", "防水袋", "涼鞋", "速乾毛巾"] },
    { name: "滑雪", items: ["雪衣與雪褲", "保暖底層", "雪鏡", "防水手套", "滑雪長襪"] },
    { name: "出差", items: ["筆電與充電器", "簡報轉接頭", "名片", "正式服裝", "會議資料"] }
  ].map(({name, items}) => ({
    name,
    items: items.map(item => ({ name: item, category: name }))
  }));

  function packingTemplateItems(items) {
    return items.flatMap(item => {
      const name = text(item?.name);
      const category = text(item?.category) || "日常雜物 🎒";
      return name ? [{name, category}] : [];
    });
  }

  function appendPackingTemplate(list, items, now = Date.now()) {
    const key = ({name, category}) => JSON.stringify([label(name), label(category)]);
    const existing = new Set(packingTemplateItems(list).map(key));
    const ids = new Set(list.map(item => Number(item.id)));
    let nextId = now - 1;
    const added = [];
    for (const item of packingTemplateItems(items)) {
      const itemKey = key(item);
      if (existing.has(itemKey)) continue;
      while (ids.has(nextId)) nextId--;
      added.push({...item, id: nextId--, checked: false});
      existing.add(itemKey);
    }
    return added;
  }

  return {mapsLinkKind, parseMapsLink, findScheduleAddress, scheduleNavigation, packingTemplates, packingTemplateItems, appendPackingTemplate};
});
