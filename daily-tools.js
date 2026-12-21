(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.VoyageDailyTools = Object.freeze(api);
})(typeof window === "undefined" ? globalThis : window, function () {
  "use strict";

  const text = value => typeof value === "string" ? value.trim() : "";
  const label = value => text(value).normalize("NFKC").toLowerCase().replace(/\s+/g," ");
  const korea = /韓國|韩国|首爾|首尔|釜山|濟州|济州|仁川|大邱|江陵|慶州|庆州|대한민국|한국|서울|부산|제주|인천|대구|경주|\b(?:korea|seoul|busan|jeju|incheon|daegu|gyeongju)\b/i;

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
    const query = address || [title,location].filter(Boolean).join(" ");
    if (!title && !address) return null;
    if (korea.test([address,location].join(" "))) {
      return { provider:"NAVER", url:"https://map.naver.com/p/search/"+encodeURIComponent(query), address };
    }
    const url = new URL("https://www.google.com/maps/dir/");
    url.searchParams.set("api","1");
    url.searchParams.set("destination",query);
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

  return {findScheduleAddress, scheduleNavigation, packingTemplates, packingTemplateItems, appendPackingTemplate};
});
