/**
 * 悠遊小本本 (Voyage Book) - Core Logic & Router
 */

// --- 預設行前清單範本 ---
const DEFAULT_PACKING_TEMPLATE = [
  { id: 1, category: "重要證件 📄", name: "護照正本與簽證（效期大於6個月）", checked: true },
  { id: 2, category: "重要證件 📄", name: "台幣/日幣/外幣現金、雙幣信用卡 💵", checked: true },
  { id: 3, category: "重要證件 📄", name: "機票確認單與飯店住宿憑證 ✈️", checked: false },
  { id: 4, category: "電子配件 🔌", name: "手機充電線、行動電源與轉接頭", checked: false },
  { id: 5, category: "衣物盥洗 👕", name: "換洗衣物、盥洗包與保養防曬乳", checked: false },
  { id: 6, category: "日常藥品 💊", name: "個人常用感冒藥、止痛藥與暈車藥", checked: false },
  { id: 7, category: "生活用品 🎒", name: "隨身折疊雨傘/輕便雨衣 ☔", checked: false }
];

// --- 預設旅程資料 ---
const DEFAULT_TRIPS = [
  {
    id: "demo-alishan",
    title: "阿里山二天一夜大團圓之旅",
    location: "台灣，嘉義",
    date: "2024-10-26",
    dateRange: "10/26 - 10/27",
    duration: 2,
    companion: "小明、小華等 5 人",
    travelers: "5人同行",
    luggage: "無行李重限制",
    rental: "自駕/搭乘林鐵火車",
    continent: "Asia",
    rating: 5,
    image: "assets/kyoto_street.png",
    itinerary: {
      title: "阿里山二天一夜大團圓之旅",
      dates: "10/26 ~ 10/27 (2天1夜)",
      subInfo: "旅伴: 5人同行 | 交通: 自駕 & 阿里山林業鐵路",
      pills: [
        { label: "日出觀光 🌅", type: "sight" },
        { label: "森林火車 🚆", type: "train" },
        { label: "森林散策 🌲", type: "sight" }
      ],
      stats: [
        { label: "住宿飯店", value: "文山賓館" },
        { label: "此行人數", value: "5 人" },
        { label: "出發日期", value: "2024/10/26" }
      ],
      days: [
        {
          dayNum: 1,
          date: "10/26 (六)",
          theme: "漫步草原與茶園 ➔ 部落歌舞 ➔ 入住文山賓館",
          desc: "交通: 自駕開車 | 住宿: 文山賓館五人房",
          items: [
            { id: "s-ali-1", time: "08:00 - 11:30", title: "旺萊山愛情大草原", content: "漫步於綠油油的草原，與各種浪漫裝置藝術合照，體驗阿里山腳下的遼闊。", type: "sight", highlight: false },
            { id: "s-ali-2", time: "11:30 - 13:00", title: "午餐：街角永富苦茶油雞", content: "品嚐阿里山必吃、香氣逼人的經典苦茶油雞，搭配現炒高山高麗菜。", type: "food", highlight: true },
            { id: "s-ali-3", time: "13:30 - 15:30", title: "二延平步道茶園雲海", content: "漫步於茶園步道中，呼吸新鮮空氣，欣賞茶園景緻與遠處翻騰的雲海奇觀。", type: "sight", highlight: false },
            { id: "s-ali-4", time: "16:00 - 17:30", title: "優遊吧斯鄒族文化部落", content: "觀賞鄒族傳統歌舞表演、品嚐阿里山高山茶，感受原住民部落的熱情魅力。", type: "sight", highlight: false },
            { id: "s-ali-5", time: "18:00 - 19:30", title: "晚餐：山賓餐廳石頭火鍋", content: "在微涼的傍晚朝聖山賓餐廳，享用湯頭極鮮的石頭火鍋與平價美味山產。", type: "food", highlight: true },
            { id: "s-ali-6", time: "20:00", title: "入住文山賓館休息", content: "辦理入住五人房，整理行李並提早休息，為明天凌晨的日出小火車養精蓄銳。", type: "hotel", highlight: false }
          ]
        },
        {
          dayNum: 2,
          date: "10/27 (日)",
          theme: "祝山小火車 ➔ 經典小笠原日出 ➔ 姊妹潭散策",
          desc: "交通: 阿里山林鐵小火車 + 徒步步道",
          items: [
            { id: "s-ali-7", time: "04:00 - 05:00", title: "阿里山站搭乘祝山線小火車", content: "前往阿里山車站，搭乘特別版祝山線日出觀光小火車直奔祝山站。", type: "train", highlight: false },
            { id: "s-ali-8", time: "05:30 - 07:00", title: "小笠原山展望台看日出", content: "漫步前往小笠原山觀景台，迎著晨曦欣賞耀眼的金色太陽躍出玉山群峰與壯觀雲海。", type: "sight", highlight: true },
            { id: "s-ali-9", time: "07:30 - 09:00", title: "早餐：茶田35號精緻早餐", content: "在充滿檜木香與藝術感的茶田35號中，享受有機高山茶與手作精緻早餐。", type: "food", highlight: true },
            { id: "s-ali-10", time: "09:30 - 12:00", title: "姊妹潭與森林巨木群步道", content: "散步經過充滿神祕感的姊妹潭，穿梭於參天巨木群林道間，呼吸高濃度芬多精。", type: "sight", highlight: false }
          ]
        }
      ]
    },
    alternativeSpots: {
      sights: [
        { id: "alt-ali-s1", name: "特富野古道", subtype: "古道健行/針葉林", rating: "⭐️ 4.7 (1,200 則評論)", mapsUrl: "https://maps.app.goo.gl/tWp4DkG6wW6f7v8k8", address: "嘉義縣阿里山鄉自忠", hours: "24小時開放", price: "免門票", notes: "舊鐵道木棧道與高聳柳杉林交織，坡度平緩，難度低且極具幽靜感。" },
        { id: "alt-ali-s2", name: "達娜伊谷自然生態公園", subtype: "自然景觀/鄒族文化", rating: "⭐️ 4.4 (3,100 則評論)", mapsUrl: "https://maps.app.goo.gl/t9k4D6J6wW6f7v8z9", address: "嘉義縣阿里山鄉山美村3鄰51號", hours: "08:00 - 17:00", price: "門票 NT$150/人", notes: "欣賞高山鯝魚（苦花魚）生態，可過大吊橋遠眺溪谷，並觀賞部落表演。" }
      ],
      restaurants: [
        { id: "alt-ali-r1", name: "游芭絲鄒宴專門店", subtype: "鄒族原木烤肉", rating: "⭐️ 4.4 (2,600 則評論)", mapsUrl: "https://maps.app.goo.gl/qJp4z6wGkGZskfJ8", address: "嘉義縣阿里山鄉山美村1鄰18號", hours: "11:00 - 15:00, 16:30 - 19:30 (週四公休)", price: "人均 NT$350 - $600", notes: "必吃原木烤肉、烤大香腸與山產品嚐，露天座位能一覽懸崖大崩山絕景。" },
        { id: "alt-ali-r2", name: "Hana部落廚房", subtype: "手工麵包/窯烤披薩", rating: "⭐️ 4.5 (1,800 則評論)", mapsUrl: "https://maps.app.goo.gl/t8k4D6J6wW6f7v8y1", address: "嘉義縣阿里山鄉第二鄰 (來吉部落)", hours: "11:00 - 17:00 (週一二公休)", price: "人均 NT$200 - $400", notes: "由南非姑娘與鄒族勇士開辦的深山廚房，手工窯烤麵包極為搶手，披薩多汁美味。" }
      ]
    },
    packingList: [
      { id: 101, category: "穿搭配件 👕", name: "保暖防風外套 (高山清晨氣溫低)", checked: true },
      { id: 102, category: "穿搭配件 👕", name: "登山鞋/好走的慢跑鞋", checked: true },
      { id: 103, category: "穿搭配件 👕", name: "換洗衣物與睡衣 👕", checked: false },
      { id: 104, category: "盥洗保養 🧴", name: "隱形眼鏡與保養液", checked: false },
      { id: 105, category: "盥洗保養 🧴", name: "防曬乳與個人護膚保養品 🧴", checked: false },
      { id: 106, category: "盥洗保養 🧴", name: "牙刷與牙膏組 (環保旅宿備品)", checked: false },
      { id: 107, category: "電子用品 🔌", name: "行動電源、手機充電線 🔌", checked: true },
      { id: 108, category: "日常藥品 💊", name: "暈車藥 (山路彎曲，出發前必吃)", checked: false },
      { id: 109, category: "日常藥品 💊", name: "個人感冒藥與腸胃藥", checked: false },
      { id: 110, category: "生活雜物 🎒", name: "隨身折疊傘/雨衣", checked: false },
      { id: 111, category: "生活雜物 🎒", name: "保溫瓶 (高山喝熱水方便)", checked: false }
    ],
    todoList: [
      { id: 201, name: "訂購文山賓館五人房", date: "9月完成", checked: true },
      { id: 202, name: "購買祝山線觀光火車票", date: "10/11完成", checked: true },
      { id: 203, name: "確認自駕車子油箱加滿", date: "10/25完成", checked: true },
      { id: 204, name: "查詢二延平步道即時天氣", date: "出發前", checked: false }
    ],
    wishlist: [
      { id: 301, name: "購買阿里山高山茶茶葉伴手禮", price: 1200, checked: false },
      { id: 302, name: "享用奮起湖便當與甜甜圈", price: 180, checked: false },
      { id: 303, name: "買小米麻糬與山葵鹽", price: 300, checked: false }
    ],
    ledger: [
      { id: "exp-ali-1", name: "阿里山國家森林遊樂區全票", day: 2, category: "景點", cost: 200, splitCount: 1, notes: "KLOOK訂票(第二行程必要門票)" },
      { id: "exp-ali-2", name: "火車票：祝山線 (往返票)", day: 2, category: "交通", cost: 150, splitCount: 1, notes: "去程一定要一張，回程體力可以走觀日步道" },
      { id: "exp-ali-3", name: "文山賓館五人房", day: 1, category: "住宿", cost: 5400, splitCount: 5, notes: "文山賓館住宿房費(小明代墊)" },
      { id: "exp-ali-4", name: "街角永富苦茶油雞", day: 1, category: "餐飲", cost: 200, splitCount: 1, notes: "第一天午餐合菜人均" },
      { id: "exp-ali-5", name: "山賓餐廳", day: 1, category: "餐飲", cost: 200, splitCount: 1, notes: "第一天晚餐合菜人均" },
      { id: "exp-ali-6", name: "茶田35號 小笠原二館", day: 2, category: "餐飲", cost: 200, splitCount: 1, notes: "第二天日出精緻早餐" }
    ],
    advances: [
      { id: "adv-ali-1", payer: "小明", date: "9月28日", item: "文山賓館五人房住宿", amount: 5400, splitCount: 5, notes: "文山賓館住宿房費" },
      { id: "adv-ali-2", payer: "小華", date: "10月11日", item: "祝山火車票(5人往返)", amount: 750, splitCount: 5, notes: "代購小火車票" }
    ],
    repayInfo: [
      { id: "rp-ali-1", name: "小明", method: "現金支付", account: "現場清帳付款" },
      { id: "rp-ali-2", name: "小華", method: "Line Pay", account: "範例 Line Pay 帳號" },
      { id: "rp-ali-3", name: "小明", method: "銀行轉帳", account: "範例銀行帳號：0000-000-000000" },
      { id: "rp-ali-4", name: "小華", method: "現場請客", account: "下次再說！我請客！老闆大氣 🤝" }
    ],
    diary: {
      content: "阿里山的大團圓精緻之旅！這兩天我們運氣極佳，不但爬了茶園圍繞的二延平步道，還在優遊吧斯看了精彩歌舞。晚上在山賓餐廳吃溫暖的石頭火鍋，第二天更是一口氣解鎖了金色的小笠原日出與壯觀雲海！茶田35號的有機茶香與巨木林間的芬多精，洗滌了平日的疲憊。大家一起分攤預算，結帳時帳目清晰，是一次完美的團體出遊！",
      rating: 5,
      weather: "晴天",
      companion: "小明、小華、小美共5人",
      image: "assets/kyoto_street.png",
      cost: 6350
    }
  },
  {
    id: "demo-nagoya",
    title: "名古屋・伊勢六天五夜重機美食極致之旅",
    location: "日本，名古屋",
    date: "2026-07-15",
    dateRange: "07/15 - 07/20",
    duration: 6,
    companion: "2位男性 (朋友同行)",
    travelers: "2位男性",
    luggage: "來回各 20KG 托運行李",
    rental: "Rental 819 伊勢店 (CB400 SF)",
    continent: "Asia",
    rating: 5,
    image: "assets/swiss_alps.png",
    itinerary: {
      title: "名古屋・伊勢六天五夜重機美食極致之旅",
      dates: "07/15 ~ 07/20 (6天5夜)",
      subInfo: "旅伴: 2位男性 | 租借: Rental 819 伊勢店",
      days: [
        {
          dayNum: 1,
          date: "07/15 (三)",
          theme: "降落中部機場 ➡️ 鐵道快速前往伊勢 ➡️ 帥氣牽車與神宮參拜",
          desc: "交通: 機場名鐵 + JR快速三重號 ➡️ 重機開騎 | 住宿: 伊勢站前高級溫泉飯店",
          items: [
            { id: "s-nag-1", time: "06:00 - 07:30", title: "降落中部國際機場", content: "辦理入境並提領托運行李。", type: "flight", highlight: false },
            { id: "s-nag-2", time: "07:43 - 09:18", title: "搭名鐵轉快速三重號", content: "從機場搭乘名鐵電車至名古屋站，無縫轉乘快速三重號直達伊勢市站。", type: "train", highlight: false },
            { id: "s-nag-3", time: "10:00 - 10:30", title: "Rental 819 伊勢店辦理牽車", content: "步行至 Rental 819 伊勢店辦理手續，帥氣租借重機 (CB400 Super Four)。", type: "bike", highlight: true },
            { id: "s-nag-4", time: "10:45 - 13:30", title: "伊勢神宮內宮與江戶老街", content: "騎重機前往伊勢神宮，漫步充滿江戶風情的托福橫丁老街。", type: "sight", highlight: false },
            { id: "s-nag-5", time: "12:00", title: "午餐：手打伊勢烏龍麵與赤福冰", content: "享用軟彈的烏龍麵與經典刨冰消暑。", type: "food", highlight: true }
          ]
        },
        {
          dayNum: 2,
          date: "07/16 (四)",
          theme: "馳騁海海相連珍珠路 ➡️ 拜訪海女小屋現烤海鮮 ➡️ 俯瞰英虞灣",
          desc: "交通: 重機山海觀光景觀線 | 住宿: 松阪市區飯店",
          items: [
            { id: "s-nag-6", time: "09:00 - 11:30", title: "挑戰重機天堂『珍珠路』", content: "暢騎珍珠路景觀公路，彎道流暢、山海交錯，至鳥羽展望台喝杯熱咖啡。", type: "bike", highlight: false },
            { id: "s-nag-7", time: "12:00 - 14:00", title: "午餐：海女小屋烤龍蝦大餐", content: "現役海女阿嬤親手炭火現烤爆汁伊勢龍蝦、大扇貝與鮑魚，鮮甜難忘。", type: "food", highlight: true }
          ]
        }
      ]
    },
    alternativeSpots: {
      sights: [
        { id: "alt-nag-s1", name: "志摩西班牙村 (Shima Spain Village)", subtype: "主題樂園/地中海景點", rating: "⭐️ 4.2 (3,500 則評論)", mapsUrl: "https://maps.app.goo.gl/tWp4DkG6wW6f7v8k8", address: "三重縣志摩市", hours: "09:30 - 17:00", price: "門票約 5,400 日圓", notes: "平日人少免排隊的異國地中海城堡，拍照極美，有精采歌舞表演。" },
        { id: "alt-nag-s2", name: "鳥羽水族館 (Toba Aquarium)", subtype: "室內景點/水族館", rating: "⭐️ 4.6 (5,200 則評論)", mapsUrl: "https://maps.app.goo.gl/t9k4D6J6wW6f7v8z9", address: "三重縣鳥羽市3-3-6", hours: "09:00 - 17:00", price: "門票約 2,800 日圓", notes: "全日本飼育物種數量第一，擁有美人魚原型儒艮與超人氣海獺餵食秀。" }
      ],
      restaurants: [
        { id: "alt-nag-r1", name: "和田金 (松阪牛百老名店)", subtype: "高級松阪牛壽喜燒", rating: "⭐️ 4.6 (1,100 則評論)", mapsUrl: "https://maps.app.goo.gl/qJp4z6wGkGZskfJ8", address: "三重縣松阪市中町1878", hours: "11:30 - 20:00", price: "人均 15,000 日圓起", notes: "松阪牛的至高殿堂，由女將桌邊服務，在大鐵鍋上現場以牛油、砂糖醬油烤炙入口即化的松阪牛。" }
      ]
    },
    packingList: [...DEFAULT_PACKING_TEMPLATE],
    todoList: [
      { id: 251, name: "預約 Rental 819 重機並勾選 ETC 租借", date: "出發前兩週", checked: true },
      { id: 252, name: "確認國際駕照及台灣駕照譯本", date: "出發前", checked: true }
    ],
    wishlist: [
      { id: 351, name: "買伊勢茶、赤福麻糬特產", price: 500, checked: false }
    ],
    ledger: [
      { id: "exp-nag-1", name: "伊勢市站前高級溫泉飯店", day: 1, category: "住宿", cost: 6800, splitCount: 2, notes: "伊勢溫泉大床房" },
      { id: "exp-nag-2", name: "Rental 819 重機租借 (CB400)", day: 1, category: "交通", cost: 12000, splitCount: 2, notes: "CB400 Super Four 租車與保險" },
      { id: "exp-nag-3", name: "手羽先與名古屋美食聚餐", day: 1, category: "餐飲", cost: 5000, splitCount: 2, notes: "榮商圈居酒屋美食" }
    ],
    advances: [
      { id: "adv-nag-1", payer: "我", date: "7月15日", item: "溫泉飯店房費", amount: 6800, splitCount: 2, notes: "我先刷卡付費" },
      { id: "adv-nag-2", payer: "朋友", date: "7月15日", item: "重機租借費用", amount: 12000, splitCount: 2, notes: "旅伴付現金" }
    ],
    repayInfo: [
      { id: "rp-nag-1", name: "我", method: "Line Pay", account: "一卡通帳號：987654321" },
      { id: "rp-nag-2", name: "朋友", method: "現金支付", account: "現場日幣結算" }
    ],
    diary: {
      content: "名古屋與伊勢重機狂飆之旅！騎著 CB400 在伊勢灣的海岸線公路奔馳，海風吹拂非常舒適。海女小屋現烤新鮮龍蝦、和田金松阪牛壽喜燒，簡直是美食天花板！",
      rating: 5,
      weather: "晴天",
      companion: "朋友同行 (共 2 人)",
      image: "assets/swiss_alps.png",
      cost: 23800
    }
  }
];

// 分類代表顏色
const CATEGORY_COLORS = {
  "住宿": "#4f46e5", // Indigo
  "交通": "#06b6d4", // Cyan
  "餐飲": "#10b981", // Emerald
  "景點": "#f59e0b", // Amber
  "購物": "#ec4899", // Pink
  "其他": "#6b7280", // Gray
  "雜支": "#8b5cf6"  // Violet
};

// --- 全局狀態 ---
let trips = [];
let quickNotes = [];
let currentCarouselIndex = 0;
let accessibleCloudTripCount = 0;

let activeTripId = null; // 當前進入的 Workspace 旅程 ID
let activeWorkspaceTab = "itinerary"; // 當前 Workspace 子分頁 (itinerary, checklists, budget, diary)
let activeDiaryView = "moments";
let activeItineraryDay = 1; // 當前行程選定天數
let activeAlternativeTab = "sights"; // 備案庫當前子籤 (sights, restaurants)

// --- 初始化應用 ---
let currentPrimaryView = "dashboard";

const MOBILE_BREAKPOINT = 768;
const LAST_MOBILE_TRIP_KEY = "voyage_last_mobile_trip_id";
const SCHEDULE_TIME_STEP_MINUTES = 30;
const ITINERARY_HISTORY_KEY = "voyage_itinerary_history";
const KNOWN_PLACE_LIBRARY_KEY = "voyage_known_places";
const GOOGLE_PLACE_LOOKUP_ENDPOINT = "/api/google-maps-place";
const GOOGLE_PLACE_LOOKUP_TIMEOUT_MS = 8000;

let itineraryHistoryByTrip = {};
let knownPlaces = [];
let googlePlaceLookupCache = new Map();
let scheduleAutofillRequestId = 0;
let alternativeAutofillRequestId = 0;

function isMobileViewport() {
  return window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT}px)`).matches;
}

function cloneSerializable(value) {
  return value == null ? value : JSON.parse(JSON.stringify(value));
}

function persistItineraryHistory() {
  localStorage.setItem(ITINERARY_HISTORY_KEY, JSON.stringify(itineraryHistoryByTrip));
}

function loadItineraryHistory() {
  try {
    itineraryHistoryByTrip = JSON.parse(localStorage.getItem(ITINERARY_HISTORY_KEY) || "{}");
  } catch (error) {
    itineraryHistoryByTrip = {};
  }
}

function normalizeSearchText(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function normalizeMapsUrl(url) {
  const raw = String(url || "").trim();
  if (!raw) return "";

  try {
    const parsed = new URL(raw);
    parsed.hash = "";
    parsed.pathname = parsed.pathname.replace(/\/+$/, "");

    if (/google\./i.test(parsed.hostname) && parsed.pathname.includes("/maps/")) {
      parsed.hostname = "google.com";
    }

    return `${parsed.protocol}//${parsed.hostname.toLowerCase()}${parsed.pathname}${parsed.search}`.toLowerCase();
  } catch (error) {
    return raw.toLowerCase();
  }
}

function loadKnownPlaces() {
  try {
    const parsed = JSON.parse(localStorage.getItem(KNOWN_PLACE_LIBRARY_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

function persistKnownPlaces() {
  localStorage.setItem(KNOWN_PLACE_LIBRARY_KEY, JSON.stringify(knownPlaces));
}

function createKnownPlaceLookupName(place, typeGroup = "") {
  if (typeGroup === "restaurants") {
    return String(place.subtype || place.name || "").trim();
  }
  return String(place.name || place.subtype || "").trim();
}

function normalizePlaceCandidate(place, typeGroup = "") {
  const resolvedTypeGroup = String(place?.typeGroup || typeGroup || "").trim();

  if (resolvedTypeGroup === "restaurants") {
    return {
      ...place,
      typeGroup: resolvedTypeGroup,
      name: String(place?.subtype || place?.name || "").trim(),
      subtype: String(place?.name || "").trim(),
      lookupName: String(place?.lookupName || place?.subtype || place?.name || "").trim()
    };
  }

  return {
    ...place,
    typeGroup: resolvedTypeGroup,
    name: String(place?.name || "").trim(),
    subtype: String(place?.subtype || "").trim(),
    lookupName: String(place?.lookupName || place?.name || place?.subtype || "").trim()
  };
}

function collectKnownPlacePool(typeGroup = null) {
  const remembered = (Array.isArray(knownPlaces) ? knownPlaces : [])
    .map(place => normalizePlaceCandidate(place, place.typeGroup || typeGroup || ""));
  const fromTrips = (Array.isArray(trips) ? trips : []).flatMap(trip => {
    const alt = trip?.alternativeSpots || { sights: [], restaurants: [] };
    if (typeGroup) {
      return (alt[typeGroup] || []).map(item => normalizePlaceCandidate(item, typeGroup));
    }
    return [
      ...(alt.sights || []).map(item => normalizePlaceCandidate(item, "sights")),
      ...(alt.restaurants || []).map(item => normalizePlaceCandidate(item, "restaurants"))
    ];
  });

  const merged = [...remembered, ...fromTrips];
  const deduped = [];
  const seen = new Set();

  merged.forEach(place => {
    const normalizedUrl = normalizeMapsUrl(place.mapsUrl);
    const normalizedLookup = normalizeSearchText(place.lookupName || createKnownPlaceLookupName(place, place.typeGroup || typeGroup || ""));
    const dedupeKey = normalizedUrl || `${place.typeGroup || typeGroup || ""}::${normalizedLookup}`;
    if (!dedupeKey || seen.has(dedupeKey)) return;
    seen.add(dedupeKey);
    deduped.push(place);
  });

  return deduped;
}

function rememberKnownPlace(place, typeGroup = "") {
  const normalizedUrl = normalizeMapsUrl(place.mapsUrl);
  const lookupName = createKnownPlaceLookupName(place, typeGroup);
  const normalizedLookup = normalizeSearchText(lookupName);
  const hasUsefulDetails = [place.address, place.rating, place.hours, place.price, place.notes]
    .some(value => String(value || "").trim());

  if ((!normalizedUrl && !normalizedLookup) || !hasUsefulDetails) return;

  const normalizedName = typeGroup === "restaurants"
    ? String(place.subtype || place.name || "").trim()
    : String(place.name || "").trim();
  const normalizedSubtype = typeGroup === "restaurants"
    ? String(place.name || "").trim()
    : String(place.subtype || "").trim();

  const entry = {
    typeGroup,
    name: normalizedName,
    subtype: normalizedSubtype,
    lookupName,
    mapsUrl: String(place.mapsUrl || "").trim(),
    address: String(place.address || "").trim(),
    rating: String(place.rating || "").trim(),
    hours: String(place.hours || "").trim(),
    price: String(place.price || "").trim(),
    notes: String(place.notes || "").trim(),
    savedAt: Date.now()
  };

  const existingIndex = knownPlaces.findIndex(item => {
    const itemUrl = normalizeMapsUrl(item.mapsUrl);
    const itemLookup = normalizeSearchText(item.lookupName || createKnownPlaceLookupName(item, item.typeGroup || ""));
    return (normalizedUrl && itemUrl === normalizedUrl)
      || (!!normalizedLookup && itemLookup === normalizedLookup && String(item.typeGroup || "") === typeGroup);
  });

  if (existingIndex >= 0) {
    knownPlaces[existingIndex] = { ...knownPlaces[existingIndex], ...entry };
  } else {
    knownPlaces.unshift(entry);
    knownPlaces = knownPlaces.slice(0, 300);
  }

  persistKnownPlaces();
}

function pushItineraryHistorySnapshot(trip, options = {}) {
  if (!trip || !trip.id) return;
  const history = Array.isArray(itineraryHistoryByTrip[trip.id]) ? itineraryHistoryByTrip[trip.id] : [];
  history.push({
    itinerary: cloneSerializable(trip.itinerary || null),
    alternativeSpots: cloneSerializable(trip.alternativeSpots || { sights: [], restaurants: [] }),
    routePlans: cloneSerializable(trip.routePlans || []),
    activeDay: options.activeDay ?? activeItineraryDay,
    savedAt: Date.now()
  });
  itineraryHistoryByTrip[trip.id] = history.slice(-20);
  persistItineraryHistory();
}

function getItineraryHistoryCount(tripId) {
  if (!tripId || !Array.isArray(itineraryHistoryByTrip[tripId])) return 0;
  return itineraryHistoryByTrip[tripId].length;
}

function refreshItineraryUndoButton() {
  const btn = document.getElementById("ws-undo-itinerary-btn");
  if (!btn) return;

  const count = getItineraryHistoryCount(activeTripId);
  btn.disabled = count === 0;
  btn.style.opacity = count === 0 ? "0.45" : "1";
  btn.style.cursor = count === 0 ? "not-allowed" : "pointer";
  btn.title = count === 0 ? "目前沒有可還原的上一步" : `可還原最近 ${count} 次行程操作`;
}

function setActiveNav(viewName) {
  document.querySelectorAll("nav .nav-link").forEach(link => {
    if (link.getAttribute("data-view") === viewName) {
      link.classList.add("active");
    } else {
      link.classList.remove("active");
    }
  });
}

function syncAppShellState(viewName) {
  document.body.dataset.currentView = viewName;
  document.body.classList.toggle("mobile-workspace-mode", viewName === "workspace" && isMobileViewport());
  document.querySelectorAll('.mobile-dock-btn:not([data-target="rate"])').forEach(button => {
    button.setAttribute("aria-disabled", String(!activeTripId));
  });
  syncMobileDockSelection();
}

function syncMobileDockSelection(itineraryTarget = "timeline") {
  const target = activeTripId ? {
    itinerary: itineraryTarget, budget: "expenses", vouchers: "vouchers", checklists: "settings"
  }[activeWorkspaceTab] : null;
  for (const button of document.querySelectorAll(".mobile-dock-btn")) {
    const current = button.dataset.target === target;
    button.classList.toggle("active", current);
    if (current) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  }
}

function rememberLastMobileTrip(tripId) {
  if (!tripId) return;
  localStorage.setItem(LAST_MOBILE_TRIP_KEY, tripId);
}

function getLastMobileTrip() {
  return localStorage.getItem(LAST_MOBILE_TRIP_KEY);
}

// Remember the open trip, tab and DAY on this device (workspace-memory.js).
let workspaceOwner;
let workspaceAccess;
let pendingWorkspaceRestore = false;
// Keep unsent inputs in this tab only. Never serialize draft content into navigation memory.
const pendingWorkspaceInputs = new Map();

function exchangeWorkspaceInputs(owner, tripId, save) {
  const key = JSON.stringify([owner, tripId]);
  const values = {};
  const previous = pendingWorkspaceInputs.get(key);
  const importer = document.getElementById("itinerary-importer-modal");
  const json = document.getElementById("importer-json-textarea");
  if (save && importer.classList.contains("active")) values.importDraft = json.value;
  importer.classList.toggle("active", !save && Boolean(previous?.importDraft));
  json.value = save ? "" : previous?.importDraft || "";
  for (const input of document.querySelectorAll("#ws-panel-checklists input[id]:not([type=checkbox])")) {
    if (save && input.value) values[input.id] = input.value;
    input.value = save ? "" : previous?.[input.id] || "";
  }
  if (save && owner && tripId && Object.keys(values).length) pendingWorkspaceInputs.set(key, values);
  else pendingWorkspaceInputs.delete(key);
}

function rememberWorkspaceState() {
  if (!activeTripId || workspaceOwner !== window.VoyageWorkspaceMemory?.scope(localStorage)) return;
  window.VoyageWorkspaceMemory?.save(localStorage, {
    tripId: activeTripId,
    tab: activeWorkspaceTab,
    day: activeItineraryDay
  });
}

// Reopen the remembered trip at its tab and DAY. Returns false (caller shows the list)
// when nothing is remembered or the trip is no longer in this account's list.
function restoreWorkspaceState() {
  pendingWorkspaceRestore = false;
  if (workspaceOwner !== window.VoyageWorkspaceMemory?.scope(localStorage)) return false;
  const saved = window.VoyageWorkspaceMemory?.load(localStorage, trips);
  if (!saved) return false;
  const cloudId = trips.find(trip => trip.id === saved.tripId)?._cloud?.tripId;
  if (cloudId && !workspaceAccess?.has(cloudId)) {
    pendingWorkspaceRestore = !workspaceAccess;
    if (workspaceAccess) window.VoyageWorkspaceMemory.clear(localStorage);
    return false;
  }
  enterWorkspace(saved.tripId);
  if (activeTripId !== saved.tripId) return false;
  activeItineraryDay = saved.day;
  switchWorkspaceTab(saved.tab);
  if (pendingWorkspaceInputs.has(JSON.stringify([workspaceOwner, saved.tripId]))) {
    exchangeWorkspaceInputs(workspaceOwner, saved.tripId, false);
  }
  return true;
}

function applyInitialView() {
  if (restoreWorkspaceState()) {
    window.scrollTo(0, 0);
    return;
  }
  if (isMobileViewport()) {
    const rememberedTripId = getLastMobileTrip();
    if (rememberedTripId && trips.some(trip => trip.id === rememberedTripId && !trip._cloud?.tripId)) {
      enterWorkspace(rememberedTripId);
      window.scrollTo(0, 0);
      return;
    }

    switchView("trips");
    window.scrollTo(0, 0);
    return;
  }

  switchView("dashboard");
  window.scrollTo(0, 0);
}

function refreshResponsiveShell() {
  const activeView = activeTripId ? "workspace" : currentPrimaryView;
  syncAppShellState(activeView);
  updateMobileBackToTopVisibility();
}

function updateMobileBackToTopVisibility() {
  const button = document.getElementById("mobile-back-to-top");
  if (!button) return;

  const shouldShow = isMobileViewport() && Boolean(activeTripId) && window.scrollY > 480;
  button.classList.toggle("is-visible", shouldShow);
}

window.scrollMobileWorkspaceToTop = function() {
  window.scrollTo({ top: 0, behavior: "smooth" });
  document.getElementById("mobile-back-to-top")?.blur();
};

function buildScheduleTimeOptions() {
  const options = [];
  for (let minutes = 0; minutes < 24 * 60; minutes += SCHEDULE_TIME_STEP_MINUTES) {
    const hour = String(Math.floor(minutes / 60)).padStart(2, "0");
    const minute = String(minutes % 60).padStart(2, "0");
    options.push(`${hour}:${minute}`);
  }
  return options;
}

const BUSINESS_HOUR_DAY_OPTIONS = ["每日", "週一", "週二", "週三", "週四", "週五", "週六", "週日"];

function fillSelectOptions(select, values) {
  if (!select) return;
  select.innerHTML = values
    .map(value => `<option value="${value}">${value}</option>`)
    .join("");
}

function syncAlternativeHoursBuilderMode() {
  const modeSelect = document.getElementById("a-hours-mode");
  const rangeRow = document.getElementById("a-hours-range-row");
  const openSelect = document.getElementById("a-hours-open");
  const closeSelect = document.getElementById("a-hours-close");
  if (!modeSelect || !rangeRow || !openSelect || !closeSelect) return;

  const is24Hours = modeSelect.value === "24h";
  rangeRow.style.display = is24Hours ? "none" : "grid";
  rangeRow.classList.toggle("range-row", !is24Hours);
  openSelect.disabled = is24Hours;
  closeSelect.disabled = is24Hours;
}

function appendAlternativeHoursEntry() {
  const hoursInput = document.getElementById("a-hours");
  const daySelect = document.getElementById("a-hours-day");
  const modeSelect = document.getElementById("a-hours-mode");
  const openSelect = document.getElementById("a-hours-open");
  const closeSelect = document.getElementById("a-hours-close");
  if (!hoursInput || !daySelect || !modeSelect || !openSelect || !closeSelect) return;

  const dayLabel = daySelect.value || "每日";
  const entry = modeSelect.value === "24h"
    ? `${dayLabel} 24小時`
    : `${dayLabel} ${openSelect.value}-${closeSelect.value}`;

  const currentEntries = hoursInput.value
    .split(" / ")
    .map(item => item.trim())
    .filter(Boolean)
    .filter(item => item !== entry);

  currentEntries.push(entry);
  hoursInput.value = currentEntries.join(" / ");
}

function matchRatingSelectValue(rawValue) {
  if (!rawValue) return "";
  const str = String(rawValue).trim();
  const numMatch = str.match(/3.[0-9]|4.[0-9]|5.0/);
  if (numMatch) {
    return `⭐️ ${numMatch[0]}`;
  }
  if (str.includes("3") || str.includes("4") || str.includes("5")) {
    const val = parseFloat(str.replace(/[^0-9.]/g, ""));
    if (!isNaN(val) && val >= 3.0 && val <= 5.0) {
      return `⭐️ ${val.toFixed(1)}`;
    }
  }
  return str;
}

function syncScheduleHoursBuilderMode() {
  const modeSelect = document.getElementById("s-hours-mode");
  const rangeRow = document.getElementById("s-hours-range-row");
  if (!modeSelect || !rangeRow) return;
  rangeRow.style.display = (modeSelect.value === "24h") ? "none" : "flex";
}

function appendScheduleHoursEntry() {
  const daySelect = document.getElementById("s-hours-day");
  const modeSelect = document.getElementById("s-hours-mode");
  const openSelect = document.getElementById("s-hours-open");
  const closeSelect = document.getElementById("s-hours-close");
  const hoursInput = document.getElementById("s-hours");
  if (!daySelect || !modeSelect || !openSelect || !closeSelect || !hoursInput) return;

  const dayLabel = daySelect.value || "每日";
  let entry = "";
  if (modeSelect.value === "24h") {
    entry = `${dayLabel} 24小時`;
  } else {
    const openTime = openSelect.value || "09:00";
    const closeTime = closeSelect.value || "18:00";
    entry = `${dayLabel} ${openTime}-${closeTime}`;
  }

  // 取得勾選的公休日
  const offdaysChecked = Array.from(document.querySelectorAll('input[name="s-offdays"]:checked')).map(c => c.value);
  let offdayText = "";
  if (offdaysChecked.length > 0) {
    offdayText = ` (公休:${offdaysChecked.join("、")})`;
  }

  const fullEntry = entry + offdayText;

  const currentEntries = hoursInput.value
    .split("/")
    .map(item => item.trim())
    .filter(Boolean)
    .filter(item => item !== fullEntry);

  currentEntries.push(fullEntry);
  hoursInput.value = currentEntries.join(" / ");
}

function ensureScheduleHoursControls() {
  const daySelect = document.getElementById("s-hours-day");
  const modeSelect = document.getElementById("s-hours-mode");
  const openSelect = document.getElementById("s-hours-open");
  const closeSelect = document.getElementById("s-hours-close");
  const addButton = document.getElementById("s-hours-add-btn");
  const clearButton = document.getElementById("s-hours-clear-btn");
  const hoursInput = document.getElementById("s-hours");
  if (!daySelect || !modeSelect || !openSelect || !closeSelect || !addButton || !clearButton || !hoursInput) return;
  if (daySelect.dataset.ready === "true") {
    syncScheduleHoursBuilderMode();
    return;
  }

  fillSelectOptions(daySelect, BUSINESS_HOUR_DAY_OPTIONS);
  fillSelectOptions(openSelect, buildScheduleTimeOptions());
  fillSelectOptions(closeSelect, buildScheduleTimeOptions());
  openSelect.value = "09:00";
  closeSelect.value = "18:00";

  modeSelect.addEventListener("change", syncScheduleHoursBuilderMode);
  addButton.addEventListener("click", appendScheduleHoursEntry);
  clearButton.addEventListener("click", () => {
    hoursInput.value = "";
    document.querySelectorAll('input[name="s-offdays"]').forEach(c => c.checked = false);
  });

  document.querySelectorAll('input[name="s-offdays"]').forEach(chk => {
    chk.addEventListener("change", () => {
      // 勾選變動時若清空了可選擇重新點擊加入
    });
  });

  daySelect.dataset.ready = "true";
  syncScheduleHoursBuilderMode();
}

function ensureAlternativeHoursControls() {
  const daySelect = document.getElementById("a-hours-day");
  const modeSelect = document.getElementById("a-hours-mode");
  const openSelect = document.getElementById("a-hours-open");
  const closeSelect = document.getElementById("a-hours-close");
  const addButton = document.getElementById("a-hours-add-btn");
  const clearButton = document.getElementById("a-hours-clear-btn");
  const hoursInput = document.getElementById("a-hours");
  if (!daySelect || !modeSelect || !openSelect || !closeSelect || !addButton || !clearButton || !hoursInput) return;
  if (daySelect.dataset.ready === "true") {
    syncAlternativeHoursBuilderMode();
    return;
  }

  fillSelectOptions(daySelect, BUSINESS_HOUR_DAY_OPTIONS);
  fillSelectOptions(openSelect, buildScheduleTimeOptions());
  fillSelectOptions(closeSelect, buildScheduleTimeOptions());
  openSelect.value = "09:00";
  closeSelect.value = "18:00";

  modeSelect.addEventListener("change", syncAlternativeHoursBuilderMode);
  addButton.addEventListener("click", appendAlternativeHoursEntry);
  clearButton.addEventListener("click", () => {
    hoursInput.value = "";
  });

  daySelect.dataset.ready = "true";
  syncAlternativeHoursBuilderMode();
}
function ensureScheduleTimeControls() {
  const originalInput = document.getElementById("s-time");
  if (!originalInput) return;

  const existing = document.getElementById("s-time-range-controls");
  if (existing) return;

  const timeLabel = document.querySelector('label[for="s-time"]');
  if (timeLabel) {
    timeLabel.setAttribute("for", "s-time-start");
  }

  originalInput.type = "hidden";

  const wrapper = document.createElement("div");
  wrapper.id = "s-time-range-controls";
  wrapper.innerHTML = `
    <div class="schedule-time-kind">
      <label for="s-time-type">時間性質</label>
      <select class="form-select" id="s-time-type">
        <option value="estimated">預估時間（可彈性調整）</option>
        <option value="fixed">固定時間（預約／班次）</option>
        <option value="unset">未設定時間</option>
      </select>
    </div>
    <div class="time-range-grid">
      <select class="form-select" id="s-time-start" required>
        <option value="">開始時間</option>
      </select>
      <span class="time-range-separator">-</span>
      <select class="form-select" id="s-time-end">
        <option value="">結束時間</option>
      </select>
    </div>
    <div class="time-range-help">24 小時制，每 30 分鐘一格。若是單一時間點，可只選開始時間。</div>
  `;

  originalInput.insertAdjacentElement("afterend", wrapper);

  const startSelect = document.getElementById("s-time-start");
  const endSelect = document.getElementById("s-time-end");
  const typeSelect = document.getElementById("s-time-type");
  const timeOptions = buildScheduleTimeOptions();
  timeOptions.forEach(timeValue => {
    startSelect.appendChild(new Option(timeValue, timeValue));
    endSelect.appendChild(new Option(timeValue, timeValue));
  });
  typeSelect.addEventListener("change", syncScheduleTimeTypeControls);
}

function syncScheduleTimeTypeControls() {
  const typeSelect = document.getElementById("s-time-type");
  const startSelect = document.getElementById("s-time-start");
  const endSelect = document.getElementById("s-time-end");
  if (!typeSelect || !startSelect || !endSelect) return;
  const isUnset = typeSelect.value === "unset";
  startSelect.disabled = isUnset;
  endSelect.disabled = isUnset;
  startSelect.required = !isUnset;
}

function parseScheduleTimeValue(timeText) {
  const matches = (timeText || "").match(/\b(?:[01]\d|2[0-3]):[0-5]\d\b/g) || [];
  return {
    start: matches[0] || "",
    end: matches[1] || ""
  };
}

function setScheduleTimeControls(timeText = "", timeType = "") {
  ensureScheduleTimeControls();
  const startSelect = document.getElementById("s-time-start");
  const endSelect = document.getElementById("s-time-end");
  const timeInput = document.getElementById("s-time");
  const typeSelect = document.getElementById("s-time-type");
  if (!startSelect || !endSelect || !timeInput || !typeSelect) return;

  const { start, end } = parseScheduleTimeValue(timeText);
  startSelect.value = start;
  endSelect.value = end;
  timeInput.value = timeText || "";
  typeSelect.value = window.VoyageItineraryTime?.normalizeTimeType(timeType, timeText)
    || (start ? "estimated" : "unset");
  syncScheduleTimeTypeControls();
}

function buildScheduleTimeValue() {
  ensureScheduleTimeControls();
  const startSelect = document.getElementById("s-time-start");
  const endSelect = document.getElementById("s-time-end");
  const timeInput = document.getElementById("s-time");
  const typeSelect = document.getElementById("s-time-type");
  if (!startSelect || !endSelect || !timeInput || !typeSelect) return "";

  if (typeSelect.value === "unset") {
    timeInput.value = "";
    return "";
  }

  const start = startSelect.value.trim();
  const end = endSelect.value.trim();
  if (!start) return "";
  if (end && end <= start) return "__invalid_range__";

  const timeValue = end ? `${start} - ${end}` : start;
  timeInput.value = timeValue;
  return timeValue;
}

function extractPackingCategoriesFromList(packingList = []) {
  const categories = [];
  packingList.forEach(item => {
    const category = (item?.category || "日常雜物 🎒").trim();
    if (category && !categories.includes(category)) {
      categories.push(category);
    }
  });
  return categories;
}

function ensurePackingCategoryState(trip) {
  if (!trip) return [];
  if (!Array.isArray(trip.packingList)) {
    trip.packingList = [...DEFAULT_PACKING_TEMPLATE];
  }

  const savedCategories = Array.isArray(trip.packingCategories)
    ? trip.packingCategories
      .map(category => (typeof category === "string" ? category.trim() : ""))
      .filter(Boolean)
    : [];
  const derivedCategories = extractPackingCategoriesFromList(trip.packingList);

  trip.packingCategories = [...new Set([...savedCategories, ...derivedCategories])];
  return trip.packingCategories;
}

function ensureDiaryState(trip) {
  if (!trip) {
    return {
      content: "",
      rating: 5,
      weather: "晴天",
      companion: "",
      image: "",
      cost: 0,
      mode: "post",
      storyTitle: "",
      hashtags: [],
      locationTag: "",
      status: "draft",
      publishedAt: null,
      updatedAt: null,
      memories: []
    };
  }

  const diary = trip.diary || {};
  const normalizedHashtags = Array.isArray(diary.hashtags)
    ? diary.hashtags
      .map(tag => normalizeDiaryHashtag(tag))
      .filter(Boolean)
    : [];
  const normalizedMemories = Array.isArray(diary.memories)
    ? diary.memories.map(normalizeMemoryMoment).filter(Boolean)
    : [];

  trip.diary = {
    content: diary.content || "",
    rating: parseInt(diary.rating) || 5,
    weather: diary.weather || "晴天",
    companion: diary.companion || trip.companion || "",
    image: diary.image || "",
    cost: parseInt(diary.cost) || 0,
    mode: diary.mode === "story" ? "story" : "post",
    storyTitle: diary.storyTitle || trip.title || "旅途片刻",
    hashtags: [...new Set(normalizedHashtags)],
    locationTag: diary.locationTag || trip.location || "",
    status: ["draft", "private", "published"].includes(diary.status) ? diary.status : "draft",
    publishedAt: diary.status === "published" ? diary.publishedAt || diary.updatedAt || null : null,
    updatedAt: diary.updatedAt || null,
    memories: normalizedMemories
  };

  return trip.diary;
}

function ensureRoutePlansState(trip) {
  if (!trip) return [];
  if (!Array.isArray(trip.routePlans)) {
    trip.routePlans = [];
  }
  return trip.routePlans;
}

function normalizeDiaryHashtag(tag) {
  return String(tag || "")
    .replace(/#/g, "")
    .replace(/[^\u4e00-\u9fa5A-Za-z0-9_]/g, "")
    .trim();
}

function buildDiarySuggestedHashtags(trip, diary) {
  const suggestions = [];
  const addTag = (value) => {
    const normalized = normalizeDiaryHashtag(value);
    if (!normalized || suggestions.includes(normalized)) return;
    suggestions.push(normalized);
  };

  const titleTokens = String(trip.title || "")
    .split(/[・,，\s/]+/)
    .map(token => token.trim())
    .filter(token => token.length >= 2 && token.length <= 12);
  titleTokens.slice(0, 3).forEach(addTag);

  const locationTokens = String((diary?.locationTag || trip.location || ""))
    .split(/[・,，\s/]+/)
    .map(token => token.trim())
    .filter(token => token.length >= 2 && token.length <= 10);
  locationTokens.slice(0, 3).forEach(token => addTag(`${token}旅行`));

  addTag("旅行日記");
  addTag("旅遊回憶");

  const summaryText = `${trip.title || ""} ${diary?.content || ""} ${trip.rental || ""}`;
  if (summaryText.includes("重機")) addTag("重機旅行");
  if (summaryText.includes("美食") || summaryText.includes("餐") || summaryText.includes("壽喜燒") || summaryText.includes("龍蝦")) addTag("旅行美食");
  if (summaryText.includes("海") || summaryText.includes("灣")) addTag("海景旅行");
  if (summaryText.includes("山") || summaryText.includes("阿里山")) addTag("山景旅行");
  if (String(trip.location || "").includes("日本")) addTag("日本自由行");
  if (String(trip.location || "").includes("台灣")) addTag("台灣旅行");
  if ((diary?.weather || "").includes("晴")) addTag("晴天旅行");

  return suggestions.slice(0, 10);
}

async function bootApp() {
  if (window.voyageCloud?.hydrateBeforeAppStart) {
    await window.voyageCloud.hydrateBeforeAppStart();
  }
  initData();
  setupEventListeners();
  window.VoyageMedia?.configure?.({
    clientProvider: () => window.voyageAccountCloud?.getClient?.() || null
  });
  window.VoyageMedia?.installReferenceObserver?.();
  setupTheme();
  renderAll();
  refreshResponsiveShell();
  applyInitialView();
  document.dispatchEvent(new CustomEvent("voyage:app-ready"));
}

document.addEventListener("DOMContentLoaded", () => {
  bootApp();
});

// --- 資料初始化 ---
function normalizeLocalTrip(trip) {
  window.VoyageTripIdentity?.ensureClientTripUuid?.(trip);
  if (!trip.itinerary) trip.itinerary = null;
  if (!trip.alternativeSpots) trip.alternativeSpots = { sights: [], restaurants: [] };
  if (!trip.packingList) trip.packingList = [...DEFAULT_PACKING_TEMPLATE];
  if (!trip.todoList) trip.todoList = [];
  if (!trip.wishlist) trip.wishlist = [];
  if (!trip.ledger) trip.ledger = [];
  if (!trip.advances) trip.advances = [];
  if (!trip.repayInfo) trip.repayInfo = [];
  ensureGuideState(trip);
  ensureRoutePlansState(trip);
  ensureDiaryState(trip);
  ensurePackingCategoryState(trip);
}

function initData() {
  workspaceOwner = window.VoyageWorkspaceMemory?.scope(localStorage);
  loadItineraryHistory();
  knownPlaces = loadKnownPlaces();

  // 載入客製化標題 Logo 名稱
  const savedLogoText = localStorage.getItem("voyage_logo_text");
  if (savedLogoText) {
    const logoEl = document.getElementById("logo-text");
    if (logoEl) logoEl.innerText = savedLogoText;
  }

  // 初始化使用者名稱
  if (!localStorage.getItem("voyage_user_name")) {
    localStorage.setItem("voyage_user_name", "旅人");
  }

  const localTrips = localStorage.getItem("voyage_trips");
  if (localTrips) {
    trips = JSON.parse(localTrips);
    // 防呆：確保所有屬性都存在
    trips.forEach(normalizeLocalTrip);
    persistTrips({ scheduleCloudSave: false });
  } else {
    trips = [];
    persistTrips({ scheduleCloudSave: false });
  }

  const localNotes = localStorage.getItem("voyage_quick_notes");
  if (localNotes) {
    quickNotes = JSON.parse(localNotes);
  } else {
    quickNotes = [];
    localStorage.setItem("voyage_quick_notes", JSON.stringify(quickNotes));
  }
}

// --- 事件監聽與綁定 ---
function setupEventListeners() {
  ensureScheduleTimeControls();
  // 導覽列切換
  document.querySelectorAll("nav .nav-link, #logo-btn").forEach(elem => {
    elem.addEventListener("click", () => {
      pendingWorkspaceRestore = false;
      let targetView = "";
      if (elem.id === "logo-btn") {
        targetView = "dashboard";
      } else {
        targetView = elem.getAttribute("data-view");
      }
      // 從其他頁回「我的旅程」：回到上次的旅程、分頁與 DAY（已在列表時維持列表）。
      if (targetView === "trips" && !activeTripId && currentPrimaryView !== "trips" && restoreWorkspaceState()) return;
      switchView(targetView);
    });
  });

  // 主題切換
  document.getElementById("theme-toggle-btn").addEventListener("click", toggleTheme);
  const appearance = document.getElementById("appearance-settings");
  document.addEventListener("click", event => {
    if (event.target.closest("[data-open-appearance]") && !appearance.open) {
      appearance.showModal();
    }
  });
  appearance.addEventListener("change", event => {
    if (event.target.name === "voyage-palette" && VoyagePalette.preview(event.target.value)) {
      try { localStorage.setItem("voyage_palette_v1", event.target.value); } catch {}
      window.voyageAppearanceSync?.localChanged();
    }
    if (event.target.name === "voyage-style" && applyTravelStyle(event.target.value)) {
      try { localStorage.setItem("voyage_style_v1", event.target.value); } catch {}
      window.voyageAppearanceSync?.localChanged();
    }
    if (event.target.id === "appearance-dark") toggleTheme();
  });
  window.addEventListener("resize", refreshResponsiveShell);
  const mobileDock = document.querySelector(".mobile-floating-dock");
  if (mobileDock && typeof ResizeObserver === "function") {
    new ResizeObserver(() => {
      const height = mobileDock.getBoundingClientRect().height;
      if (height > 0) document.body.style.setProperty("--voyage-dock-height", `${Math.ceil(height)}px`);
    }).observe(mobileDock);
  }
  window.addEventListener("scroll", updateMobileBackToTopVisibility, { passive: true });

  // 客製化標題 Logo 與招呼語編輯
  document.getElementById("edit-logo-btn").addEventListener("click", (e) => {
    e.stopPropagation(); // 阻止氣泡傳播，避免點擊觸發導覽切換
    startLogoEdit();
  });
  document.getElementById("edit-greeting-btn").addEventListener("click", () => {
    startGreetingEdit();
  });

  // 新增旅程按鈕
  document.getElementById("global-add-trip-btn").addEventListener("click", () => openTripEditorModal());
  document.getElementById("dashboard-favorites-open")?.addEventListener("click", () => switchView("favorites"));
  document.getElementById("dashboard-empty-add-trip").addEventListener("click", () =>
    openTripEditorModal(null, {quick: !trips.length && Boolean(window.voyageAccountCloud?.getSession?.())}));
  document.getElementById("trip-quick-more").addEventListener("click", event => {
    const expanded = event.currentTarget.getAttribute("aria-expanded") !== "true";
    event.currentTarget.setAttribute("aria-expanded", String(expanded));
    document.getElementById("trip-form").classList.toggle("show-trip-extras", expanded);
  });
  const startTripImport = () => {
    openTripEditorModal();
    document.getElementById("trip-editor-modal").dataset.openImporter = "true";
    document.getElementById("trip-modal-title").textContent = "先建立旅程，再匯入行程 JSON";
  };
  document.getElementById("dashboard-empty-import-trip").addEventListener("click", startTripImport);
  document.getElementById("trips-import-btn").addEventListener("click", startTripImport);
  document.getElementById("trips-add-btn").addEventListener("click", () => openTripEditorModal());
  document.getElementById("trip-modal-close").addEventListener("click", closeTripEditorModal);
  document.getElementById("trip-modal-cancel").addEventListener("click", closeTripEditorModal);
  
  // 隨行人數變更連動輸入框
  const travelersCountSelect = document.getElementById("t-travelers-count");
  if (travelersCountSelect) {
    travelersCountSelect.addEventListener("change", (e) => {
      const count = parseInt(e.target.value) || 1;
      renderTripMemberInputs(count);
    });
  }

  // 旅程封面照片上傳
  const tUploadZone = document.getElementById("t-upload-zone");
  const tFileInput = document.getElementById("t-image-file");
  tUploadZone.addEventListener("click", () => tFileInput.click());
  tFileInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) updateTripCover(file, "file");
    e.target.value = "";
  });

  // 旅程 Form 提交
  document.getElementById("trip-form").addEventListener("submit", handleTripSubmit);

  // 我的旅程搜尋
  document.getElementById("search-trips-bar").addEventListener("input", renderTripsList);

  // 靈感速記
  document.getElementById("quick-note-save-btn").addEventListener("click", saveQuickNote);
  document.getElementById("quick-note-text").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      saveQuickNote();
    }
  });

  // 輪播控制
  document.getElementById("carousel-prev").addEventListener("click", () => slideCarousel(-1));
  document.getElementById("carousel-next").addEventListener("click", () => slideCarousel(1));

  // Workspace 返回按鈕
  document.getElementById("workspace-back-btn").addEventListener("click", () => {
    window.VoyageWorkspaceMemory?.clear(localStorage);
    localStorage.removeItem(LAST_MOBILE_TRIP_KEY);
    switchView("trips");
  });

  // Workspace 子分頁切換
  document.querySelectorAll("[data-ws-tab]").forEach(btn => {
    btn.addEventListener("click", () => {
      const tabId = btn.getAttribute("data-ws-tab");
      switchWorkspaceTab(tabId);
      btn.closest("#mobile-workspace-more")?.removeAttribute("open");
    });
  });

  const mobileWorkspaceMore = document.getElementById("mobile-workspace-more");
  mobileWorkspaceMore?.addEventListener("click", event => {
    const actionButton = event.target.closest("[data-mobile-workspace-action]");
    if (!actionButton) return;

    mobileWorkspaceMore.removeAttribute("open");
    const action = actionButton.getAttribute("data-mobile-workspace-action");
    if (action === "edit") {
      document.getElementById("ws-edit-trip-btn")?.click();
    } else if (action === "share") {
      document.getElementById("ws-share-trip-btn")?.click();
    } else if (action === "print") {
      printActiveItinerary();
    } else if (action === "backup") {
      exportActiveTripBackup();
    } else if (action === "delete") {
      document.getElementById("ws-delete-current-trip-btn")?.click();
    }
  });

  document.addEventListener("click", event => {
    if (mobileWorkspaceMore?.open && !mobileWorkspaceMore.contains(event.target)) {
      mobileWorkspaceMore.removeAttribute("open");
    }
  });
  window.VoyageMedia?.bindMediaInput?.({
    zone: tUploadZone,
    fileInput: tFileInput,
    onFile: updateTripCover,
    onUrl: url => updateTripCover(url, "url")
  });

  document.getElementById("guides-add-btn").addEventListener("click", () => openGuideModal());
  document.getElementById("guide-modal-close").addEventListener("click", closeGuideModal);
  document.getElementById("guide-modal-cancel").addEventListener("click", closeGuideModal);
  document.getElementById("guide-form").addEventListener("submit", handleGuideSubmit);
  setupGuideCoverMediaInput();

  // Workspace 行程與備案相關事件
  document.getElementById("ws-edit-trip-btn").addEventListener("click", () => openTripEditorModal(activeTripId));
  document.getElementById("ws-add-schedule-btn").addEventListener("click", () => openScheduleModal());
  document.getElementById("ws-undo-itinerary-btn").addEventListener("click", handleUndoItineraryStep);
  document.getElementById("sche-modal-close").addEventListener("click", closeScheduleModal);
  document.getElementById("sche-modal-cancel").addEventListener("click", closeScheduleModal);
  document.getElementById("sche-form").addEventListener("submit", handleScheduleSubmit);
  document.getElementById("s-maps-url").addEventListener("blur", setupScheduleAutofill);
  document.getElementById("s-maps-url").addEventListener("input", () => {
    const url = document.getElementById("s-maps-url").value.trim();
    if (url.startsWith("http") && (url.includes("maps") || url.includes("goo.gl"))) {
      setupScheduleAutofill();
    }
  });
  document.getElementById("ws-clear-itinerary-btn").addEventListener("click", handleClearItinerary);
  document.getElementById("ws-edit-day-summary-btn").addEventListener("click", openDaySummaryModal);
  document.getElementById("day-summary-modal-close").addEventListener("click", closeDaySummaryModal);
  document.getElementById("ds-modal-cancel").addEventListener("click", closeDaySummaryModal);
  document.getElementById("day-summary-form").addEventListener("submit", handleDaySummarySubmit);

  // 備案子分頁切換 (景點 vs 餐廳)
  document.querySelectorAll("[data-alt-tab]").forEach(tabBtn => {
    tabBtn.addEventListener("click", () => {
      const targetAltTab = tabBtn.getAttribute("data-alt-tab");
      switchAltTab(targetAltTab);
    });
  });

  // 新增備案按鈕
  document.getElementById("ws-add-alt-sight-btn").addEventListener("click", () => openAlternativeModal("sights"));
  document.getElementById("ws-add-alt-restaurant-btn").addEventListener("click", () => openAlternativeModal("restaurants"));
  document.getElementById("alt-modal-close").addEventListener("click", closeAlternativeModal);
  document.getElementById("alt-modal-cancel").addEventListener("click", closeAlternativeModal);
  document.getElementById("alt-form").addEventListener("submit", handleAlternativeSubmit);
  document.getElementById("a-mapsurl").addEventListener("blur", setupAlternativeAutofill);
  document.getElementById("a-mapsurl").addEventListener("input", () => {
    const url = document.getElementById("a-mapsurl").value.trim();
    if (url.startsWith("http") && (url.includes("maps") || url.includes("goo.gl"))) {
      setupAlternativeAutofill();
    }
  });

  // 備案「加入日程」表單提交
  document.getElementById("add-to-sche-close").addEventListener("click", () => document.getElementById("add-to-schedule-modal").classList.remove("active"));
  document.getElementById("ats-modal-cancel").addEventListener("click", () => document.getElementById("add-to-schedule-modal").classList.remove("active"));
  document.getElementById("add-to-sche-form").addEventListener("submit", handleAddToScheduleSubmit);

  // 智慧行程匯入 (importer)
  document.getElementById("iti-import-btn").addEventListener("click", () => {
    if (!canEditActiveTrip()) {
      showToast("這趟旅程是唯讀，無法匯入行程。", "info");
      return;
    }
    document.getElementById("importer-json-textarea").value = "";
    document.getElementById("itinerary-importer-modal").classList.add("active");
  });
  document.getElementById("importer-modal-close").addEventListener("click", () => document.getElementById("itinerary-importer-modal").classList.remove("active"));
  document.getElementById("importer-modal-cancel").addEventListener("click", () => document.getElementById("itinerary-importer-modal").classList.remove("active"));
  document.getElementById("importer-modal-submit").addEventListener("click", handleItineraryImport);
  document.getElementById("importer-template-btn").addEventListener("click", () => {
    const field = document.getElementById("importer-json-textarea");
    if (field.value.trim()) {
      showToast("請先清空輸入框，再填入範本。", "info");
      return;
    }
    field.value = JSON.stringify({
      title: "我的旅程",
      days: [{ dayNum: 1, theme: "第一天", items: [{ time: "09:00", title: "範例景點", type: "sight" }] }]
    }, null, 2);
    field.focus();
  });

  // Google Maps 路線匯入
  document.getElementById("ws-route-import-btn").addEventListener("click", openRouteImportModal);
  document.getElementById("route-import-close").addEventListener("click", closeRouteImportModal);
  document.getElementById("route-import-cancel").addEventListener("click", closeRouteImportModal);
  document.getElementById("route-import-form").addEventListener("submit", handleRouteImportSubmit);

  // 行前清單 checklist 增刪與代辦
  document.getElementById("todo-add-btn").addEventListener("click", handleTodoAdd);
  document.getElementById("wish-add-btn").addEventListener("click", handleWishAdd);
  document.getElementById("packing-template-form").addEventListener("submit", savePackingTemplate);
  const luggageCategoryBtn = document.getElementById("luggage-add-category-btn");
  const luggageCategoryInput = document.getElementById("luggage-new-category");
  if (luggageCategoryBtn && luggageCategoryInput) {
    luggageCategoryBtn.addEventListener("click", handleLuggageCategoryAdd);
    luggageCategoryInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleLuggageCategoryAdd();
      }
    });
  }

  // 費用與記帳
  document.getElementById("ws-add-expense-btn").addEventListener("click", () => openExpenseModal());
  document.getElementById("expense-modal-close").addEventListener("click", closeExpenseModal);
  document.getElementById("expense-modal-cancel").addEventListener("click", closeExpenseModal);
  document.querySelectorAll("[data-quick-expense]").forEach(button => {
    button.addEventListener("click", () => openExpenseModal(null, button.dataset.quickExpense));
  });
  document.getElementById("expense-form").addEventListener("submit", handleExpenseSubmit);

  // 同行代墊
  document.getElementById("ws-add-advance-btn").addEventListener("click", () => openAdvanceModal());
  document.getElementById("adv-modal-close").addEventListener("click", closeAdvanceModal);
  document.getElementById("adv-modal-cancel").addEventListener("click", closeAdvanceModal);
  document.getElementById("adv-form").addEventListener("submit", handleAdvanceSubmit);

  // 收款還款
  document.getElementById("ws-add-repay-btn").addEventListener("click", () => openRepayModal());
  document.getElementById("repay-modal-close").addEventListener("click", closeRepayModal);
  document.getElementById("repay-modal-cancel").addEventListener("click", closeRepayModal);
  document.getElementById("repay-form").addEventListener("submit", handleRepaySubmit);

  // 旅程回憶編輯器
  const diaryImportCostBtn = document.getElementById("ws-diary-import-cost-btn");
  if (diaryImportCostBtn) diaryImportCostBtn.addEventListener("click", handleDiaryImportCost);

  const diarySaveBtn = document.getElementById("ws-diary-save-btn");
  if (diarySaveBtn) diarySaveBtn.addEventListener("click", handleDiarySave);

  const diaryDownloadBtn = document.getElementById("ws-diary-download-btn");
  if (diaryDownloadBtn) diaryDownloadBtn.addEventListener("click", () => exportDiaryImage("download"));

  const diaryShareImageBtn = document.getElementById("ws-diary-share-image-btn");
  if (diaryShareImageBtn) diaryShareImageBtn.addEventListener("click", () => exportDiaryImage("share"));

  const diaryStatus = document.getElementById("ws-diary-status");
  if (diaryStatus) {
    diaryStatus.addEventListener("change", () => {
      renderDiaryPublicationState({ status: diaryStatus.value });
      refreshDiaryEditPermissions();
    });
  }

  document.querySelectorAll(".diary-view-tab").forEach(btn => {
    btn.addEventListener("click", () => switchDiaryView(btn.getAttribute("data-diary-view")));
  });

  const memoryAddBtn = document.getElementById("ws-memory-add-btn");
  if (memoryAddBtn) memoryAddBtn.addEventListener("click", () => openMemoryMomentModal());

  const memoryModalClose = document.getElementById("memory-moment-modal-close");
  const memoryModalCancel = document.getElementById("memory-moment-modal-cancel");
  if (memoryModalClose) memoryModalClose.addEventListener("click", closeMemoryMomentModal);
  if (memoryModalCancel) memoryModalCancel.addEventListener("click", closeMemoryMomentModal);

  const memoryForm = document.getElementById("memory-moment-form");
  if (memoryForm) memoryForm.addEventListener("submit", handleMemoryMomentSubmit);

  const memoryDay = document.getElementById("memory-moment-day");
  if (memoryDay) {
    memoryDay.addEventListener("change", () => {
      const trip = trips.find(item => item.id === activeTripId);
      if (trip) populateMemoryScheduleOptions(trip, parseInt(memoryDay.value) || 1);
    });
  }

  const memorySchedule = document.getElementById("memory-moment-schedule");
  if (memorySchedule) {
    memorySchedule.addEventListener("change", () => {
      const locationInput = document.getElementById("memory-moment-location");
      const selectedTitle = memorySchedule.options[memorySchedule.selectedIndex]?.getAttribute("data-title") || "";
      if (locationInput && !locationInput.value.trim() && memorySchedule.value) {
        locationInput.value = selectedTitle;
      }
    });
  }

  const memoryTimeline = document.getElementById("ws-memory-timeline");
  if (memoryTimeline) {
    memoryTimeline.addEventListener("click", handleMemoryTimelineAction);
  }

  const memoryComposeBtn = document.getElementById("ws-memory-compose-btn");
  if (memoryComposeBtn) memoryComposeBtn.addEventListener("click", composeDiaryFromSelectedMemories);

  const diaryHashtagAddBtn = document.getElementById("ws-diary-hashtag-add-btn");
  if (diaryHashtagAddBtn) diaryHashtagAddBtn.addEventListener("click", handleDiaryHashtagAdd);

  document.querySelectorAll(".diary-mode-btn").forEach(btn => {
    btn.addEventListener("click", () => setDiaryMode(btn.getAttribute("data-diary-mode")));
  });

  document.querySelectorAll(".diary-insert-btn").forEach(btn => {
    btn.addEventListener("click", () => insertDiarySnippet(btn.getAttribute("data-diary-insert")));
  });

  // 日記照片上傳
  const dPlaceholder = document.getElementById("ws-diary-upload-placeholder");
  const dUploadStage = document.getElementById("ws-diary-upload-stage");
  const dFileInput = document.getElementById("ws-diary-image-file");
  if (dPlaceholder) dPlaceholder.addEventListener("click", () => dFileInput && dFileInput.click());
  
  const diaryPreviewImg = document.getElementById("ws-diary-preview-img");
  if (diaryPreviewImg) diaryPreviewImg.addEventListener("click", () => dFileInput && dFileInput.click());
  
  if (dFileInput) {
    dFileInput.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (file) handleDiaryImageFile(file);
      e.target.value = "";
    });
  }

  if (dUploadStage) {
    ["dragenter", "dragover"].forEach(eventName => {
      dUploadStage.addEventListener(eventName, (event) => {
        event.preventDefault();
        dUploadStage.classList.add("is-dragging");
      });
    });
    ["dragleave", "drop"].forEach(eventName => {
      dUploadStage.addEventListener(eventName, (event) => {
        event.preventDefault();
        dUploadStage.classList.remove("is-dragging");
      });
    });
    dUploadStage.addEventListener("drop", (event) => {
      const file = event.dataTransfer?.files?.[0];
      if (file) handleDiaryImageFile(file);
    });
  }

  window.VoyageMedia?.bindMediaInput?.({
    zone: dUploadStage,
    fileInput: dFileInput,
    dragDrop: false,
    onFile: file => handleDiaryImageFile(file),
    onUrl: url => importImageUrlIntoField(
      url,
      "ws-diary-image-base64",
      "ws-diary-preview-img",
      "ws-diary-upload-placeholder",
      { maxDimension: 1600, quality: 0.8, onApplied: updateDiaryPreview }
    )
  });

  setupMemoryMomentImageUpload();

  // 日記評分星級
  document.querySelectorAll("#ws-diary-rating-stars .ws-star").forEach(star => {
    star.addEventListener("click", () => {
      const rating = parseInt(star.getAttribute("data-ws-rating"));
      setDiaryRating(rating);
      updateDiaryPreview();
    });
  });

  [
    "ws-diary-text",
    "ws-diary-weather",
    "ws-diary-companion",
    "ws-diary-cost",
    "ws-diary-story-title",
    "ws-diary-location"
  ].forEach(id => {
    const field = document.getElementById(id);
    if (!field) return;
    field.addEventListener("input", updateDiaryPreview);
    field.addEventListener("change", updateDiaryPreview);
  });

  const diaryHashtagInput = document.getElementById("ws-diary-hashtag-input");
  if (diaryHashtagInput) {
    diaryHashtagInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleDiaryHashtagAdd();
      }
    });
  }

  // 記帳排序篩選事件
  const sortSelect = document.getElementById("ws-expense-sort-select");
  if (sortSelect) {
    sortSelect.addEventListener("change", renderWorkspaceBudget);
  }

  // 票券與備忘錄相關事件
  const wsAddVoucherBtn = document.getElementById("ws-add-voucher-btn");
  if (wsAddVoucherBtn) {
    wsAddVoucherBtn.addEventListener("click", () => openVoucherModal());
  }
  document.getElementById("voucher-modal-close").addEventListener("click", closeVoucherModal);
  document.getElementById("voucher-modal-cancel").addEventListener("click", closeVoucherModal);
  document.getElementById("voucher-modal-submit").addEventListener("click", () => {}); // default type submit
  document.getElementById("voucher-form").addEventListener("submit", handleVoucherSubmit);
  document.getElementById("v-category").addEventListener("change", syncVoucherFlightSectionVisibility);

  // 憑證上傳區點擊觸發檔案選擇
  const vUploadZone = document.getElementById("v-upload-zone");
  const vFileInput = document.getElementById("v-file-input");
  if (vUploadZone && vFileInput) {
    vUploadZone.addEventListener("click", () => vFileInput.click());
    
    // 處理檔案拖曳與選擇
    vUploadZone.addEventListener("dragover", (e) => {
      e.preventDefault();
      vUploadZone.classList.add("dragover");
    });
    vUploadZone.addEventListener("dragleave", () => {
      vUploadZone.classList.remove("dragover");
    });
    vUploadZone.addEventListener("drop", (e) => {
      e.preventDefault();
      vUploadZone.classList.remove("dragover");
      const file = e.dataTransfer.files[0];
      if (file) handleVoucherFileUpload(file);
    });
    vFileInput.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (file) handleVoucherFileUpload(file);
    });
    window.VoyageMedia?.bindMediaInput?.({
      zone: vUploadZone,
      fileInput: vFileInput,
      dragDrop: false,
      onFile: file => handleVoucherFileUpload(file),
      onUrl: url => importVoucherImageUrl(url)
    });
  }

  // Lightbox 關閉
  const lightboxClose = document.getElementById("lightbox-close");
  if (lightboxClose) {
    lightboxClose.addEventListener("click", () => {
      document.getElementById("lightbox-modal").classList.remove("active");
    });
  }
  const lightboxModal = document.getElementById("lightbox-modal");
  if (lightboxModal) {
    lightboxModal.addEventListener("click", (e) => {
      if (e.target.id === "lightbox-modal") {
        lightboxModal.classList.remove("active");
      }
    });
  }
}

// --- SPA 視圖控制 ---
function switchView(viewName) {
  currentPrimaryView = viewName;
  setActiveNav(viewName);

  document.querySelectorAll(".view-section").forEach(sec => {
    sec.classList.remove("active");
  });

  const targetSec = document.getElementById(`view-${viewName}`);
  if (targetSec) {
    targetSec.classList.add("active");
  }

  activeTripId = null; // 退出 workspace

  refreshResponsiveShell();

  if (viewName === "trips") {
    renderTripsList();
  } else if (viewName === "dashboard") {
    renderDashboard();
  } else if (viewName === "budget") {
    renderBudgetCharts();
  } else if (viewName === "favorites") {
    window.voyageFavorites?.reload?.();
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

const DEFAULT_PALETTE = "classic";
window.VoyagePalette = Object.freeze({
  preview(name) {
    if (!["classic", "minimal", "mint", "japan"].includes(name)) return false;
    document.documentElement.dataset.palette = name;
    document.querySelector(`input[name="voyage-palette"][value="${name}"]`).checked = true;
    return true;
  },
  reset() {
    this.preview(DEFAULT_PALETTE);
  }
});

// --- 主題切換 (日夜模式) ---
function applyTravelStyle(name) {
  if (!["classic", "pixel", "journal", "europe"].includes(name)) return false;
  document.documentElement.dataset.travelStyle = name;
  document.querySelector(`input[name="voyage-style"][value="${name}"]`).checked = true;
  return true;
}

function setupTheme() {
  let palette, style;
  try {
    palette = localStorage.getItem("voyage_palette_v1");
    style = localStorage.getItem("voyage_style_v1");
  } catch {}
  if (!VoyagePalette.preview(palette)) VoyagePalette.reset();
  if (!applyTravelStyle(style)) applyTravelStyle("classic");
  const currentTheme = localStorage.getItem("theme") || "light";
  document.documentElement.setAttribute("data-theme", currentTheme);
  updateThemeIcons(currentTheme);
}

// 外觀跨裝置同步（登入帳號）：目前外觀讀寫，給 appearance-sync.js 使用。
function readAppearance() {
  const root = document.documentElement;
  return {
    palette: root.dataset.palette || "classic",
    style: root.dataset.travelStyle || "classic",
    theme: root.getAttribute("data-theme") === "dark" ? "dark" : "light"
  };
}

function applyAppearance(appearance) {
  if (VoyagePalette.preview(appearance.palette)) {
    try { localStorage.setItem("voyage_palette_v1", appearance.palette); } catch {}
  }
  if (applyTravelStyle(appearance.style)) {
    try { localStorage.setItem("voyage_style_v1", appearance.style); } catch {}
  }
  const theme = appearance.theme === "dark" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", theme);
  try { localStorage.setItem("theme", theme); } catch {}
  updateThemeIcons(theme);
}

window.voyageAppearanceSync = window.VoyageAppearanceSync?.createAppearanceSync({
  storage: localStorage,
  readLocal: readAppearance,
  applyLocal: applyAppearance,
  saveRemote: appearance => window.voyageAccountCloud?.saveAppearance?.(appearance)
    ?? Promise.reject(new Error("account_cloud_unavailable"))
}) || null;

function toggleTheme() {
  const activeTheme = document.documentElement.getAttribute("data-theme");
  const newTheme = activeTheme === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", newTheme);
  localStorage.setItem("theme", newTheme);
  updateThemeIcons(newTheme);
  window.voyageAppearanceSync?.localChanged();
  if (!document.getElementById("appearance-settings").open) {
    showToast(`已切換為 ${newTheme === 'dark' ? '星空模式' : '日光模式'}`, "info");
  }
}

function updateThemeIcons(theme) {
  document.getElementById("appearance-dark").checked = theme === "dark";
  const sunIcon = document.querySelector(".sun-icon");
  const moonIcon = document.querySelector(".moon-icon");
  if (theme === "dark") {
    sunIcon.style.display = "block";
    moonIcon.style.display = "none";
  } else {
    sunIcon.style.display = "none";
    moonIcon.style.display = "block";
  }
}

// --- 全域渲染 ---
function renderAll() {
  renderDashboard();
  renderTripsList();
  renderBudgetCharts();
}

// --- 1. 儀表板視圖渲染 ---
function renderDashboard() {
  const userName = localStorage.getItem("voyage_user_name") || "旅人";
  const hour = new Date().getHours();
  let greet = `哈囉，${userName}！`;
  if (hour >= 5 && hour < 11) greet = `早安，${userName}！🌅`;
  else if (hour >= 11 && hour < 14) greet = `午安，${userName}！☀️`;
  else if (hour >= 14 && hour < 18) greet = `下午好，${userName}！☕`;
  else greet = `晚安，${userName}！✨`;
  
  document.getElementById("greeting-title").innerText = greet;

  const countedTrips = realTrips();
  const totalTrips = countedTrips.length;
  const uniqueCountries = new Set(countedTrips.map(j => j.location.split(/[，,]/)[0].trim())).size;

  let totalSpent = 0;
  countedTrips.forEach(t => {
    // 累計各行程明細與代墊
    const totalExp = (t.ledger || []).reduce((sum, item) => sum + (parseInt(item.cost) || 0), 0);
    const totalAdv = (t.advances || []).reduce((sum, item) => sum + (parseInt(item.amount) || 0), 0);
    totalSpent += Math.max(totalExp, totalAdv, parseInt(t.diary?.cost || 0));
  });

  const totalDays = countedTrips.reduce((sum, j) => sum + parseInt(j.duration || 0), 0);

  document.getElementById("stats-trips").innerText = totalTrips;
  document.getElementById("stats-countries").innerText = uniqueCountries;
  document.getElementById("stats-total-spent").innerText = `$${totalSpent.toLocaleString("zh-TW")}`;
  document.getElementById("stats-days").innerText = totalDays;

  const emptyWelcome = document.getElementById("dashboard-empty-welcome");
  const statsBar = document.querySelector("#view-dashboard .stats-bar");
  const dashboardGrid = document.querySelector("#view-dashboard .dashboard-grid");
  const hasLocalTrips = totalTrips > 0;
  const isEmpty = !hasLocalTrips && accessibleCloudTripCount === 0;
  emptyWelcome.hidden = !isEmpty;
  statsBar.hidden = !hasLocalTrips;
  dashboardGrid.hidden = !hasLocalTrips;
  if (!hasLocalTrips) return;

  const track = document.getElementById("dashboard-carousel-track");
  track.innerHTML = "";

  const sorted = [...trips].sort((a, b) => new Date(b.date) - new Date(a.date));
  document.getElementById("carousel-prev").style.display = "flex";
  document.getElementById("carousel-next").style.display = "flex";

  sorted.slice(0, 5).forEach(trip => {
    const card = document.createElement("div");
    card.className = "carousel-card";
    
    const imgUrl = trip.image || "https://images.unsplash.com/photo-1488646953014-85cb44e25828?q=80&w=600";
    
    // 計算總開支
    const totalExp = (trip.ledger || []).reduce((sum, item) => sum + (parseInt(item.cost) || 0), 0);
    const totalAdv = (trip.advances || []).reduce((sum, item) => sum + (parseInt(item.amount) || 0), 0);
    const tripCostSum = Math.max(totalExp, totalAdv, parseInt(trip.diary?.cost || 0));

    card.innerHTML = `
      <div style="position:relative;">
        <img class="carousel-card-img" src="${escapeHTML(imgUrl)}" data-media-ref="${escapeHTML(imgUrl)}" alt="${escapeHTML(trip.title)}">
        <button class="carousel-card-delete-btn" onclick="event.stopPropagation(); deleteTrip('${trip.id}')" title="刪除此旅程" style="position:absolute; top:12px; right:12px; background:rgba(0,0,0,0.65); color:#ffffff; border:1px solid rgba(255,255,255,0.3); border-radius:50%; width:34px; height:34px; display:flex; align-items:center; justify-content:center; cursor:pointer; backdrop-filter:blur(8px); transition:all 0.2s ease; z-index:5;">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
        </button>
      </div>
      <div class="carousel-card-body">
        <div class="carousel-card-meta">
          <span>📍 ${escapeHTML(trip.location)}</span>
          <span>📅 ${escapeHTML(trip.dateRange || trip.date)}</span>
        </div>
        <div class="carousel-card-title">${escapeHTML(trip.title)}</div>
        <div class="carousel-card-desc">${escapeHTML(trip.diary?.content || '暫無手記日記內容，點擊進入企劃室撰寫。')}</div>
        <div class="carousel-card-footer">
          <div class="carousel-card-cost">預估開銷: <span style="font-weight:800; color:var(--accent-color); font-size:1.05rem; letter-spacing: -0.3px;">NT$ ${tripCostSum.toLocaleString()}</span></div>
          <button class="btn btn-primary" onclick="enterWorkspace('${trip.id}')" style="padding:0.4rem 0.9rem; font-size:0.85rem; font-weight:700; border-radius:10px; box-shadow:0 3px 10px rgba(200,92,50,0.3);">開啟本子</button>
        </div>
      </div>
    `;
    track.appendChild(card);
  });

  currentCarouselIndex = 0;
  updateCarouselPosition();
  renderQuickNotes();
}

function slideCarousel(direction) {
  const track = document.getElementById("dashboard-carousel-track");
  const cardCount = track.children.length;
  if (cardCount <= 1) return;

  const isMobile = window.innerWidth <= 1024;
  const maxIndex = isMobile ? cardCount - 1 : Math.max(0, cardCount - 2);

  currentCarouselIndex += direction;
  if (currentCarouselIndex < 0) currentCarouselIndex = maxIndex;
  if (currentCarouselIndex > maxIndex) currentCarouselIndex = 0;

  updateCarouselPosition();
}

function updateCarouselPosition() {
  const track = document.getElementById("dashboard-carousel-track");
  if (!track || track.children.length === 0) return;
  const cardWidth = track.children[0].offsetWidth;
  const gap = 24;
  
  const moveX = currentCarouselIndex * (cardWidth + gap);
  track.style.transition = "transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)";
  track.style.transform = `translateX(-${moveX}px)`;
}

function saveQuickNote() {
  const input = document.getElementById("quick-note-text");
  const text = input.value.trim();
  if (!text) return;

  const note = { id: Date.now(), text: text };
  quickNotes.unshift(note);
  localStorage.setItem("voyage_quick_notes", JSON.stringify(quickNotes));
  input.value = "";
  renderQuickNotes();
  showToast("靈感速記已保存！", "success");
}

function renderQuickNotes() {
  const container = document.getElementById("quick-notes-list");
  container.innerHTML = "";

  if (quickNotes.length === 0) {
    container.innerHTML = `<p style="font-size:0.8rem; color:var(--text-secondary); text-align:center; padding:1rem 0;">無速記內容</p>`;
    return;
  }

  quickNotes.forEach(note => {
    const item = document.createElement("div");
    item.style.display = "flex";
    item.style.justifyContent = "space-between";
    item.style.alignItems = "center";
    item.style.padding = "0.5rem 0.75rem";
    item.style.borderRadius = "8px";
    item.style.backgroundColor = "var(--badge-bg)";
    item.style.border = "1px solid var(--border-color)";
    item.style.fontSize = "0.85rem";
    
    item.innerHTML = `
      <span style="flex:1; margin-right:0.5rem; word-break:break-all;">${escapeHTML(note.text)}</span>
      <button onclick="deleteQuickNote(${note.id})" style="background:none; border:none; color:var(--danger); cursor:pointer; font-weight:bold;" title="刪除">✕</button>
    `;
    container.appendChild(item);
  });
}

window.deleteQuickNote = function(id) {
  quickNotes = quickNotes.filter(n => n.id !== id);
  localStorage.setItem("voyage_quick_notes", JSON.stringify(quickNotes));
  renderQuickNotes();
  showToast("速記已刪除", "info");
};
// --- 2. 我的旅程列表渲染 ---
function renderTripsList() {
  const query = document.getElementById("search-trips-bar").value.toLowerCase();
  const container = document.getElementById("trips-list");
  container.innerHTML = "";

  const filtered = trips.filter(trip => {
    return trip.title.toLowerCase().includes(query) ||
           trip.location.toLowerCase().includes(query) ||
           trip.travelers.toLowerCase().includes(query);
  }).sort((a, b) => new Date(b.date) - new Date(a.date));

  if (filtered.length === 0) {
    container.innerHTML = `
      <div style="text-align:center; padding:3rem 0; color:var(--text-secondary); grid-column:1/-1;">
        <p>目前還沒有任何符合搜尋的旅程企劃。</p>
      </div>
    `;
    return;
  }

  filtered.forEach(trip => {
    const card = document.createElement("div");
    card.className = "trip-card glass";
    
    // 綁定點擊卡片進入企劃室
    card.addEventListener("click", (e) => {
      if (e.target.closest(".trip-card-delete-btn")) return; // 避免觸發刪除
      enterWorkspace(trip.id);
    });

    const imgUrl = trip.image || "https://images.unsplash.com/photo-1488646953014-85cb44e25828?q=80&w=600";
    
    // 計算總開銷
    const totalExp = (trip.ledger || []).reduce((sum, item) => sum + (parseInt(item.cost) || 0), 0);
    const totalAdv = (trip.advances || []).reduce((sum, item) => sum + (parseInt(item.amount) || 0), 0);
    const tripCostSum = Math.max(totalExp, totalAdv, parseInt(trip.diary?.cost || 0));

    card.innerHTML = `
      <div class="trip-card-img-wrap">
        <img src="${escapeHTML(imgUrl)}" data-media-ref="${escapeHTML(imgUrl)}" alt="${escapeHTML(trip.title)}">
        <span class="trip-card-category">${CONTINENT_NAME(trip.continent)}</span>
        <button class="trip-card-delete-btn" title="刪除此旅程">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
        </button>
      </div>
      <div class="trip-card-body">
        <h3>${escapeHTML(trip.title)}</h3>
        <span class="account-cloud-trip-state" data-trip-sync-id="${escapeHTML(trip.id)}"></span>
        <div class="trip-card-details">
          <div>📍 <span>${escapeHTML(trip.location)}</span></div>
          <div>📅 <span>${trip.dateRange || trip.date} (${trip.duration}天)</span></div>
          <div>👤 <span>旅伴: ${escapeHTML(
            (trip.members && trip.members.length > 0)
              ? `${trip.members.length}人 (${trip.members.join('、')})`
              : (trip.companion || trip.travelers || '獨自冒險')
          )}</span></div>
          <div>💰 <span>預算: NT$ ${tripCostSum.toLocaleString()}</span></div>
        </div>
        <div style="margin-top:auto; padding-top:0.75rem; border-top:1px solid var(--border-color); display:flex; justify-content:space-between; align-items:center;">
          <span style="font-size:0.8rem; font-weight:700; color:var(--accent-color);">📋 行程/行李/分帳小本本</span>
          <span style="font-size:0.75rem; color:var(--text-secondary);">點擊開啟 ➔</span>
        </div>
      </div>
    `;

    // 刪除按鈕事件
    card.querySelector(".trip-card-delete-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      deleteTrip(trip.id);
    });

    container.appendChild(card);
  });
  renderTripSyncLabels();
}

function renderTripSyncLabels() {
  const labels = {
    synced: "已同步到雲端", offline: "待同步", saving: "待同步",
    conflict: "本機與雲端版本不同", remote_update_available: "雲端有更新"
  };
  for (const badge of document.querySelectorAll("[data-trip-sync-id]")) {
    const trip = trips.find(row => row.id === badge.dataset.tripSyncId);
    const cloudId = trip?._cloud?.tripId;
    const state = cloudId && window.voyageAccountCloud?.getSyncState?.(cloudId);
    badge.textContent = cloudId ? labels[state] || "已連結雲端" : "只在這台裝置";
    badge.dataset.state = state === "synced" ? "current" : state === "conflict" ? "conflict" : "neutral";
  }
}

function deleteTrip(id) {
  const targetTrip = trips.find(t => t.id === id) || null;
  const cloudBacked = Boolean(window.VoyageTripIdentity?.isCloudBackedTrip?.(targetTrip));
  const confirmation = cloudBacked
    ? "確定移除此裝置上的旅程快取嗎？雲端旅程不會被刪除，下次登入或重新整理雲端旅程時會再次下載。若要停用雲端旅程，請使用雲端旅程的封存功能。"
    : "您確定要刪除這個行程的全部資料嗎？此動作將連同日程、帳目、備案與行李清單一併刪除，無法復原喔！";
  if (confirm(confirmation)) {
    trips = trips.filter(t => t.id !== id);
    persistTrips();
    if (activeTripId === id) {
      closeWorkspace();
    }
    renderTripsList();
    renderDashboard();
    showToast(cloudBacked ? "已移除此裝置的旅程快取" : "旅程已永久刪除", "info");
  }
}

// 離開目前開啟的旅程回到旅程列表（刪除旅程、清除範例、封存雲端旅程時使用）。
function closeWorkspace() {
  switchView("trips");
}
window.closeWorkspace = closeWorkspace;

// --- 範例旅程：只存在這台裝置、不上傳雲端、不計入總計，可一鍵清除 ---
function isSampleTrip(trip) {
  return Boolean(window.VoyageSampleTrip?.isSampleTrip(trip));
}

function realTrips() {
  return trips.filter(trip => !isSampleTrip(trip));
}

window.loadSampleTrip = function() {
  const api = window.VoyageSampleTrip;
  if (!api) return;
  const result = api.addSampleTrip(trips);
  trips = result.trips;
  persistTrips({ scheduleCloudSave: false });
  renderTripsList();
  renderDashboard();
  enterWorkspace(result.trip.id);
  showToast(result.added
    ? "已載入範例旅程：只存在這台裝置，不會上傳雲端，看完可一鍵清除。"
    : "範例旅程已在清單中。", "success");
};

window.clearSampleTrips = function() {
  const api = window.VoyageSampleTrip;
  if (!api || !trips.some(isSampleTrip)) return;
  if (!confirm("清除範例旅程？只會刪除標示「範例」的旅程，你自己的旅程不受影響。")) return;
  const closingSample = isSampleTrip(trips.find(trip => trip.id === activeTripId));
  const result = api.removeSampleTrips(trips);
  trips = result.trips;
  persistTrips({ scheduleCloudSave: false });
  if (closingSample) closeWorkspace();
  document.getElementById("ws-sample-banner")?.remove();
  renderTripsList();
  renderDashboard();
  showToast(`已清除 ${result.removed} 個範例旅程。`, "info");
};

// --- 旅程備份：匯出整趟旅程 JSON；匯入前預覽，永遠新增一趟本機旅程，不覆蓋 ---
window.exportActiveTripBackup = function() {
  const api = window.VoyageTripBackup;
  const trip = trips.find(t => t.id === activeTripId);
  if (!api || !trip) return;
  const now = new Date();
  const blob = new Blob([JSON.stringify(api.createBackup(trip, now), null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = api.backupFileName(trip, now);
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast("已匯出旅程備份。檔案含帳目與付款資訊，請自行妥善保管。", "success");
};

window.startTripBackupRestore = function() {
  let input = document.getElementById("trip-backup-file-input");
  if (!input) {
    input = document.createElement("input");
    input.type = "file";
    input.id = "trip-backup-file-input";
    input.accept = "application/json,.json";
    input.hidden = true;
    input.addEventListener("change", () => {
      const file = input.files?.[0];
      input.value = "";
      if (file) restoreTripBackupFile(file);
    });
    document.body.appendChild(input);
  }
  input.click();
};

async function restoreTripBackupFile(file) {
  const api = window.VoyageTripBackup;
  if (!api) return;
  if (file.size > api.MAX_BYTES) {
    showToast(api.ERROR_MESSAGES.too_large, "error");
    return;
  }
  const parsed = api.parseBackup(await file.text());
  if (!parsed.ok) {
    showToast(api.ERROR_MESSAGES[parsed.error] || "無法讀取備份檔。", "error");
    return;
  }
  const s = parsed.summary;
  const sameTitle = trips.some(t => String(t.title || "").trim() === s.title.trim());
  const preview = [
    "匯入前預覽：",
    `旅程：${s.title}${s.location ? `（${s.location}）` : ""}`,
    s.dates ? `日期：${s.dates}` : null,
    `行程：${s.days} 天、${s.items} 個項目`,
    `記帳：${s.expenses} 筆，代墊：${s.advances} 筆`,
    `票券：${s.vouchers} 張，攻略：${s.guides} 篇，清單：${s.checklist} 項`,
    "",
    sameTitle
      ? "已有同名旅程：會另存成「（匯入）」副本，原旅程不會被覆蓋。"
      : "會新增為一趟新的本機旅程，現有旅程都不會被修改。",
    "確定匯入？"
  ].filter(line => line !== null).join("\n");
  if (!confirm(preview)) return;
  const result = api.importBackupTrip(trips, parsed.trip, {
    randomUuid: () => window.VoyageTripIdentity?.createClientTripUuid?.() || globalThis.crypto?.randomUUID?.()
  });
  const previous = trips;
  trips = result.trips;
  try {
    persistTrips({ scheduleCloudSave: false });
  } catch (error) {
    trips = previous;
    showToast("裝置空間不足，備份沒有匯入；現有旅程未受影響。", "error");
    return;
  }
  renderTripsList();
  renderDashboard();
  enterWorkspace(result.trip.id);
  showToast(`已從備份還原「${result.trip.title}」（本機旅程）。`, "success");
}

function renderSampleTripBanner() {
  let banner = document.getElementById("ws-sample-banner");
  const sample = isSampleTrip(trips.find(trip => trip.id === activeTripId));
  if (!sample) {
    banner?.remove();
    return;
  }
  if (!banner) {
    banner = document.createElement("div");
    banner.id = "ws-sample-banner";
    banner.setAttribute("role", "note");
    banner.style.cssText = "display:flex; flex-wrap:wrap; align-items:center; gap:0.5rem; justify-content:space-between; margin:0 0 0.75rem; padding:0.6rem 0.9rem; border-radius:10px; background:var(--badge-bg); font-size:0.85rem;";
    banner.innerHTML = `<span>🧭 這是<strong>範例旅程</strong>：資料都是虛構的，只存在這台裝置、不會上傳雲端，也不計入預算分析。隨意試用各種功能吧！</span>
      <button type="button" class="btn btn-secondary" style="padding:0.3rem 0.75rem; font-size:0.8rem;" onclick="clearSampleTrips()">清除範例旅程</button>`;
    document.getElementById("ws-main-panel")?.prepend(banner);
  }
}

function persistTrips({ scheduleCloudSave = true } = {}) {
  localStorage.setItem("voyage_trips", JSON.stringify(trips));
  const cloudTripId = window.getActiveCloudTripId?.();
  if (scheduleCloudSave && cloudTripId) {
    window.voyageAccountCloud?.scheduleTripSave?.(cloudTripId);
  }
}

window.getActiveCloudTripId = function() {
  const trip = trips.find(item => item.id === activeTripId);
  return window.VoyageTripIdentity?.getCloudTripId?.(trip) || null;
};

window.getActiveTripDiaryStatus = function() {
  const trip = trips.find(item => item.id === activeTripId);
  return trip ? ensureDiaryState(trip).status : null;
};

window.refreshWorkspaceCloudPermissions = function() {
  const trip = trips.find(item => item.id === activeTripId);
  const cloudTripId = trip?._cloud?.tripId || null;
  const role = cloudTripId
    ? window.voyageAccountCloud?.getRoleForTrip?.(cloudTripId) || null
    : null;
  const shareButton = document.getElementById("ws-share-trip-btn");
  const mobileShareButton = document.getElementById("mobile-ws-share-trip-btn");
  [shareButton, mobileShareButton].forEach(button => {
    if (!button) return;
    button.hidden = role !== "owner";
    button.disabled = Boolean(cloudTripId && !role);
    button.title = role === "owner"
      ? "建立或管理這趟旅程的免登入唯讀連結"
      : "";
  });
  document.body.dataset.activeCloudRole = role || "local";
  refreshDiaryEditPermissions();
};

function canEditActiveTrip() {
  const trip = trips.find(item => item.id === activeTripId);
  const cloudTripId = window.VoyageTripIdentity?.getCloudTripId?.(trip);
  if (!cloudTripId) return true;
  const role = window.voyageAccountCloud?.getRoleForTrip?.(cloudTripId) || null;
  return role === "owner" || role === "editor";
}

function getActiveMediaCloudContext(tripId = activeTripId) {
  const trip = trips.find(item => item.id === tripId);
  const cloudTripId = window.VoyageTripIdentity?.getCloudTripId?.(trip) || "";
  const accountCloud = window.voyageAccountCloud;
  const session = accountCloud?.getSession?.();
  return {
    client: accountCloud?.getClient?.() || null,
    userId: session?.user?.id || "",
    accessToken: session?.access_token || "",
    cloudTripId
  };
}

function applyMediaReference(reference, inputId, previewId, placeholderId) {
  const input = document.getElementById(inputId);
  const preview = document.getElementById(previewId);
  const placeholder = document.getElementById(placeholderId);
  if (input) input.value = reference || "";
  if (preview) {
    if (reference) {
      preview.src = reference;
      preview.dataset.mediaRef = reference;
      preview.style.display = "block";
      preview.classList.add("active");
      window.VoyageMedia?.resolveMediaElements?.(preview);
    } else {
      preview.removeAttribute("src");
      delete preview.dataset.mediaRef;
      preview.style.display = "none";
      preview.classList.remove("active");
    }
  }
  if (placeholder) placeholder.style.display = reference ? "none" : "";
}

async function importImageUrlIntoField(url, inputId, previewId, placeholderId, options = {}) {
  try {
    const result = await window.VoyageMedia.importImageUrl(url, {
      ...getActiveMediaCloudContext(),
      maxDimension: options.maxDimension || 1800,
      quality: options.quality || 0.82
    });
    applyMediaReference(result.reference, inputId, previewId, placeholderId);
    options.onApplied?.(result);
    showToast("圖片網址已匯入。", "success");
  } catch (error) {
    showToast(error?.message || "圖片網址匯入失敗。", "error");
  }
}

function refreshDiaryEditPermissions() {
  const panel = document.getElementById("ws-panel-diary");
  if (!panel) return;
  const canEdit = canEditActiveTrip();
  panel.dataset.readonly = canEdit ? "false" : "true";
  panel.querySelectorAll("input, textarea, select, button:not(.diary-view-tab):not(.diary-mode-btn):not(.diary-export-btn)").forEach(control => {
    control.disabled = !canEdit;
  });
  const note = document.getElementById("ws-diary-status-note");
  if (!canEdit && note) {
    note.textContent = "你目前是唯讀成員，可以查看回憶，但不能修改或發布。";
    note.dataset.tone = "readonly";
  }
}

function CONTINENT_NAME(code) {
  const names = { Asia: "亞洲", Europe: "歐洲", NorthAmerica: "北美", SouthAmerica: "南美", Africa: "非洲", Oceania: "大洋洲" };
  return names[code] || code;
}


// --- 3. 進入 旅程企劃室 (Trip Workspace) ---
window.enterWorkspace = function(tripId) {
  pendingWorkspaceRestore = false;
  const trip = trips.find(t => t.id === tripId);
  if (!trip) return;

  activeTripId = tripId;
  setActiveNav("trips");
  rememberLastMobileTrip(tripId);
  activeWorkspaceTab = "itinerary";
  activeItineraryDay = 1;
  activeAlternativeTab = "sights";

  // 切換 SPA 視圖到 workspace
  document.querySelectorAll(".view-section").forEach(sec => sec.classList.remove("active"));
  document.getElementById("view-workspace").classList.add("active");

  // 渲染 Workspace 頂部 Cover 資訊
  const coverBg = document.getElementById("ws-cover-bg");
  if (trip.image) {
    coverBg.dataset.mediaBackgroundRef = trip.image;
    coverBg.style.backgroundImage = `url('${trip.image}')`;
    window.VoyageMedia?.resolveMediaElements?.(coverBg);
  } else {
    delete coverBg.dataset.mediaBackgroundRef;
    coverBg.style.backgroundImage = `url('https://images.unsplash.com/photo-1488646953014-85cb44e25828?q=80&w=600')`;
  }

  document.getElementById("ws-trip-title").innerText = trip.title;
  const companionText = (trip.members && trip.members.length > 0)
    ? `${trip.members.length}人 (${trip.members.join('、')})`
    : (trip.companion || trip.travelers || '無');
  const hotelText = trip.hotel || (trip.itinerary?.stats?.[0]?.value) || '未定';
  document.getElementById("ws-trip-meta").innerText = `📅 日期: ${trip.dateRange || trip.date} (${trip.duration}天) | 👤 旅伴: ${companionText} | 🏢 住宿: ${hotelText}`;

  // 渲染限額等 Badge
  const badgeContainer = document.getElementById("ws-trip-stats-badges");
  badgeContainer.innerHTML = "";
  if (trip.luggage) {
    badgeContainer.innerHTML += `<span class="ws-badge">✈️ ${escapeHTML(trip.luggage)}</span>`;
  }
  if (trip.rental) {
    badgeContainer.innerHTML += `<span class="ws-badge">🏍️ ${escapeHTML(trip.rental)}</span>`;
  }

  // 設定 sidebar 選單按鈕狀態
  switchWorkspaceTab("itinerary");
};

// 切換 Workspace 主要分頁
const baseEnterWorkspace = window.enterWorkspace;
window.enterWorkspace = function(tripId) {
  baseEnterWorkspace(tripId);
  if (activeTripId !== tripId) return;
  renderSampleTripBanner();

  window.refreshWorkspaceCloudPermissions();
  refreshResponsiveShell();
  window.scrollTo({ top: 0, behavior: "smooth" });
  window.voyageAccountCloud?.workspaceOpened?.(window.getActiveCloudTripId?.());
};

function switchWorkspaceTab(tabId) {
  activeWorkspaceTab = tabId;
  syncMobileDockSelection();

  // 側邊欄按鈕高亮
  document.querySelectorAll("[data-ws-tab]").forEach(btn => {
    if (btn.getAttribute("data-ws-tab") === tabId) {
      btn.classList.add("active");
    } else {
      btn.classList.remove("active");
    }
  });

  // 切換工作面板
  document.querySelectorAll(".ws-tab-panel").forEach(panel => {
    panel.classList.remove("active");
  });

  document.getElementById(`ws-panel-${tabId}`).classList.add("active");
  document.getElementById("ws-desktop-day-jump")
    ?.classList.toggle("is-visible", tabId === "itinerary");

  // 觸發各自渲染
  if (tabId === "itinerary") {
    renderWorkspaceItinerary();
  } else if (tabId === "guides") {
    renderWorkspaceGuides();
  } else if (tabId === "checklists") {
    renderWorkspaceChecklists();
  } else if (tabId === "budget") {
    renderWorkspaceBudget();
  } else if (tabId === "diary") {
    renderWorkspaceDiary();
  } else if (tabId === "vouchers") {
    renderWorkspaceVouchers();
  }
  rememberWorkspaceState();
}


// 🗂️ 全景看板跨天/同天拖曳移動處理函數
// ==================== WORKSPACE A: 詳細行程與備案 ====================
let itineraryViewMode = "overview"; // 'overview' | 'singleday'
const dismissedItineraryConflictKeys = new Set();

function getItineraryConflictKey(trip, dayData) {
  const identity = trip?._cloud?.tripId || trip?.clientTripUuid || trip?.id || "trip";
  const signature = (dayData?.items || [])
    .map(item => `${item.id || ""}:${item.time || ""}`)
    .join("|");
  return `${identity}:${dayData?.dayNum || 1}:${signature}`;
}

function getActiveScheduleContext(itemId = "") {
  const trip = trips.find(candidate => candidate.id === activeTripId);
  const dayData = trip?.itinerary?.days?.find(day => day.dayNum === activeItineraryDay);
  const item = itemId ? dayData?.items?.find(candidate => candidate.id === itemId) : null;
  return { trip, dayData, item };
}

window.openInlineScheduleTimeEditor = function(event, itemId) {
  event?.preventDefault?.();
  event?.stopPropagation?.();
  document.querySelectorAll(".inline-time-editor:not([hidden])").forEach(editor => {
    editor.hidden = true;
  });
  const itemElement = document.querySelector(`.ws-time-item[data-id="${CSS.escape(String(itemId))}"]`);
  const editor = itemElement?.querySelector(".inline-time-editor");
  if (!editor) return;
  editor.hidden = false;
  editor.querySelector('input[type="time"]:not(:disabled)')?.focus();
};

window.openOverviewScheduleTimeEditor = function(event, itemId, dayNum) {
  event?.preventDefault?.();
  event?.stopPropagation?.();
  selectWorkspaceItineraryDay(dayNum, { scrollToDetail: true });
  window.requestAnimationFrame(() => window.openInlineScheduleTimeEditor(null, itemId));
};

window.cancelInlineScheduleTimeEditor = function(event) {
  event?.preventDefault?.();
  event?.stopPropagation?.();
  event?.currentTarget?.closest(".inline-time-editor")?.setAttribute("hidden", "");
};

window.syncInlineScheduleTimeType = function(select) {
  const editor = select?.closest(".inline-time-editor");
  if (!editor) return;
  const isUnset = select.value === "unset";
  editor.querySelectorAll('input[type="time"]').forEach(input => {
    input.disabled = isUnset;
  });
};

window.saveInlineScheduleTime = function(event, itemId) {
  event?.preventDefault?.();
  event?.stopPropagation?.();
  const { trip, item } = getActiveScheduleContext(itemId);
  const editor = event?.currentTarget?.closest(".inline-time-editor");
  if (!trip || !item || !editor) return;
  const timeType = editor.querySelector("[data-inline-time-type]")?.value || "estimated";
  const start = editor.querySelector("[data-inline-time-start]")?.value || "";
  const end = editor.querySelector("[data-inline-time-end]")?.value || "";
  const nextTime = timeType === "unset"
    ? ""
    : window.VoyageItineraryTime?.buildTimeValue(start, end);
  if (timeType !== "unset" && !start) {
    showToast("請選擇開始時間，或改成「未設定時間」。", "error");
    return;
  }
  if (nextTime === null) {
    showToast("結束時間要晚於開始時間。", "error");
    return;
  }
  pushItineraryHistorySnapshot(trip);
  item.time = nextTime || "";
  item.timeType = timeType;
  persistTrips();
  renderWorkspaceItinerary();
  showToast("行程時間已更新。", "success");
};

window.keepItineraryTimeOrder = function(event) {
  event?.preventDefault?.();
  const { trip, dayData } = getActiveScheduleContext();
  if (!trip || !dayData) return;
  dismissedItineraryConflictKeys.add(getItineraryConflictKey(trip, dayData));
  renderWorkspaceItinerary();
  showToast("已保留目前順序與時間。", "success");
};

window.autoSortItineraryByTime = function(event) {
  event?.preventDefault?.();
  const { trip, dayData } = getActiveScheduleContext();
  if (!trip || !dayData || !window.VoyageItineraryTime) return;
  pushItineraryHistorySnapshot(trip);
  dayData.items = window.VoyageItineraryTime.sortItemsChronologically(dayData.items);
  persistTrips();
  renderWorkspaceItinerary();
  showToast("已依開始時間重排行程；固定時間本身沒有被修改。", "success");
};

window.switchItineraryViewMode = function(mode) {
  itineraryViewMode = mode;
  const btnOverview = document.getElementById("btn-view-overview");
  const btnSingle = document.getElementById("btn-view-singleday");
  if (btnOverview) btnOverview.classList.toggle("active", mode === "overview");
  if (btnSingle) btnSingle.classList.toggle("active", mode === "singleday");
  renderWorkspaceItinerary();
};

// 🗂️ 全景看板跨天/同天拖曳移動處理函數
function moveOverviewBoardItem(draggedId, sourceDayNum, targetDayNum, targetItemId = null, placeBefore = true) {
  const trip = trips.find(t => t.id === activeTripId);
  if (!trip || !trip.itinerary || !trip.itinerary.days) return;

  const sourceDay = trip.itinerary.days.find(d => d.dayNum === sourceDayNum);
  if (!sourceDay) return;

  let targetDay = trip.itinerary.days.find(d => d.dayNum === targetDayNum);
  if (!targetDay) {
    targetDay = {
      dayNum: targetDayNum,
      date: `Day ${targetDayNum}`,
      theme: "自由行日程",
      desc: "",
      items: []
    };
    trip.itinerary.days.push(targetDay);
    trip.itinerary.days.sort((a, b) => a.dayNum - b.dayNum);
  }

  const draggedIndex = sourceDay.items.findIndex(i => i.id === draggedId);
  if (draggedIndex === -1) return;

  pushItineraryHistorySnapshot(trip);

  // 取出拖曳項目
  const [draggedItem] = sourceDay.items.splice(draggedIndex, 1);

  // 放至目標天數
  if (targetItemId) {
    let insertIndex = targetDay.items.findIndex(i => i.id === targetItemId);
    if (insertIndex !== -1) {
      if (!placeBefore) insertIndex += 1;
      targetDay.items.splice(insertIndex, 0, draggedItem);
    } else {
      targetDay.items.push(draggedItem);
    }
  } else {
    targetDay.items.push(draggedItem);
  }

  // 同步設定 activeItineraryDay 為目標天數
  activeItineraryDay = targetDayNum;

  persistTrips();
  renderWorkspaceItinerary();
  showToast(`已成功將行程移動至 DAY ${targetDayNum}！`, "success");
}

function renderOverviewBoard(trip) {
  const container = document.getElementById("ws-overview-board-grid");
  if (!container) return;
  container.innerHTML = "";

  const iti = trip.itinerary;
  const daysCount = parseInt(trip.duration) || (iti && iti.days ? iti.days.length : 1);
  const typeIcons = { "flight": "✈️", "train": "🚆", "bike": "🏍️", "food": "🍜", "hotel": "🏨", "sight": "📷", "other": "📍" };

  for (let i = 1; i <= daysCount; i++) {
    const dayData = (iti && iti.days) ? iti.days.find(d => d.dayNum === i) : null;
    const themeText = dayData ? (dayData.theme || "自由行日程") : "自由行日程";
    const descText = dayData ? (dayData.desc || "無特定交通或住宿說明。") : "";
    const items = dayData ? (dayData.items || []) : [];

    const colEl = document.createElement("div");
    colEl.className = `overview-day-column ${activeItineraryDay === i ? 'active-target-day' : ''}`;
    colEl.id = `overview-day-col-${i}`;
    colEl.setAttribute("data-day-num", i);

    // 綁定欄位層級拖放 Drop 事件（接受拖入空白天數欄）
    colEl.addEventListener("dragover", (e) => {
      e.preventDefault();
      colEl.classList.add("drag-over-board-col");
    });

    colEl.addEventListener("dragleave", () => {
      colEl.classList.remove("drag-over-board-col");
    });

    colEl.addEventListener("drop", (e) => {
      e.preventDefault();
      colEl.classList.remove("drag-over-board-col");
      const rawData = e.dataTransfer.getData("text/plain");
      if (!rawData) return;
      try {
        const data = JSON.parse(rawData);
        if (data && data.id) {
          moveOverviewBoardItem(data.id, data.day, i, null, true);
        }
      } catch(err){}
    });

    const itemsContainer = document.createElement("div");
    itemsContainer.className = "overview-items-list";

    if (items.length === 0) {
      itemsContainer.innerHTML = `
        <div style="text-align:center; padding:2.5rem 0; color:var(--text-secondary); opacity:0.8; font-size:0.8rem; border:1px dashed var(--border-color); border-radius:10px;">
          本日尚無行程安排<br><span style="font-size:0.75rem; opacity:0.7;">可直接將卡片拖曳至此欄</span>
        </div>
      `;
    } else {
      items.forEach(item => {
        const icon = typeIcons[item.type] || "📍";
        const isHigh = item.highlight ? "highlight" : "";
        const safeTitle = escapeHTML(item.title || "未命名行程");
        const safeNotes = item.notes || item.content ? escapeHTML(item.notes || item.content) : "";
        const safeLocation = item.address || item.location ? escapeHTML(item.address || item.location) : "";

        const cardEl = document.createElement("div");
        cardEl.className = `overview-item-card ${isHigh}`;
        cardEl.setAttribute("draggable", "true");
        cardEl.setAttribute("data-id", item.id);
        cardEl.setAttribute("data-day", i);

        // 卡片拖曳事件
        cardEl.addEventListener("dragstart", (e) => {
          e.stopPropagation();
          e.dataTransfer.setData("text/plain", JSON.stringify({ id: item.id, day: i }));
          cardEl.classList.add("dragging");
        });

        cardEl.addEventListener("dragend", (e) => {
          e.stopPropagation();
          cardEl.classList.remove("dragging");
        });

        cardEl.addEventListener("dragover", (e) => {
          e.preventDefault();
          e.stopPropagation();
          const draggingEl = document.querySelector(".overview-item-card.dragging");
          if (!draggingEl || draggingEl === cardEl) return;
          const rect = cardEl.getBoundingClientRect();
          const midpoint = rect.top + rect.height / 2;
          if (e.clientY < midpoint) {
            cardEl.classList.add("drag-over-before");
            cardEl.classList.remove("drag-over-after");
          } else {
            cardEl.classList.add("drag-over-after");
            cardEl.classList.remove("drag-over-before");
          }
        });

        cardEl.addEventListener("dragleave", (e) => {
          e.stopPropagation();
          cardEl.classList.remove("drag-over-before", "drag-over-after");
        });

        cardEl.addEventListener("drop", (e) => {
          e.preventDefault();
          e.stopPropagation();
          cardEl.classList.remove("drag-over-before", "drag-over-after");
          const rawData = e.dataTransfer.getData("text/plain");
          if (!rawData) return;
          try {
            const data = JSON.parse(rawData);
            if (data && data.id) {
              const rect = cardEl.getBoundingClientRect();
              const placeBefore = e.clientY < (rect.top + rect.height / 2);
              moveOverviewBoardItem(data.id, data.day, i, item.id, placeBefore);
            }
          } catch(err){}
        });

        cardEl.innerHTML = `
          <div class="overview-item-top">
            <button type="button" class="overview-item-time" onclick="openOverviewScheduleTimeEditor(event, '${escapeHTML(item.id)}', ${i})" title="直接修改時間">${escapeHTML(item.time || '未設定')}</button>
            <button class="ws-title-copy-btn" onclick="event.stopPropagation(); copyToClipboard('${safeTitle.replace(/'/g, "\\'")}')" title="複製名稱">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
              複製
            </button>
          </div>
          <div class="overview-item-title">
            <span>${icon}</span>
            <span>${safeTitle}</span>
          </div>
          ${safeNotes ? `<div class="overview-item-notes">${safeNotes}</div>` : ''}
          ${safeLocation ? `
            <div class="overview-item-addr" onclick="event.stopPropagation(); copyToClipboard('${safeLocation.replace(/'/g, "\\'")}')" title="點擊複製地點">
              <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">📍 ${safeLocation}</span>
              <span class="ws-copy-badge">複製</span>
            </div>
          ` : ''}
          ${scheduleNavigationMarkup(trip, item)}
        `;

        itemsContainer.appendChild(cardEl);
      });
    }

    colEl.innerHTML = `
      <div class="overview-day-header">
        <div class="overview-day-title-row">
          <span class="overview-day-badge">DAY ${i}</span>
          <span class="overview-day-count-tag">${items.length} 個行程</span>
        </div>
        <div class="overview-day-theme">${escapeHTML(themeText)}</div>
        ${descText ? `<div class="overview-day-desc">${escapeHTML(descText)}</div>` : ''}
      </div>
    `;

    colEl.appendChild(itemsContainer);

    const footerEl = document.createElement("div");
    footerEl.className = "overview-day-footer";
    footerEl.innerHTML = `
      <button class="overview-action-btn" onclick="activeItineraryDay = ${i}; openScheduleModal();">
        ➕ 新增這天
      </button>
      <button class="overview-action-btn" onclick="activeItineraryDay = ${i}; switchItineraryViewMode('singleday');">
        🔍 單日細節
      </button>
    `;
    colEl.appendChild(footerEl);

    container.appendChild(colEl);
  }
}

function updateItineraryDayNavigation(dayNum) {
  document.querySelectorAll(".day-selector-btn[data-day-num]").forEach((button) => {
    const isActive = Number(button.dataset.dayNum) === dayNum;
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });

  document.querySelectorAll(".desktop-day-jump-btn[data-day-num]").forEach((button) => {
    const isActive = Number(button.dataset.dayNum) === dayNum;
    button.classList.toggle("active", isActive);
    if (isActive) {
      button.setAttribute("aria-current", "true");
    } else {
      button.removeAttribute("aria-current");
    }
  });
}

function normalizeMemoryMoment(moment) {
  if (!moment || typeof moment !== "object") return null;
  const id = String(moment.id || "").trim();
  const note = String(moment.note || "").trim();
  if (!id || !note) return null;

  return {
    id,
    day: Math.max(1, parseInt(moment.day) || 1),
    time: /^\d{2}:\d{2}$/.test(String(moment.time || "")) ? String(moment.time) : "",
    scheduleItemId: String(moment.scheduleItemId || ""),
    scheduleTitle: String(moment.scheduleTitle || "").trim(),
    location: String(moment.location || "").trim(),
    note,
    image: String(moment.image || ""),
    tags: [...new Set((Array.isArray(moment.tags) ? moment.tags : [])
      .map(tag => normalizeDiaryHashtag(tag))
      .filter(Boolean))],
    includedInStory: moment.includedInStory !== false,
    createdAt: moment.createdAt || "1970-01-01T00:00:00.000Z",
    updatedAt: moment.updatedAt || moment.createdAt || "1970-01-01T00:00:00.000Z"
  };
}

// ==================== WORKSPACE B: 旅行攻略庫 ====================
const GUIDE_KIND_META = Object.freeze({
  image: { icon: "🖼️", label: "圖片／地圖", action: "開啟圖片" },
  video: { icon: "🎬", label: "短影片", action: "觀看短片" },
  link: { icon: "🔗", label: "文章／網站", action: "開啟連結" },
  note: { icon: "📝", label: "文字備忘", action: "" }
});
let guideCoverUploadPromise = null;

function ensureGuideState(trip) {
  if (!trip) return [];
  if (!Array.isArray(trip.guides)) trip.guides = [];
  trip.guides = trip.guides
    .filter(item => item && typeof item === "object")
    .map((item, index) => ({
      id: String(item.id || `guide-${Date.now()}-${index}`),
      kind: GUIDE_KIND_META[item.kind] ? item.kind : "note",
      title: String(item.title || "").trim(),
      description: String(item.description || "").trim(),
      url: normalizeExternalUrl(String(item.url || "")),
      coverUrl: window.VoyageMedia?.normalizeMediaReference?.(String(item.coverUrl || ""))
        || normalizeExternalUrl(String(item.coverUrl || "")),
      region: String(item.region || "").trim(),
      tags: Array.isArray(item.tags)
        ? item.tags.map(tag => String(tag).trim()).filter(Boolean).slice(0, 12)
        : String(item.tags || "").split(/[，,]/).map(tag => tag.trim()).filter(Boolean).slice(0, 12),
      dayLabel: String(item.dayLabel || "").trim(),
      favoriteSnapshotId: String(item.favoriteSnapshotId || "").trim(),
      coverStoragePath: String(item.coverStoragePath || "").trim(),
      createdAt: item.createdAt || new Date().toISOString(),
      updatedAt: item.updatedAt || item.createdAt || new Date().toISOString()
    }))
    .filter(item => item.title);
  return trip.guides;
}

function setupGuideCoverMediaInput() {
  const urlInput = document.getElementById("guide-cover-url");
  if (!urlInput || document.getElementById("guide-cover-upload")) return;
  const zone = document.createElement("div");
  zone.id = "guide-cover-upload";
  zone.className = "file-upload-zone guide-cover-upload";
  zone.tabIndex = 0;
  zone.innerHTML = `
    <input type="file" id="guide-cover-file" accept="image/jpeg,image/png,image/webp" hidden>
    <img id="guide-cover-preview" alt="攻略封面預覽" style="display:none;max-height:180px;max-width:100%;object-fit:cover;border-radius:12px;">
    <div id="guide-cover-placeholder">點選、拖曳、貼上圖片，或使用相機</div>
    <button type="button" class="btn btn-secondary guide-cover-remove" data-guide-cover-remove>移除封面</button>`;
  urlInput.insertAdjacentElement("afterend", zone);
  const fileInput = zone.querySelector("input[type='file']");
  urlInput.addEventListener("input", () => {
    urlInput.dataset.mediaReference = "";
    urlInput.dataset.mediaReferenceDirty = "true";
  });
  zone.addEventListener("click", event => {
    if (!event.target.closest(".media-input-tools, [data-guide-cover-remove]")) fileInput.click();
  });
  zone.querySelector("[data-guide-cover-remove]")?.addEventListener("click", () => {
    urlInput.value = "";
    urlInput.dataset.mediaReference = "";
    urlInput.dataset.mediaReferenceDirty = "true";
    applyMediaReference("", "guide-cover-url", "guide-cover-preview", "guide-cover-placeholder");
  });
  fileInput.addEventListener("change", event => {
    const file = event.target.files?.[0];
    if (file) handleGuideCoverFile(file);
    event.target.value = "";
  });
  window.VoyageMedia?.bindMediaInput?.({
    zone,
    fileInput,
    onFile: file => handleGuideCoverFile(file),
    onUrl: url => importGuideCoverUrl(url)
  });
}

function handleGuideCoverFile(file) {
  const submitButton = document.getElementById("guide-submit-btn");
  const uploadTask = (async () => {
    const result = await handleImageUpload(file, "guide-cover-url", "guide-cover-preview", "guide-cover-placeholder", {
      maxDimension: 1600,
      quality: 0.82
    });
    if (result) {
      const input = document.getElementById("guide-cover-url");
      input.dataset.mediaReference = result.reference;
      input.dataset.mediaReferenceDirty = "false";
      if (result.reference.startsWith("storage://") || result.reference.startsWith("data:")) input.value = "";
    }
    return result;
  })();
  guideCoverUploadPromise = uploadTask;
  if (submitButton) {
    submitButton.disabled = true;
    submitButton.textContent = "上傳圖片中…";
  }
  uploadTask.finally(() => {
    if (guideCoverUploadPromise !== uploadTask) return;
    guideCoverUploadPromise = null;
    if (submitButton) {
      submitButton.disabled = false;
      submitButton.textContent = "儲存攻略";
    }
  });
  return uploadTask;
}

async function importGuideCoverUrl(url) {
  const result = await window.VoyageMedia.importImageUrl(url, {
    ...getActiveMediaCloudContext(),
    maxDimension: 1600,
    quality: 0.82
  }).catch(error => {
    showToast(error?.message || "圖片網址匯入失敗。", "error");
    return null;
  });
  if (!result) return;
  applyMediaReference(result.reference, "guide-cover-url", "guide-cover-preview", "guide-cover-placeholder");
  const input = document.getElementById("guide-cover-url");
  input.dataset.mediaReference = result.reference;
  input.dataset.mediaReferenceDirty = "false";
  if (result.reference.startsWith("storage://") || result.reference.startsWith("data:")) input.value = "";
  showToast("圖片網址已匯入。", "success");
}

function renderWorkspaceGuides() {
  const root = document.getElementById("guides-dynamic-root");
  const trip = trips.find(item => item.id === activeTripId);
  if (!root || !trip) return;

  const guides = ensureGuideState(trip);
  if (guides.length === 0) {
    root.innerHTML = `
      <section class="guides-empty-state">
        <div class="guides-empty-icon">📚</div>
        <h3>這趟旅程還沒有攻略</h3>
        <p>可保存圖片網址、短影片、文章連結或臨時備忘，所有內容會跟著這趟旅程同步。</p>
        <button type="button" class="btn btn-primary" data-guide-add-empty>新增第一筆攻略</button>
      </section>`;
    root.querySelector("[data-guide-add-empty]")?.addEventListener("click", () => openGuideModal());
    return;
  }

  const grouped = Object.keys(GUIDE_KIND_META).map(kind => {
    const items = guides.filter(item => item.kind === kind);
    if (!items.length) return "";
    const meta = GUIDE_KIND_META[kind];
    return `
      <section class="guides-section-box guide-live-section">
        <div class="guides-section-title">
          <h3>${meta.icon} ${meta.label}</h3>
          <span class="guides-badge-count">${items.length} 則</span>
        </div>
        <div class="guide-live-grid">
          ${items.map(item => {
            const safeUrl = normalizeExternalUrl(item.url);
            const safeCover = window.VoyageMedia?.normalizeMediaReference?.(item.coverUrl)
              || normalizeExternalUrl(item.coverUrl)
              || (item.kind === "image" ? safeUrl : "");
            const coverInner = `${safeCover ? `<img src="${escapeHTML(safeCover)}" data-media-ref="${escapeHTML(safeCover)}" alt="${escapeHTML(item.title)}" loading="lazy">` : ""}<span class="guide-card-kind">${meta.icon} ${meta.label}</span>`;
            const imageHtml = safeUrl
              ? `<a href="${escapeHTML(safeUrl)}" target="_blank" rel="noopener noreferrer" class="guide-live-cover">${coverInner}</a>`
              : `<div class="guide-live-cover">${coverInner}</div>`;
            const linkHtml = safeUrl
              ? `<a href="${escapeHTML(safeUrl)}" target="_blank" rel="noopener noreferrer" class="guide-link-btn">${meta.action || "開啟連結"}</a>`
              : "";
            return `
              <article class="guide-live-card glass">
                ${imageHtml}
                <div class="guide-live-body">
                  <div class="guide-live-meta">
                    ${item.region ? `<span>📍 ${escapeHTML(item.region)}</span>` : `<span>${meta.icon} ${meta.label}</span>`}
                    ${item.dayLabel ? `<span class="guide-day-chip">${escapeHTML(item.dayLabel)}</span>` : ""}
                  </div>
                  <h4>${escapeHTML(item.title)}</h4>
                  ${item.description ? `<p>${escapeHTML(item.description)}</p>` : ""}
                  ${item.tags.length ? `<div class="guide-live-tags">${window.VoyageTagChips?.render(item.tags) || item.tags.map(tag => `<span class="favorite-tag">${escapeHTML(tag)}</span>`).join("")}</div>` : ""}
                  <div class="guide-live-actions">
                    ${linkHtml}
                    <button type="button" class="guide-action-btn" data-guide-edit="${escapeHTML(item.id)}">編輯</button>
                    <button type="button" class="guide-action-btn guide-delete-btn" data-guide-delete="${escapeHTML(item.id)}">刪除</button>
                  </div>
                </div>
              </article>`;
          }).join("")}
        </div>
      </section>`;
  }).join("");

  root.innerHTML = grouped;
  root.querySelectorAll("[data-guide-edit]").forEach(button => {
    button.addEventListener("click", () => openGuideModal(button.dataset.guideEdit));
  });
  root.querySelectorAll("[data-guide-delete]").forEach(button => {
    button.addEventListener("click", () => deleteGuide(button.dataset.guideDelete));
  });
}

function openGuideModal(guideId = "") {
  const trip = trips.find(item => item.id === activeTripId);
  if (!trip) return;
  const guide = ensureGuideState(trip).find(item => item.id === guideId);
  document.getElementById("guide-form").reset();
  document.getElementById("guide-id").value = guide?.id || "";
  document.getElementById("guide-kind").value = guide?.kind || "image";
  document.getElementById("guide-title").value = guide?.title || "";
  document.getElementById("guide-url").value = guide?.url || "";
  const guideCoverInput = document.getElementById("guide-cover-url");
  const guideCoverReference = guide?.coverUrl || "";
  guideCoverInput.dataset.mediaReference = guideCoverReference;
  guideCoverInput.dataset.originalMediaReference = guideCoverReference;
  guideCoverInput.dataset.mediaReferenceDirty = "false";
  guideCoverInput.value = /^https?:/i.test(guideCoverReference) ? guideCoverReference : "";
  applyMediaReference(guideCoverReference, "guide-cover-url", "guide-cover-preview", "guide-cover-placeholder");
  guideCoverInput.dataset.mediaReference = guideCoverReference;
  guideCoverInput.dataset.mediaReferenceDirty = "false";
  if (guideCoverReference && !/^https?:/i.test(guideCoverReference)) guideCoverInput.value = "";
  document.getElementById("guide-region").value = guide?.region || "";
  document.getElementById("guide-tags").value = (guide?.tags || []).join("、");
  document.getElementById("guide-day-label").value = guide?.dayLabel || "";
  document.getElementById("guide-description").value = guide?.description || "";
  document.getElementById("guide-modal-title").innerText = guide ? "編輯攻略項目" : "新增攻略項目";
  document.getElementById("guide-modal").classList.add("active");
}

function closeGuideModal() {
  document.getElementById("guide-modal").classList.remove("active");
}

async function handleGuideSubmit(event) {
  event.preventDefault();
  const pendingCoverUpload = guideCoverUploadPromise;
  if (pendingCoverUpload) {
    showToast("正在完成圖片上傳，完成後會繼續儲存。", "info");
    const uploadedCover = await pendingCoverUpload;
    if (!uploadedCover) return;
  }
  const trip = trips.find(item => item.id === activeTripId);
  if (!trip) return;

  const id = document.getElementById("guide-id").value;
  const kind = document.getElementById("guide-kind").value;
  const title = document.getElementById("guide-title").value.trim();
  const rawUrl = document.getElementById("guide-url").value.trim();
  const url = normalizeExternalUrl(rawUrl);
  const guideCoverInput = document.getElementById("guide-cover-url");
  const rawCoverUrl = guideCoverInput.dataset.mediaReference || guideCoverInput.value.trim();
  const coverUrl = window.VoyageMedia?.normalizeMediaReference?.(rawCoverUrl)
    || normalizeExternalUrl(rawCoverUrl);
  if (!title) return;
  if (rawUrl && !url) {
    showToast("網址格式不正確，請使用 http 或 https 連結", "error");
    return;
  }
  if (rawCoverUrl && !coverUrl) {
    showToast("封面網址格式不正確，請使用 http 或 https 連結", "error");
    return;
  }
  const now = new Date().toISOString();
  const guides = ensureGuideState(trip);
  const existingIndex = guides.findIndex(item => item.id === id);
  const nextGuide = {
    id: id || (globalThis.crypto?.randomUUID?.() || `guide-${Date.now()}`),
    kind,
    title,
    url,
    coverUrl,
    region: document.getElementById("guide-region").value.trim(),
    tags: document.getElementById("guide-tags").value
      .split(/[，,]/)
      .map(tag => tag.trim())
      .filter(Boolean)
      .slice(0, 12),
    dayLabel: document.getElementById("guide-day-label").value.trim(),
    description: document.getElementById("guide-description").value.trim(),
    favoriteSnapshotId: existingIndex >= 0 ? guides[existingIndex].favoriteSnapshotId : "",
    coverStoragePath: existingIndex >= 0 ? guides[existingIndex].coverStoragePath : "",
    createdAt: existingIndex >= 0 ? guides[existingIndex].createdAt : now,
    updatedAt: now
  };
  if (existingIndex >= 0) guides[existingIndex] = nextGuide;
  else guides.unshift(nextGuide);

  persistTrips();
  closeGuideModal();
  renderWorkspaceGuides();
  showToast(existingIndex >= 0 ? "攻略已更新" : "攻略已新增", "success");
}

async function deleteGuide(guideId) {
  const trip = trips.find(item => item.id === activeTripId);
  if (!trip || !confirm("確定要刪除這筆攻略嗎？")) return;
  const guide = ensureGuideState(trip).find(item => item.id === guideId);
  trip.guides = ensureGuideState(trip).filter(item => item.id !== guideId);
  persistTrips();
  renderWorkspaceGuides();
  if (guide?.coverStoragePath) {
    await window.voyageFavorites?.removeGuideSnapshotCover?.(guide.coverStoragePath);
  }
  showToast("攻略已刪除", "info");
}

function scrollWorkspaceToTop() {
  const target = document.querySelector("#view-workspace .workspace-back-bar")
    || document.getElementById("view-workspace");
  if (!target) return;

  const stickyHeader = document.querySelector("header");
  const headerOffset = (stickyHeader?.offsetHeight || 0) + 16;
  const targetTop = target.getBoundingClientRect().top + window.scrollY - headerOffset;
  window.scrollTo({ top: Math.max(0, targetTop), behavior: "smooth" });
}

function selectWorkspaceItineraryDay(dayNum, options = {}) {
  const trip = trips.find(t => t.id === activeTripId);
  if (!trip) return;

  const daysCount = Math.max(1, parseInt(trip.duration) || 1);
  activeItineraryDay = Math.min(Math.max(Number(dayNum) || 1, 1), daysCount);
  rememberWorkspaceState();

  const isMobileView = window.innerWidth <= 768;
  const currentView = isMobileView ? "singleday" : itineraryViewMode;
  if (currentView === "overview") {
    document.querySelectorAll(".overview-day-column").forEach((column) => {
      column.classList.remove("active-target-day");
    });
    const targetColumn = document.getElementById(`overview-day-col-${activeItineraryDay}`);
    if (targetColumn) {
      targetColumn.classList.add("active-target-day");
      if (!options.scrollToDetail) {
        targetColumn.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      }
    }
    renderSingleDayTimeline(trip, activeItineraryDay);
    updateItineraryDayNavigation(activeItineraryDay);
  } else {
    renderWorkspaceItinerary();
  }

  if (options.scrollToDetail) {
    window.requestAnimationFrame(() => {
      document.getElementById("ws-day-info-card")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }
}

function renderDesktopItineraryJump(daysCount) {
  const navigation = document.getElementById("ws-desktop-day-jump");
  const list = document.getElementById("ws-day-jump-list");
  const topButton = document.getElementById("ws-day-jump-top");
  if (!navigation || !list || !topButton) return;

  navigation.classList.add("is-visible");
  topButton.onclick = scrollWorkspaceToTop;
  list.innerHTML = "";

  for (let dayNum = 1; dayNum <= daysCount; dayNum++) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "desktop-day-jump-btn";
    button.dataset.dayNum = String(dayNum);
    button.innerHTML = `<span>DAY</span><span>${dayNum}</span>`;
    button.title = `跳到 DAY ${dayNum}`;
    button.setAttribute("aria-label", `跳到 DAY ${dayNum}`);
    button.onclick = () => selectWorkspaceItineraryDay(dayNum, { scrollToDetail: true });
    list.appendChild(button);
  }

  updateItineraryDayNavigation(activeItineraryDay);
}

function renderWorkspaceItinerary() {
  const trip = trips.find(t => t.id === activeTripId);
  if (!trip) return;
  rememberWorkspaceState();
  refreshItineraryUndoButton();

  const iti = trip.itinerary;
  const isMobileView = window.innerWidth <= 768;
  const currentView = isMobileView ? "singleday" : itineraryViewMode;

  // 1. 渲染天數 Selector 頁籤
  const daySelector = document.getElementById("ws-days-selector");
  daySelector.innerHTML = "";
  
  const daysCount = Math.max(1, parseInt(trip.duration) || 1);
  activeItineraryDay = Math.min(Math.max(activeItineraryDay, 1), daysCount);
  for (let i = 1; i <= daysCount; i++) {
    const btn = document.createElement("button");
    btn.className = `day-selector-btn ${activeItineraryDay === i ? 'active' : ''}`;
    btn.innerText = `DAY ${i}`;
    btn.dataset.dayNum = String(i);
    btn.setAttribute("aria-pressed", String(activeItineraryDay === i));
    btn.onclick = () => selectWorkspaceItineraryDay(i);
    daySelector.appendChild(btn);
  }
  renderDesktopItineraryJump(daysCount);

  // 控制全景看板與單日視圖容器顯隱
  const overviewWrapper = document.getElementById("ws-overview-board-wrapper");
  if (overviewWrapper) {
    overviewWrapper.style.display = (currentView === "overview") ? "block" : "none";
  }

  if (currentView === "overview") {
    renderOverviewBoard(trip);
  }

  // 永遠根據 activeItineraryDay 渲染下方的單日時間軸
  renderSingleDayTimeline(trip, activeItineraryDay);
}

// 獨立單日時間軸渲染函數 (100% 同步 activeItineraryDay)
function schedulePlaceCandidates(trip) {
  return [...(trip.alternativeSpots?.sights || []), ...(trip.alternativeSpots?.restaurants || [])
    .map(spot=>({...spot,lookupName:spot.subtype})),
  ...(trip.itinerary?.days || []).flatMap(day=>day.items || [])];
}

function scheduleNavigationMarkup(trip, item) {
  const map = window.VoyageDailyTools?.scheduleNavigation(item, trip.location, schedulePlaceCandidates(trip));
  if (!map) return "";
  const original = window.VoyageMedia?.safeWebUrl(item.mapsUrl);
  return `<a href="${escapeHTML(map.url)}" target="_blank" rel="noopener noreferrer" class="ws-time-card-map-btn">
    ${map.provider === "NAVER" ? "開啟 NAVER 地圖" : "Google 路線"}</a>` +
    (original && original !== map.url
      ? `<a href="${escapeHTML(original)}" target="_blank" rel="noopener noreferrer" class="ws-time-card-map-btn">原地圖連結</a>` : "");
}

function renderSingleDayTimeline(trip, dayNum) {
  const iti = trip.itinerary;
  const timelineContainer = document.getElementById("ws-schedule-timeline");
  if (!timelineContainer) return;
  timelineContainer.innerHTML = "";

  if (!iti || !iti.days || iti.days.length === 0) {
    document.getElementById("ws-day-theme").innerText = "尚未匯入或規劃詳細行程";
    document.getElementById("ws-day-desc").innerText = "點擊右上方「新增日程項目」或「智慧匯入」直接載入助理行程規劃！";
    if (document.getElementById("ws-edit-day-summary-btn")) {
      document.getElementById("ws-edit-day-summary-btn").style.display = "none";
    }
    timelineContainer.innerHTML = `
      <div style="text-align:center; padding:3rem 0; color:var(--text-secondary);">
        <p>這趟旅程目前還沒有任何日程規劃喔。</p>
      </div>
    `;
    renderActiveRouteSummary(trip);
    renderAlternativeSpots();
    return;
  }

  const dayData = iti.days.find(d => d.dayNum === dayNum) || {
    dayNum: dayNum,
    date: `Day ${dayNum}`,
    theme: "自由行日程",
    desc: "",
    items: []
  };

  document.getElementById("ws-day-theme").innerText = `DAY ${dayData.dayNum}: ${escapeHTML(dayData.theme || '自由行日程')}`;
  document.getElementById("ws-day-desc").innerText = escapeHTML(dayData.desc || '無特定交通或住宿說明。');
  renderActiveRouteSummary(trip);
  if (document.getElementById("ws-edit-day-summary-btn")) {
    document.getElementById("ws-edit-day-summary-btn").style.display = "block";
  }

  const scheduleItems = dayData.items || [];
  if (scheduleItems.length === 0) {
    timelineContainer.innerHTML = `
      <div style="text-align:center; padding:2rem 0; color:var(--text-secondary); border: 1px dashed var(--border-color); border-radius:12px;">
        <p>本日尚無行程安排，點擊「新增日程項目」手動增加。</p>
      </div>
    `;
  } else {
    const typeIcons = { "flight": "✈️", "train": "🚆", "bike": "🏍️", "food": "🍜", "hotel": "🏨", "sight": "📷", "other": "📍" };
    const timeApi = window.VoyageItineraryTime;
    const conflicts = timeApi?.detectConflicts(scheduleItems) || [];
    const conflictItemIds = new Set(conflicts.flatMap(conflict => [conflict.previousId, conflict.currentId]));
    const conflictKey = getItineraryConflictKey(trip, dayData);
    if (conflicts.length && !dismissedItineraryConflictKeys.has(conflictKey)) {
      timelineContainer.innerHTML = `
        <div class="itinerary-time-conflict" role="status">
          <div>
            <strong>時間順序有衝突</strong>
            <span>${conflicts.length} 組行程沒有依開始時間排列。</span>
          </div>
          <div class="itinerary-time-conflict-actions">
            <button type="button" class="btn btn-primary" onclick="autoSortItineraryByTime(event)">自動調整順序</button>
            <button type="button" class="btn btn-secondary" onclick="keepItineraryTimeOrder(event)">保留原時間</button>
          </div>
        </div>
      `;
    }
    
    scheduleItems.forEach(item => {
      const icon = typeIcons[item.type] || "📍";
      const isHigh = item.highlight ? "highlight" : "";
      const hasTimeConflict = conflictItemIds.has(String(item.id || ""));
      const parsedTime = timeApi?.parseTimeRange(item.time) || parseScheduleTimeValue(item.time);
      const timeType = timeApi?.inferTimeType(item) || (parsedTime.start ? "estimated" : "unset");
      const timeTypeLabel = timeApi?.getTimeTypeLabel(timeType) || "預估";
      const itemEl = document.createElement("div");
      itemEl.className = `ws-time-item ${isHigh} ${hasTimeConflict ? "has-time-conflict" : ""}`.trim();
      itemEl.setAttribute("draggable", "true");
      itemEl.setAttribute("data-id", item.id);
      
      itemEl.addEventListener("dragstart", (e) => {
        e.dataTransfer.setData("text/plain", item.id);
        itemEl.classList.add("dragging");
      });
      
      itemEl.addEventListener("dragover", (e) => {
        e.preventDefault();
        const draggingEl = document.querySelector(".ws-time-item.dragging");
        if (!draggingEl || draggingEl === itemEl) return;
        const rect = itemEl.getBoundingClientRect();
        const midpoint = rect.top + rect.height / 2;
        if (e.clientY < midpoint) {
          itemEl.classList.add("drag-over-before");
          itemEl.classList.remove("drag-over-after");
        } else {
          itemEl.classList.add("drag-over-after");
          itemEl.classList.remove("drag-over-before");
        }
      });
      
      itemEl.addEventListener("dragleave", () => {
        itemEl.classList.remove("drag-over-before", "drag-over-after");
      });
      
      itemEl.addEventListener("dragend", () => {
        itemEl.classList.remove("dragging", "drag-over-before", "drag-over-after");
      });
      
      itemEl.addEventListener("drop", (e) => {
        e.preventDefault();
        itemEl.classList.remove("drag-over-before", "drag-over-after");
        const draggedId = e.dataTransfer.getData("text/plain");
        if (draggedId === item.id) return;
        
        const rect = itemEl.getBoundingClientRect();
        const midpoint = rect.top + rect.height / 2;
        const placeBefore = e.clientY < midpoint;
        
        reorderScheduleItems(draggedId, item.id, placeBefore);
      });

      let metaHtml = '';
      if (item.rating || item.hours) {
        metaHtml += `
          <div class="ws-time-card-meta-row">
            ${item.rating ? `<span>${escapeHTML(item.rating.startsWith('⭐') || item.rating.startsWith('⭐️') ? item.rating : '⭐ ' + item.rating)}</span>` : ''}
            ${item.hours ? `<span style="color: var(--text-secondary); font-weight: normal; display: inline-flex; align-items: center; gap: 0.25rem;">🕒 ${escapeHTML(item.hours)}</span>` : ''}
          </div>
        `;
      }
      if (item.address) {
        metaHtml += `
          <div class="ws-time-card-address" data-address="${escapeHTML(item.address)}" onclick="copyAddress(event, this.getAttribute('data-address'))" title="點擊複製地址">
            <span>📍 ${escapeHTML(item.address)}</span>
            <span class="ws-copy-badge">複製</span>
          </div>
        `;
      }
      metaHtml += scheduleNavigationMarkup(trip, item);

      itemEl.innerHTML = `
        <button type="button" class="ws-time-label ws-inline-time-trigger" onclick="openInlineScheduleTimeEditor(event, '${escapeHTML(item.id)}')" title="直接修改時間">
          <span>${escapeHTML(item.time || "未設定")}</span>
          <small>${escapeHTML(timeTypeLabel)}</small>
        </button>
        <div class="ws-time-dot"></div>
        <div class="ws-time-card">
          <div class="ws-time-card-header">
            <div class="ws-title-container" style="flex:1; min-width:0; padding-right:0.5rem;">
              <div class="ws-title-top-row" style="margin-bottom:0.35rem;">
                <button class="ws-title-copy-btn" data-title="${escapeHTML(item.title)}" onclick="copyTitle(event, this.getAttribute('data-title'))" title="複製標題">
                  <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                  <span>複製</span>
                </button>
              </div>
              <div class="ws-time-card-title">${icon} ${escapeHTML(item.title)}</div>
            </div>
            <div class="card-actions">
              <button class="btn-icon" onclick="openScheduleModal('${item.id}')" style="width:1.8rem; height:1.8rem; padding:0;" title="編輯">✏️</button>
              <button class="btn-icon" onclick="deleteScheduleItem('${item.id}')" style="width:1.8rem; height:1.8rem; padding:0;" title="刪除">🗑️</button>
            </div>
          </div>
          ${item.content ? `<div class="ws-time-card-desc">${escapeHTML(item.content)}</div>` : ''}
          ${metaHtml}
          <div class="inline-time-editor" hidden>
            <div class="inline-time-editor-fields">
              <label>時間性質
                <select class="form-select" data-inline-time-type onchange="syncInlineScheduleTimeType(this)">
                  <option value="estimated" ${timeType === "estimated" ? "selected" : ""}>預估</option>
                  <option value="fixed" ${timeType === "fixed" ? "selected" : ""}>固定</option>
                  <option value="unset" ${timeType === "unset" ? "selected" : ""}>未設定</option>
                </select>
              </label>
              <label>開始
                <input class="form-input" type="time" data-inline-time-start value="${escapeHTML(parsedTime.start)}" ${timeType === "unset" ? "disabled" : ""}>
              </label>
              <label>結束
                <input class="form-input" type="time" data-inline-time-end value="${escapeHTML(parsedTime.end)}" ${timeType === "unset" ? "disabled" : ""}>
              </label>
            </div>
            <div class="inline-time-editor-actions">
              <button type="button" class="btn btn-secondary" onclick="cancelInlineScheduleTimeEditor(event)">取消</button>
              <button type="button" class="btn btn-primary" onclick="saveInlineScheduleTime(event, '${escapeHTML(item.id)}')">儲存時間</button>
            </div>
          </div>
        </div>
      `;

      timelineContainer.appendChild(itemEl);
    });
  }

  renderAlternativeSpots();
}



function reorderScheduleItems(draggedId, targetId, placeBefore) {
  const trip = trips.find(t => t.id === activeTripId);
  if (!trip || !trip.itinerary) return;

  const dayData = trip.itinerary.days.find(d => d.dayNum === activeItineraryDay);
  if (!dayData) return;

  const draggedIndex = dayData.items.findIndex(i => i.id === draggedId);
  const targetIndex = dayData.items.findIndex(i => i.id === targetId);

  if (draggedIndex === -1 || targetIndex === -1) return;

  pushItineraryHistorySnapshot(trip);

  // 取出被拖曳的項目
  const [draggedItem] = dayData.items.splice(draggedIndex, 1);

  // 重新計算插入的位置
  let insertIndex = dayData.items.findIndex(i => i.id === targetId);
  if (!placeBefore) {
    insertIndex += 1;
  }

  // 插入到新位置
  dayData.items.splice(insertIndex, 0, draggedItem);

  // 儲存至 LocalStorage 並刷新
  persistTrips();
  renderWorkspaceItinerary();
  showToast("行程順序已調整！", "success");
}


// 渲染備案景點與餐廳
function renderAlternativeSpots() {
  const trip = trips.find(t => t.id === activeTripId);
  if (!trip) return;

  const alt = trip.alternativeSpots || { sights: [], restaurants: [] };
  
  // 渲染景點備案
  const sightsContainer = document.getElementById("ws-alt-sights-list");
  sightsContainer.innerHTML = "";
  if (alt.sights.length === 0) {
    sightsContainer.innerHTML = `<p style="text-align:center; padding:2rem; color:var(--text-secondary); font-size:0.85rem;">暫無備案景點，點擊上方按鈕新增。</p>`;
  } else {
    alt.sights.forEach(spot => {
      const card = document.createElement("div");
      card.className = "alt-card sight-border";
      card.innerHTML = `
        <div class="alt-card-header">
          <div style="flex:1; min-width:0;">
            <div style="margin-bottom:3px;">
              <button class="ws-title-copy-btn" data-title="${escapeHTML(spot.name)}" onclick="copyTitle(event, this.getAttribute('data-title'))" title="複製名稱">
                <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                <span>複製</span>
              </button>
            </div>
            <span class="alt-card-name">📍 ${escapeHTML(spot.name)}</span>
          </div>
          ${spot.subtype ? `<span class="alt-card-badge">${escapeHTML(spot.subtype)}</span>` : ""}
        </div>
        <div class="alt-card-meta">
          <div><span class="star-badge">${escapeHTML(spot.rating.startsWith('⭐') || spot.rating.startsWith('⭐️') ? spot.rating : '⭐ ' + spot.rating)}</span></div>
          ${spot.address ? `<div>🏠 地址：<span>${escapeHTML(spot.address)}</span></div>` : ''}
          ${spot.hours ? `<div>🕒 營業：<span>${escapeHTML(spot.hours)}</span></div>` : ''}
          ${spot.offDays && spot.offDays.length > 0 ? `<div style="color:var(--danger); font-weight:600;">❌ 公休：<span>${escapeHTML(spot.offDays.join('、'))}</span></div>` : ''}
          ${spot.price ? `<div>🎫 價格：<span>${escapeHTML(spot.price)}</span></div>` : ''}
        </div>
        <p class="alt-card-notes">${escapeHTML(spot.notes || '暫無備註')}</p>
        <div class="alt-card-actions">
          <a href="${spot.mapsUrl}" target="_blank" class="expense-map-link" style="font-size:0.8rem;">🗺️ 查看 Google 地圖</a>
          <div style="display:flex; gap:0.25rem;">
            <button class="btn btn-secondary" onclick="openAddToScheduleModal('${escapeHTML(spot.name)}', '${escapeHTML(spot.notes)}', 'sight')" style="font-size:0.75rem; padding:0.3rem 0.6rem;">➕ 加到行程</button>
            <button class="btn-icon" onclick="openAlternativeModal('sights', '${spot.id}')" style="width:1.8rem; height:1.8rem; padding:0;" title="編輯備案">✏️</button>
            <button class="btn-icon" onclick="deleteAlternative('${spot.id}', 'sights')" style="width:1.8rem; height:1.8rem; padding:0; color:var(--danger); border-color:transparent;" title="刪除">✕</button>
          </div>
        </div>
      `;
      sightsContainer.appendChild(card);
    });
  }

  // 渲染餐廳備案
  const restaurantsContainer = document.getElementById("ws-alt-restaurants-list");
  restaurantsContainer.innerHTML = "";
  if (alt.restaurants.length === 0) {
    restaurantsContainer.innerHTML = `<p style="text-align:center; padding:2rem; color:var(--text-secondary); font-size:0.85rem;">暫無備案餐廳，點擊上方按鈕新增。</p>`;
  } else {
    alt.restaurants.forEach(spot => {
      const card = document.createElement("div");
      card.className = "alt-card restaurant-border";
      card.innerHTML = `
        <div class="alt-card-header">
          <div style="flex:1; min-width:0;">
            <div style="margin-bottom:3px;">
              <button class="ws-title-copy-btn" data-title="${escapeHTML(spot.name)}" onclick="copyTitle(event, this.getAttribute('data-title'))" title="複製標題">
                <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                <span>複製</span>
              </button>
            </div>
            <span class="alt-card-name">🍜 ${escapeHTML(spot.name)}</span>
          </div>
          ${spot.subtype ? `<span class="alt-card-badge">${escapeHTML(spot.subtype)}</span>` : ""}
        </div>
        <div class="alt-card-meta">
          <div><span class="star-badge">${escapeHTML(spot.rating.startsWith('⭐') || spot.rating.startsWith('⭐️') ? spot.rating : '⭐ ' + spot.rating)}</span></div>
          ${spot.address ? `<div>🏠 地址：<span>${escapeHTML(spot.address)}</span></div>` : ''}
          ${spot.hours ? `<div>🕒 營業：<span>${escapeHTML(spot.hours)}</span></div>` : ''}
          ${spot.offDays && spot.offDays.length > 0 ? `<div style="color:var(--danger); font-weight:600;">❌ 公休：<span>${escapeHTML(spot.offDays.join('、'))}</span></div>` : ''}
          ${spot.price ? `<div>💰 價額：<span>${escapeHTML(spot.price)}</span></div>` : ''}
        </div>
        <p class="alt-card-notes">${escapeHTML(spot.notes || '暫無備註')}</p>
        <div class="alt-card-actions">
          <a href="${spot.mapsUrl}" target="_blank" class="expense-map-link" style="font-size:0.8rem;">🗺️ 查看 Google 地圖</a>
          <div style="display:flex; gap:0.25rem;">
            <button class="btn btn-secondary" onclick="openAddToScheduleModal('${escapeHTML(spot.name)}', '${escapeHTML(spot.notes)}', 'food')" style="font-size:0.75rem; padding:0.3rem 0.6rem;">➕ 加到行程</button>
            <button class="btn-icon" onclick="openAlternativeModal('restaurants', '${spot.id}')" style="width:1.8rem; height:1.8rem; padding:0;" title="編輯備案">✏️</button>
            <button class="btn-icon" onclick="deleteAlternative('${spot.id}', 'restaurants')" style="width:1.8rem; height:1.8rem; padding:0; color:var(--danger); border-color:transparent;" title="刪除">✕</button>
          </div>
        </div>
      `;
      restaurantsContainer.appendChild(card);
    });
  }
}

// 備案庫切換 Sight / Restaurant
function switchAltTab(altTabName) {
  activeAlternativeTab = altTabName;
  document.querySelectorAll("[data-alt-tab]").forEach(btn => {
    if (btn.getAttribute("data-alt-tab") === altTabName) {
      btn.classList.add("active");
    } else {
      btn.classList.remove("active");
    }
  });

  document.querySelectorAll(".alt-content-panel").forEach(panel => {
    panel.classList.remove("active");
  });
  document.getElementById(`alt-panel-${altTabName}`).classList.add("active");
}

// 行程日程 CRUD Modals
function openScheduleModal(itemId = null) {
  const modal = document.getElementById("schedule-modal");
  const form = document.getElementById("sche-form");
  const title = document.getElementById("sche-modal-title");
  
  form.reset();
  document.getElementById("sche-id").value = "";
  document.getElementById("sche-day-num").value = activeItineraryDay;
  setScheduleTimeControls("");
  ensureScheduleHoursControls();

  if (itemId) {
    title.innerText = "修改日程行程項目";
    const trip = trips.find(t => t.id === activeTripId);
    let foundItem = null;
    if (trip && trip.itinerary) {
      trip.itinerary.days.forEach(d => {
        const item = d.items.find(i => i.id === itemId);
        if (item) foundItem = item;
      });
    }

    if (foundItem) {
      document.getElementById("sche-id").value = foundItem.id;
      setScheduleTimeControls(foundItem.time, foundItem.timeType);
      document.getElementById("s-title").value = foundItem.title;
      document.getElementById("s-type").value = foundItem.type;
      document.getElementById("s-content").value = foundItem.content;
      document.getElementById("s-highlight").checked = !!foundItem.highlight;
      document.getElementById("s-maps-url").value = foundItem.mapsUrl || "";
      document.getElementById("s-address").value = foundItem.address || "";
      document.getElementById("s-rating").value = matchRatingSelectValue(foundItem.rating);
      document.getElementById("s-hours").value = foundItem.hours || "";
    }
  } else {
    title.innerText = `新增 DAY ${activeItineraryDay} 行程項目`;
    setScheduleTimeControls("09:00 - 10:00");
    document.getElementById("s-maps-url").value = "";
    document.getElementById("s-address").value = "";
    document.getElementById("s-rating").value = "";
    document.getElementById("s-hours").value = "";
    document.querySelectorAll('input[name="s-offdays"]').forEach(c => c.checked = false);
  }

  modal.classList.add("active");
}

function closeScheduleModal() {
  document.getElementById("schedule-modal").classList.remove("active");
}

function handleScheduleSubmit(e) {
  e.preventDefault();
  const trip = trips.find(t => t.id === activeTripId);
  if (!trip) return;

  const id = document.getElementById("sche-id").value;
  const dayNum = parseInt(document.getElementById("sche-day-num").value) || activeItineraryDay;
  const time = buildScheduleTimeValue();
  if (time === "__invalid_range__") {
    showToast("結束時間要晚於開始時間。", "error");
    return;
  }
  const selectedTimeType = document.getElementById("s-time-type")?.value || "estimated";
  if (selectedTimeType !== "unset" && !time) {
    showToast("請選擇開始時間，或改成「未設定時間」。", "error");
    return;
  }
  const title = document.getElementById("s-title").value.trim();
  const type = document.getElementById("s-type").value;
  const content = document.getElementById("s-content").value.trim();
  const highlight = document.getElementById("s-highlight").checked;
  const mapsUrl = document.getElementById("s-maps-url").value.trim();
  const address = document.getElementById("s-address").value.trim() ||
    window.VoyageDailyTools?.findScheduleAddress({title}, schedulePlaceCandidates(trip)) || "";
  const rating = document.getElementById("s-rating").value.trim();
  const hours = document.getElementById("s-hours").value.trim();
  const timeType = window.VoyageItineraryTime?.normalizeTimeType(
    selectedTimeType,
    time
  ) || (time ? "estimated" : "unset");

  pushItineraryHistorySnapshot(trip, { activeDay: dayNum });

  if (!trip.itinerary) {
    // 初始化空行程
    trip.itinerary = {
      title: trip.title,
      dates: trip.dateRange || trip.date,
      subInfo: `旅伴: ${trip.companion}`,
      days: []
    };
  }

  // 確保天數資料夾存在
  let dayData = trip.itinerary.days.find(d => d.dayNum === dayNum);
  if (!dayData) {
    dayData = { dayNum: dayNum, date: `Day ${dayNum}`, theme: "自由行程", desc: "", items: [] };
    trip.itinerary.days.push(dayData);
  }

  if (id) {
    // 編輯
    const idx = dayData.items.findIndex(item => item.id === id);
    if (idx !== -1) {
      dayData.items[idx] = { id, time, timeType, title, type, content, highlight, mapsUrl, address, rating, hours };
    }
    showToast("行程項目已成功修改！", "success");
  } else {
    // 新增
    const newItem = {
      id: "sche-" + Date.now(),
      time, timeType, title, type, content, highlight, mapsUrl, address, rating, hours
    };
    dayData.items.push(newItem);
    showToast("已成功新增行程日程！", "success");
  }

  persistTrips();
  closeScheduleModal();
  renderWorkspaceItinerary();
}

window.deleteScheduleItem = function(itemId) {
  if (confirm("確認要刪除這筆詳細日程項目嗎？")) {
    const trip = trips.find(t => t.id === activeTripId);
    if (trip && trip.itinerary) {
      pushItineraryHistorySnapshot(trip);
      trip.itinerary.days.forEach(d => {
        d.items = d.items.filter(item => item.id !== itemId);
      });
      persistTrips();
      renderWorkspaceItinerary();
      showToast("已刪除該日程", "info");
    }
  }
};

function handleClearItinerary() {
  if (confirm("您確定要完全清空這趟旅程的詳細行程表嗎？（此動作不會刪除備案庫）")) {
    const trip = trips.find(t => t.id === activeTripId);
    if (trip) {
      pushItineraryHistorySnapshot(trip);
      trip.itinerary = null;
      trip.routePlans = [];
      persistTrips();
      renderWorkspaceItinerary();
      showToast("詳細行程已清空", "info");
    }
  }
}

const ROUTE_MODE_LABELS = {
  auto: "自動判斷",
  driving: "開車",
  "two-wheeler": "機車 / 重機",
  transit: "大眾運輸",
  walking: "步行",
  bicycling: "單車"
};

function populateRouteImportDayOptions() {
  const trip = trips.find(t => t.id === activeTripId);
  const select = document.getElementById("route-import-day");
  if (!trip || !select) return;

  const daysCount = parseInt(trip.duration) || 1;
  select.innerHTML = "";
  for (let i = 1; i <= daysCount; i++) {
    select.appendChild(new Option(`DAY ${i}`, String(i)));
  }
  select.value = String(activeItineraryDay || 1);
}

function openRouteImportModal() {
  populateRouteImportDayOptions();
  document.getElementById("route-import-input").value = "";
  document.getElementById("route-import-mode").value = "auto";
  document.getElementById("route-import-notes").value = "";
  document.getElementById("route-import-modal").classList.add("active");
}

function closeRouteImportModal() {
  document.getElementById("route-import-modal").classList.remove("active");
}

function inferRouteModeFromGoogleUrl(url) {
  const lower = String(url || "").toLowerCase();
  const explicitMode = lower.match(/[?&]travelmode=([^&]+)/);
  if (explicitMode && ROUTE_MODE_LABELS[explicitMode[1]]) {
    return explicitMode[1];
  }
  if (lower.includes("!3e0")) return "driving";
  return "auto";
}

function formatRouteModeLabel(mode) {
  return ROUTE_MODE_LABELS[mode] || ROUTE_MODE_LABELS.auto;
}

function cleanRouteStopLabel(rawStop) {
  const decoded = decodeURIComponent(String(rawStop || "").replace(/\+/g, " ")).trim();
  if (!decoded) return "";

  let label = decoded.replace(/\s+/g, " ");
  const cityMarkers = ["臺北市", "台北市", "新北市", "桃園市", "新竹市", "新竹縣", "苗栗縣", "臺中市", "台中市", "彰化縣", "南投縣", "雲林縣", "嘉義市", "嘉義縣", "臺南市", "台南市", "高雄市", "屏東縣", "宜蘭縣", "花蓮縣", "臺東縣", "台東縣"];
  const markerIndex = cityMarkers
    .map(marker => label.indexOf(marker))
    .filter(index => index > 3)
    .sort((a, b) => a - b)[0];

  if (typeof markerIndex === "number") {
    label = label.slice(0, markerIndex).trim();
  }

  label = label.replace(/\s*\d{3,5}$/, "").trim();
  return label || decoded;
}

function parseGoogleDirectionsStops(url) {
  if (!url.includes("/maps/dir/")) return [];

  let routePart = decodeURIComponent(url);
  routePart = routePart.split("/maps/dir/")[1] || "";
  routePart = routePart.split("/@")[0];
  routePart = routePart.split("/data=")[0];
  routePart = routePart.split("?")[0];

  return routePart
    .split("/")
    .map(stop => stop.trim())
    .filter(Boolean)
    .map((stop, index) => ({
      order: index + 1,
      raw: decodeURIComponent(stop),
      name: cleanRouteStopLabel(stop)
    }))
    .filter(stop => stop.name);
}

function parseManualRouteStopList(input) {
  return String(input || "")
    .split(/\r?\n/)
    .map(line => line.replace(/^[\-\d\.\)\s]+/, "").trim())
    .filter(Boolean)
    .map((line, index) => ({
      order: index + 1,
      raw: line,
      name: line
    }));
}

function inferRouteStopType(stopName) {
  const text = String(stopName || "").toLowerCase();
  if (text.includes("飯店") || text.includes("旅館") || text.includes("民宿") || text.includes("hotel")) return "hotel";
  if (text.includes("漢堡") || text.includes("餐") || text.includes("咖啡") || text.includes("甜點") || text.includes("燒肉") || text.includes("夜市")) return "food";
  if (text.includes("車站") || text.includes("捷運") || text.includes("高鐵") || text.includes("火車")) return "train";
  if (text.includes("機場")) return "flight";
  return "sight";
}

function getRoutePlanForActiveDay(trip) {
  if (!trip) return null;
  const plans = ensureRoutePlansState(trip);
  return plans.find(plan => plan.dayNum === activeItineraryDay) || null;
}

function renderActiveRouteSummary(trip) {
  const summaryBox = document.getElementById("ws-route-summary");
  const titleEl = document.getElementById("ws-route-summary-title");
  const metaEl = document.getElementById("ws-route-summary-meta");
  const linkEl = document.getElementById("ws-route-summary-link");
  const chipsEl = document.getElementById("ws-route-stop-chip-list");
  if (!summaryBox || !titleEl || !metaEl || !linkEl || !chipsEl) return;

  const routePlan = getRoutePlanForActiveDay(trip);
  if (!routePlan) {
    summaryBox.style.display = "none";
    chipsEl.innerHTML = "";
    return;
  }

  summaryBox.style.display = "block";
  titleEl.innerText = routePlan.summaryTitle || "Google 路線摘要";
  metaEl.innerText = `共 ${routePlan.stops.length} 站 · ${formatRouteModeLabel(routePlan.mode)}${routePlan.notes ? ` · ${routePlan.notes}` : ""}`;
  linkEl.style.display = routePlan.sourceUrl ? "inline-flex" : "none";
  if (routePlan.sourceUrl) linkEl.href = routePlan.sourceUrl;

  chipsEl.innerHTML = routePlan.stops.map(stop => `
    <span class="route-stop-chip">
      <span class="route-stop-chip-index">${stop.order}</span>
      <span>${escapeHTML(stop.name)}</span>
    </span>
  `).join("");
}

function handleUndoItineraryStep() {
  const trip = trips.find(t => t.id === activeTripId);
  if (!trip) return;

  const history = Array.isArray(itineraryHistoryByTrip[trip.id]) ? itineraryHistoryByTrip[trip.id] : [];
  if (history.length === 0) {
    showToast("目前沒有可回復的上一步。", "info");
    refreshItineraryUndoButton();
    return;
  }

  const previousState = history.pop();
  itineraryHistoryByTrip[trip.id] = history;

  trip.itinerary = cloneSerializable(previousState.itinerary || null);
  trip.alternativeSpots = cloneSerializable(previousState.alternativeSpots || { sights: [], restaurants: [] });
  trip.routePlans = cloneSerializable(previousState.routePlans || []);
  activeItineraryDay = previousState.activeDay || 1;

  if (mapsUrl || address || rating || hours) {
    rememberKnownPlace({
      name: type === "food" ? (inferRestaurantThemeFromPlaceName(title) || "美食清單") : title,
      subtype: type === "food" ? title : "",
      mapsUrl,
      address,
      rating,
      hours,
      notes: content
    }, type === "food" ? "restaurants" : "sights");
  }

  persistTrips();
  persistItineraryHistory();
  renderWorkspaceItinerary();
  showToast("已回到上一步。", "success");
}

// 備案庫 CRUD
function openAlternativeModal(typeGroup, spotId = null) {
  const modal = document.getElementById("alternative-modal");
  const form = document.getElementById("alt-form");
  const title = document.getElementById("alt-modal-title");

  form.reset();
  document.getElementById("alt-id").value = "";
  document.getElementById("alt-type-group").value = typeGroup;
  document.querySelectorAll('input[name="a-offdays"]').forEach(c => c.checked = false);

  syncAlternativeFieldCopy(typeGroup);
  ensureAlternativeHoursControls();
  syncAlternativeHoursBuilderMode();

  if (spotId) {
    title.innerText = typeGroup === "sights" ? "修改景點備案卡片" : "修改餐廳推薦備案卡片";
    const trip = trips.find(t => t.id === activeTripId);
    if (trip && trip.alternativeSpots) {
      const list = trip.alternativeSpots[typeGroup] || [];
      const spot = list.find(s => s.id === spotId);
      if (spot) {
        document.getElementById("alt-id").value = spot.id;
        document.getElementById("a-name").value = spot.name || "";
        document.getElementById("a-subtype").value = spot.subtype || "";
        document.getElementById("a-mapsurl").value = spot.mapsUrl || "";
        document.getElementById("a-address").value = spot.address || "";
        document.getElementById("a-rating").value = matchRatingSelectValue(spot.rating);
        document.getElementById("a-hours").value = spot.hours || "";
        document.getElementById("a-notes").value = spot.notes || "";
        if (spot.price && document.getElementById("a-price")) {
          document.getElementById("a-price").value = spot.price;
        }
        if (spot.offDays && Array.isArray(spot.offDays)) {
          spot.offDays.forEach(day => {
            const chk = document.querySelector(`input[name="a-offdays"][value="${day}"]`);
            if (chk) chk.checked = true;
          });
        }
      }
    }
  } else {
    title.innerText = typeGroup === "sights" ? "新增景點備案庫卡片" : "新增餐廳推薦備案卡片";
  }

  modal.classList.add("active");
}

window.openAltSpotModal = function(spotId, typeGroup) {
  openAlternativeModal(typeGroup, spotId);
};

function syncAlternativeFieldCopy(typeGroup) {
  const nameLabel = document.getElementById("a-name-label");
  const nameInput = document.getElementById("a-name");
  const subtypeInput = document.getElementById("a-subtype");
  const offdaysGroup = document.getElementById("a-offdays-group");
  if (!nameLabel || !nameInput || !subtypeInput) return;

  subtypeInput.value = "";

  if (typeGroup === "restaurants") {
    nameLabel.innerText = "餐廳名稱 *";
    nameInput.placeholder = "例如：太陽牌冰品、阿明豬心";
    if (offdaysGroup) offdaysGroup.style.display = "flex";
    return;
  }

  nameLabel.innerText = "備案景點名稱 *";
  nameInput.placeholder = "例如：茶田35號、二延平步道";
  if (offdaysGroup) offdaysGroup.style.display = "none";
}

function closeAlternativeModal() {
  document.getElementById("alternative-modal").classList.remove("active");
}

function handleAlternativeSubmit(e) {
  e.preventDefault();
  const trip = trips.find(t => t.id === activeTripId);
  if (!trip) return;

  const typeGroup = document.getElementById("alt-type-group").value;
  const name = document.getElementById("a-name").value.trim();
  const rating = document.getElementById("a-rating").value.trim();
  const mapsUrl = document.getElementById("a-mapsurl").value.trim();
  const address = document.getElementById("a-address").value.trim();
  const hours = document.getElementById("a-hours").value.trim();
  const price = document.getElementById("a-price").value.trim();
  const notes = document.getElementById("a-notes").value.trim();

  // 取得勾選的公休日
  const offDays = [];
  if (typeGroup === "restaurants") {
    document.querySelectorAll('input[name="a-offdays"]:checked').forEach(cb => {
      offDays.push(cb.value);
    });
  }

  if (!trip.alternativeSpots) {
    trip.alternativeSpots = { sights: [], restaurants: [] };
  }

  const altId = document.getElementById("alt-id").value;
  const list = trip.alternativeSpots[typeGroup] || [];

  if (altId) {
    const spot = list.find(s => s.id === altId);
    if (spot) {
      spot.name = name;
      spot.rating = rating;
      spot.mapsUrl = mapsUrl;
      spot.address = address;
      spot.hours = hours;
      spot.price = price;
      spot.notes = notes;
      spot.offDays = offDays;
      rememberKnownPlace(spot, typeGroup);
      showToast(`已更新 ${name} 的備案資料！`, "success");
    }
  } else {
    const newItem = {
      id: "alt-" + Date.now(),
      name,
      subtype: "",
      rating,
      mapsUrl,
      address,
      hours,
      price,
      notes,
      offDays
    };
    list.push(newItem);
    rememberKnownPlace(newItem, typeGroup);
    showToast(`已成功將 ${name} 加入備案庫！`, "success");
  }

  persistTrips();
  closeAlternativeModal();
  renderAlternativeSpots();
}

window.deleteAlternative = function(id, typeGroup) {
  if (confirm("確認要刪除這筆備案推薦卡片嗎？")) {
    const trip = trips.find(t => t.id === activeTripId);
    if (trip && trip.alternativeSpots && trip.alternativeSpots[typeGroup]) {
      trip.alternativeSpots[typeGroup] = trip.alternativeSpots[typeGroup].filter(item => item.id !== id);
      persistTrips();
      renderAlternativeSpots();
      showToast("備案已移除", "info");
    }
  }
};

window.openAddToScheduleModal = function(name, notes, type) {
  const modal = document.getElementById("add-to-schedule-modal");
  const trip = trips.find(t => t.id === activeTripId);
  if (!trip) return;

  document.getElementById("add-to-sche-name").value = name;
  document.getElementById("add-to-sche-notes").value = notes;
  document.getElementById("add-to-sche-type").value = type;

  // 載入天數選擇下拉選單
  const select = document.getElementById("ats-day");
  select.innerHTML = "";
  const daysCount = parseInt(trip.duration) || 1;
  for (let i = 1; i <= daysCount; i++) {
    const opt = document.createElement("option");
    opt.value = i;
    opt.innerText = `DAY ${i}`;
    select.appendChild(opt);
  }

  document.getElementById("ats-time").value = "12:00"; // 預設時間

  modal.classList.add("active");
};

function handleAddToScheduleSubmit(e) {
  e.preventDefault();
  const trip = trips.find(t => t.id === activeTripId);
  if (!trip) return;

  const name = document.getElementById("add-to-sche-name").value;
  const notes = document.getElementById("add-to-sche-notes").value;
  const type = document.getElementById("add-to-sche-type").value;
  
  const dayNum = parseInt(document.getElementById("ats-day").value) || 1;
  const time = document.getElementById("ats-time").value.trim();

  pushItineraryHistorySnapshot(trip, { activeDay: dayNum });

  if (!trip.itinerary) {
    trip.itinerary = { title: trip.title, dates: trip.dateRange || trip.date, subInfo: "", days: [] };
  }

  let dayData = trip.itinerary.days.find(d => d.dayNum === dayNum);
  if (!dayData) {
    dayData = { dayNum: dayNum, date: `Day ${dayNum}`, theme: "自選行程", desc: "", items: [] };
    trip.itinerary.days.push(dayData);
  }

  // 從備案庫中查找匹配的景點/餐廳以取得地圖連結、地址與評分
  const alt = trip.alternativeSpots || { sights: [], restaurants: [] };
  const allSpots = [...alt.sights, ...alt.restaurants];
  const matchedSpot = allSpots.find(s => s.name === name);
  const mapsUrl = matchedSpot ? (matchedSpot.mapsUrl || "") : "";
  const address = matchedSpot ? (matchedSpot.address || "") : "";
  const rating = matchedSpot ? (matchedSpot.rating || "") : "";
  const hours = matchedSpot ? (matchedSpot.hours || "") : "";

  const newItem = {
    id: "sche-" + Date.now(),
    time: time,
    title: name,
    type: type,
    content: notes || "由備案推薦加到今日詳細行程規劃。",
    highlight: false,
    mapsUrl: mapsUrl,
    address: address,
    rating: rating,
    hours: hours
  };

  dayData.items.push(newItem);
  persistTrips();
  document.getElementById("add-to-schedule-modal").classList.remove("active");
  
  // 切換到對應天數並重新渲染
  activeItineraryDay = dayNum;
  renderWorkspaceItinerary();
  showToast(`已成功將「${name}」排入 Day ${dayNum} 行程中！`, "success");
}

// 智慧匯入行程邏輯
function handleItineraryImport() {
  if (!canEditActiveTrip()) return;
  const jsonText = document.getElementById("importer-json-textarea").value.trim();
  if (!jsonText) {
    showToast("請填寫 JSON 資料！", "error");
    return;
  }

  try {
    const data = JSON.parse(jsonText);
    const trip = trips.find(t => t.id === activeTripId);
    if (!trip) return;
    pushItineraryHistorySnapshot(trip);

    // A. 智慧適配器：繁體中文大語言模型輸出格式 (如使用者所貼格式)
    if (data["行程名稱"] || data["每日詳細行程"] || data["沿途推薦景點備案庫_供自由挑選加點"]) {
      const converted = {
        title: (data["行程名稱"] || "我的旅行計畫").replace(/\[cite:\s*\d+\]/g, ""),
        dates: (data["旅遊日期"] || "").replace(/\[cite:\s*\d+\]/g, ""),
        subInfo: `旅伴: ${(data["人數成員"] || "朋友").replace(/\[cite:\s*\d+\]/g, "")} | 住宿: ${data["每日詳細行程"] && data["每日詳細行程"][0] ? (data["每日詳細行程"][0]["今日住宿"] || "未定").replace(/\[cite:\s*\d+\]/g, "") : "未定"}`,
        stats: [
          { label: "旅伴人員", value: (data["人數成員"] || "朋友").replace(/\[cite:\s*\d+\]/g, "") },
          { label: "行李戰略", value: data["行李戰略說明"] ? data["行李戰略說明"].replace(/\[cite:\s*\d+\]/g, "").substring(0, 30) + "..." : "無" }
        ],
        days: (data["每日詳細行程"] || []).map(day => {
          let dayNum = 1;
          const dayStr = String(day["天數"] || day.day || "1");
          const matchNum = dayStr.match(/\d+/);
          if (matchNum) {
            dayNum = parseInt(matchNum[0]);
          }

          return {
            dayNum: dayNum,
            date: (day["日期"] || dayStr).replace(/\[cite:\s*\d+\]/g, ""),
            theme: (day["行程亮點"] || "").replace(/\[cite:\s*\d+\]/g, ""),
            desc: `住宿: ${(day["今日住宿"] || "未定").replace(/\[cite:\s*\d+\]/g, "")} | 交通: ${(day["今日交通方式"] || "自駕").replace(/\[cite:\s*\d+\]/g, "")}`,
            items: (day["當日時間軸"] || []).map(item => {
              const title = (item["項目"] || item.title || "").replace(/\[cite:\s*\d+\]/g, "");
              const content = (item["詳細說明"] || item.content || "").replace(/\[cite:\s*\d+\]/g, "");
              let mapsUrl = (item["GOOGLE地圖搜尋連結"] || item.google_maps || item.mapsUrl || "").replace(/\[cite:\s*\d+\]/g, "");
              let address = (item["地點"] || "").replace(/\[cite:\s*\d+\]/g, "");
              let type = "sight";

              // 關鍵字推算類別
              const textForType = `${title} ${content}`.toLowerCase();
              if (textForType.includes("機場") || textForType.includes("航班") || textForType.includes("降落") || textForType.includes("登機") || textForType.includes("ngo")) type = "flight";
              else if (textForType.includes("火車") || textForType.includes("名鐵") || textForType.includes("電車") || textForType.includes("鐵路") || textForType.includes("特急") || textForType.includes("近鐵")) type = "train";
              else if (textForType.includes("重機") || textForType.includes("自駕") || textForType.includes("租車") || textForType.includes("車行") || textForType.includes("騎行") || textForType.includes("騎車") || textForType.includes("騎士") || textForType.includes("rental")) type = "bike";
              else if (textForType.includes("午餐") || textForType.includes("晚餐") || textForType.includes("美食") || textForType.includes("料理") || textForType.includes("拉麵") || textForType.includes("吃") || textForType.includes("餐") || textForType.includes("料亭") || textForType.includes("壽喜燒")) type = "food";
              else if (textForType.includes("飯店") || textForType.includes("旅館") || textForType.includes("住宿") || textForType.includes("酒店") || textForType.includes("入住") || textForType.includes("民宿")) type = "hotel";

              // 智慧自動填充地址、評分與營業時間
              const alt = trip.alternativeSpots || { sights: [], restaurants: [] };
              const allSpots = [...alt.sights, ...alt.restaurants];
              const resolved = autoFillImportedItem({ mapsUrl }, title, type, trip.location, allSpots);

              return {
                id: "sche-" + Math.random(),
                time: item["時間"] || item.time || "09:00",
                title: title,
                content: content,
                type: type,
                highlight: textForType.includes("重要") || textForType.includes("極致") || textForType.includes("大餐") || textForType.includes("朝聖") || textForType.includes("天花板") || textForType.includes("狂飆"),
                mapsUrl: mapsUrl || resolved.mapsUrl,
                address: address || resolved.address,
                rating: resolved.rating,
                hours: resolved.hours
              };
            })
          };
        })
      };

      trip.itinerary = converted;

      // 智慧匯入備案庫
      const altSpotsPool = data["沿途推薦景點備案庫_供自由挑選加點"] || data.alternative_spots || [];
      if (altSpotsPool.length > 0) {
        if (!trip.alternativeSpots) trip.alternativeSpots = { sights: [], restaurants: [] };
        altSpotsPool.forEach(spot => {
          const name = (spot["景點名稱"] || spot.name || "").replace(/\[cite:\s*\d+\]/g, "");
          const desc = (spot["特點說明"] || spot.notes || "").replace(/\[cite:\s*\d+\]/g, "");
          const area = (spot["區域位置"] || "").replace(/\[cite:\s*\d+\]/g, "");
          const indexStr = spot["推薦指數"] || "★★★★☆";
          const ratingVal = `⭐️ ${(indexStr.split("★").length - 1).toFixed(1)} (推薦)`;
          
          const isRest = name.includes("餐廳") || name.includes("食") || name.includes("和牛") || name.includes("大餐") || name.includes("酒") || desc.includes("吃") || desc.includes("料理");
          const grp = isRest ? "restaurants" : "sights";

          // 利用真實資料庫補齊地址與營業時間
          const resolved = autoFillImportedItem({ name }, name, isRest ? "food" : "sight", trip.location, []);

          trip.alternativeSpots[grp].push({
            id: "alt-" + Math.random(),
            name: name,
            subtype: area || (isRest ? "美食餐廳" : "推薦景點"),
            rating: resolved.rating || ratingVal,
            mapsUrl: (spot["GOOGLE地圖搜尋連結"] || spot.mapsUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name)}`).replace(/\[cite:\s*\d+\]/g, ""),
            address: resolved.address || "",
            hours: resolved.hours || "依現場為準",
            price: isRest ? "人均消費另計" : "門票/費用另計",
            notes: desc
          });
        });
      }

      persistTrips();
      document.getElementById("itinerary-importer-modal").classList.remove("active");
      activeItineraryDay = 1;
      renderWorkspaceItinerary();
      showToast("智慧識別中文 AI 行程與備案匯入成功！", "success");
      return;
    }

    // B. 原有智慧適配器：判斷是否為 trip_overview / itinerary 雙層結構
    if (data.trip_overview && data.itinerary) {
      const converted = {
        title: data.trip_overview.title.replace(/\[cite:\s*\d+\]/g, ""),
        dates: data.trip_overview.date_range.replace(/\[cite:\s*\d+\]/g, ""),
        subInfo: `旅伴: ${data.trip_overview.travelers.replace(/\[cite:\s*\d+\]/g, "")} | 租借/交通: ${data.trip_overview.moto_rental_shop ? data.trip_overview.moto_rental_shop.replace(/\[cite:\s*\d+\]/g, "") : '自駕'}`,
        stats: [
          { label: "此行同伴", value: data.trip_overview.travelers.replace(/\[cite:\s*\d+\]/g, "") },
          { label: "行李限制", value: data.trip_overview.luggage_allowance ? data.trip_overview.luggage_allowance.replace(/\[cite:\s*\d+\]/g, "") : '無限制' }
        ],
        days: data.itinerary.map(day => {
          return {
            dayNum: parseInt(day.day) || 1,
            date: day.date.replace(/\[cite:\s*\d+\]/g, ""),
            theme: day.theme.replace(/\[cite:\s*\d+\]/g, ""),
            desc: `住宿: ${day.accommodation ? day.accommodation.replace(/\[cite:\s*\d+\]/g, "") : '未定'} | 交通: ${day.transportation ? day.transportation.replace(/\[cite:\s*\d+\]/g, "") : '自駕'}`,
            items: (day.daily_schedule || []).map(item => {
              const actText = item.activity.replace(/\[cite:\s*\d+\]/g, "");
              let title = actText;
              let content = actText;
              let type = "sight";

              // 關鍵字推算 icon
              if (actText.includes("機場") || actText.includes("降落") || actText.includes("入境") || actText.includes("托運")) type = "flight";
              else if (actText.includes("火車") || actText.includes("名鐵") || actText.includes("電車") || actText.includes("特急") || actText.includes("林鐵") || actText.includes("搭乘")) type = "train";
              else if (actText.includes("重機") || actText.includes("自駕") || actText.includes("租車") || actText.includes("騎士") || actText.includes("騎車") || actText.includes("開車")) type = "bike";
              else if (actText.includes("烏龍麵") || actText.includes("午餐") || actText.includes("晚餐") || actText.includes("美食") || actText.includes("餐廳") || actText.includes("吃") || actText.includes("飯")) type = "food";
              else if (actText.includes("飯店") || actText.includes("旅館") || actText.includes("入住") || actText.includes("住宿") || actText.includes("賓館") || actText.includes("民宿")) type = "hotel";

              // 拆分標題與本文 (如果有冒號或箭頭)
              const splits = ["：", "➔", "➡️", "=>"];
              for (let s of splits) {
                if (actText.includes(s)) {
                  const parts = actText.split(s);
                  title = parts[0].trim();
                  content = parts.slice(1).join(s).trim();
                  break;
                }
              }

              if (title === content && actText.length > 22) {
                title = actText.substring(0, 16) + "...";
              }

              const highlight = actText.includes("重要") || actText.includes("日出") || actText.includes("極致") || actText.includes("朝聖") || actText.includes("百老名店");

              // 智慧自動填充與對應備案/Mock 資料
              const alt = trip.alternativeSpots || { sights: [], restaurants: [] };
              const allSpots = [...alt.sights, ...alt.restaurants];
              const resolved = autoFillImportedItem(item, title, type, trip.location, allSpots);

              return {
                id: "sche-" + Math.random(),
                time: item.time,
                title: title,
                content: content,
                type: type,
                highlight: highlight,
                mapsUrl: resolved.mapsUrl,
                address: resolved.address,
                rating: resolved.rating,
                hours: resolved.hours
              };
            })
          };
        })
      };

      trip.itinerary = converted;
      
      // 自動同步備案
      if (data.alternative_spots_pool) {
        if (!trip.alternativeSpots) trip.alternativeSpots = { sights: [], restaurants: [] };
        if (data.alternative_spots_pool.spots) {
          data.alternative_spots_pool.spots.forEach(spot => {
            const isRest = spot.type.includes("餐廳") || spot.type.includes("美食") || spot.type.includes("吃");
            const grp = isRest ? "restaurants" : "sights";
            trip.alternativeSpots[grp].push({
              id: "alt-" + Math.random(),
              name: spot.name,
              subtype: spot.type,
              rating: "⭐️ 4.5",
              mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(spot.name)}`,
              address: "",
              hours: "依現場為準",
              price: "門票/費用另計",
              notes: spot.features
            });
          });
        }
      }

      persistTrips();
      document.getElementById("itinerary-importer-modal").classList.remove("active");
      activeItineraryDay = 1;
      renderWorkspaceItinerary();
      showToast("智慧適配 Itinerary 匯入成功！", "success");
      return;
    }

    // C. 原有標準格式
    if (!data.title || !data.days) {
      throw new Error("格式無效");
    }

    // 遍歷原有格式的天數和項目，進行補齊或智慧填充地圖、地址、評分與營業時間
    const alt = trip.alternativeSpots || { sights: [], restaurants: [] };
    const allSpots = [...alt.sights, ...alt.restaurants];
    data.days.forEach(day => {
      if (day.items) {
        day.items.forEach(item => {
          const resolved = autoFillImportedItem(item, item.title, item.type, trip.location, allSpots);
          if (!item.mapsUrl) item.mapsUrl = resolved.mapsUrl;
          if (!item.address) item.address = resolved.address;
          if (!item.rating) item.rating = resolved.rating;
          if (!item.hours) item.hours = resolved.hours;
        });
      }
    });

    trip.itinerary = data;
    persistTrips();
    document.getElementById("itinerary-importer-modal").classList.remove("active");
    activeItineraryDay = 1;
    renderWorkspaceItinerary();
    showToast("日程規劃一鍵匯入成功！", "success");
  } catch (err) {
    showToast("JSON 格式解析錯誤，請確認格式正確！", "error");
    console.error(err);
  }
}

function handleRouteImportSubmit(e) {
  e.preventDefault();
  const trip = trips.find(t => t.id === activeTripId);
  if (!trip) return;

  const rawInput = document.getElementById("route-import-input").value.trim();
  const dayNum = parseInt(document.getElementById("route-import-day").value) || activeItineraryDay || 1;
  const selectedMode = document.getElementById("route-import-mode").value;
  const notes = document.getElementById("route-import-notes").value.trim();

  if (!rawInput) {
    showToast("請先貼上 Google Maps 路線網址或每站清單。", "error");
    return;
  }

  let parsedStops = [];
  let sourceUrl = "";
  let sourceType = "manual";
  let mode = selectedMode;

  if (/maps\.app\.goo\.gl/i.test(rawInput)) {
    showToast("短網址目前無法直接解析，請先點開一次後，貼上展開後的完整 Google Maps 網址。", "error");
    return;
  }

  if (/google\.[^/]+\/maps\/dir\//i.test(rawInput)) {
    sourceType = "google-url";
    sourceUrl = rawInput;
    parsedStops = parseGoogleDirectionsStops(rawInput);
    if (mode === "auto") {
      mode = inferRouteModeFromGoogleUrl(rawInput);
    }
  } else if (/^https?:\/\//i.test(rawInput)) {
    showToast("目前僅支援 Google Maps 路線網址，或每站一行的手動清單。", "error");
    return;
  } else {
    parsedStops = parseManualRouteStopList(rawInput);
  }

  if (parsedStops.length < 2) {
    showToast("至少需要 2 個站點才能生成路線草稿。", "error");
    return;
  }

  pushItineraryHistorySnapshot(trip, { activeDay: dayNum });

  if (!trip.itinerary) {
    trip.itinerary = {
      title: trip.title,
      dates: trip.dateRange || trip.date,
      subInfo: `旅伴: ${trip.companion || "旅伴"}`,
      days: []
    };
  }

  ensureRoutePlansState(trip);

  let dayData = trip.itinerary.days.find(d => d.dayNum === dayNum);
  if (!dayData) {
    dayData = { dayNum, date: `Day ${dayNum}`, theme: "", desc: "", items: [] };
    trip.itinerary.days.push(dayData);
  }

  const generatedItems = parsedStops.map((stop, index) => ({
    id: `sche-route-${Date.now()}-${index}`,
    time: `第 ${stop.order} 站`,
    title: stop.name,
    content: `由 Google Maps 路線匯入，請補上停留時間、交通細節與備註。`,
    type: inferRouteStopType(stop.name),
    highlight: index === 0 || index === parsedStops.length - 1,
    mapsUrl: sourceUrl ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(stop.raw || stop.name)}` : "",
    address: "",
    rating: "",
    hours: ""
  }));

  dayData.items = [...(dayData.items || []), ...generatedItems];
  dayData.theme = dayData.theme && dayData.theme !== "自由行日程"
    ? dayData.theme
    : `${parsedStops[0].name} → ${parsedStops[parsedStops.length - 1].name}`;
  dayData.desc = `Google Maps 路線草稿 · 共 ${parsedStops.length} 站 · ${formatRouteModeLabel(mode)}${notes ? ` · ${notes}` : ""}`;

  trip.routePlans = trip.routePlans.filter(plan => plan.dayNum !== dayNum);
  trip.routePlans.push({
    dayNum,
    sourceUrl,
    sourceType,
    mode,
    notes,
    importedAt: Date.now(),
    summaryTitle: `${parsedStops[0].name} → ${parsedStops[parsedStops.length - 1].name}`,
    stops: parsedStops
  });

  activeItineraryDay = dayNum;
  persistTrips();
  closeRouteImportModal();
  renderWorkspaceItinerary();
  showToast(`已匯入 ${parsedStops.length} 個站點到 DAY ${dayNum}。`, "success");
}


// ==================== WORKSPACE B: 行李與待辦清單 ====================
const PACKING_TEMPLATES_KEY = "voyage_packing_templates_v1";

function readPackingTemplates() {
  try {
    const templates = JSON.parse(localStorage.getItem(PACKING_TEMPLATES_KEY) || "[]");
    return Array.isArray(templates)
      ? templates.filter(template => template && typeof template.name === "string" && Array.isArray(template.items))
      : [];
  } catch {
    return [];
  }
}

function renderPackingTemplates(trip) {
  const actions = document.getElementById("packing-template-actions");
  const form = document.getElementById("packing-template-form");
  const heading = document.createElement("span");
  heading.textContent = "套用範本";
  actions.replaceChildren(heading);
  form.querySelector("button").disabled = !trip.packingList.length;
  const canEdit = canEditActiveTrip();
  for (const template of [...window.VoyageDailyTools.packingTemplates, ...readPackingTemplates()]) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn btn-secondary";
    button.textContent = template.name;
    button.disabled = !canEdit;
    button.addEventListener("click", () => {
      if (trip.id !== activeTripId || !canEditActiveTrip()) return;
      const added = window.VoyageDailyTools.appendPackingTemplate(trip.packingList, template.items);
      if (!added.length) {
        showToast("這個範本的項目已在清單裡。", "success");
        return;
      }
      const original = trip.packingList;
      trip.packingList = [...original, ...added];
      try {
        persistTrips();
      } catch {
        trip.packingList = original;
        showToast("裝置空間不足，這次沒有套用範本。", "error");
        return;
      }
      renderWorkspaceChecklists();
      showToast(`已加入 ${added.length} 個行李項目。`, "success");
    });
    actions.append(button);
  }
}

function savePackingTemplate(event) {
  event.preventDefault();
  const trip = trips.find(item => item.id === activeTripId);
  const input = document.getElementById("packing-template-name");
  const name = input.value.trim();
  const items = window.VoyageDailyTools.packingTemplateItems(trip?.packingList || []);
  if (!name || !items.length) {
    showToast("請輸入範本名稱並加入至少一個行李項目。", "error");
    return;
  }
  const templates = readPackingTemplates();
  if ([...window.VoyageDailyTools.packingTemplates, ...templates].some(template => template.name === name)) {
    showToast("已有同名範本，請換個名稱。", "error");
    return;
  }
  try {
    localStorage.setItem(PACKING_TEMPLATES_KEY, JSON.stringify([...templates, {name, items}]));
  } catch {
    showToast("裝置空間不足，無法儲存範本。", "error");
    return;
  }
  input.value = "";
  renderPackingTemplates(trip);
  showToast("行李範本已儲存在這台裝置。", "success");
}

function renderWorkspaceChecklists() {
  const trip = trips.find(t => t.id === activeTripId);
  if (!trip) return;

  // 1. 行前行李清單
  const categoryOrder = ensurePackingCategoryState(trip);
  const luggageList = trip.packingList;
  renderPackingTemplates(trip);
  const totalLug = trip.packingList.length;
  const checkedLug = luggageList.filter(item => item.checked).length;
  const lugPct = totalLug > 0 ? (checkedLug / totalLug) * 100 : 0;

  document.getElementById("luggage-progress-txt").innerText = `${checkedLug} / ${totalLug} (${Math.round(lugPct)}%)`;
  document.getElementById("luggage-progress-bar").style.width = `${lugPct}%`;

  // 按類別分組
  const groups = {};
  categoryOrder.forEach(category => {
    groups[category] = [];
  });
  luggageList.forEach(item => {
    const cat = (item.category || "日常雜物 🎒").trim();
    if (!groups[cat]) groups[cat] = [];
    groups[cat].push(item);
  });
  const categoriesToRender = Object.keys(groups);

  const luggageGrid = document.getElementById("ws-luggage-grid");
  luggageGrid.innerHTML = "";

  categoriesToRender.forEach(category => {
    const items = groups[category] || [];
    const card = document.createElement("div");
    let catClass = "cat-daily";
    if (category.includes("證件")) catClass = "cat-docs";
    else if (category.includes("電子") || category.includes("配件")) catClass = "cat-elec";
    else if (category.includes("衣物") || category.includes("盥洗")) catClass = "cat-clothes";
    else if (category.includes("藥品") || category.includes("日常藥品")) catClass = "cat-meds";
    card.className = `packing-category-card ${catClass}`;

    let itemsHtml = "";
    if (items.length > 0) {
      items.forEach(item => {
        const isCh = item.checked ? "checked" : "";
        itemsHtml += `
        <div class="packing-item-row ${isCh}" onclick="toggleLuggageItem(${item.id})">
          <div class="packing-item-left">
            <input type="checkbox" class="packing-checkbox" ${item.checked ? 'checked' : ''} onclick="event.stopPropagation(); toggleLuggageItem(${item.id})">
            <span class="packing-item-text">${escapeHTML(item.name)}</span>
          </div>
          <button class="packing-delete-btn" onclick="event.stopPropagation(); deleteLuggageItem(${item.id})">✕</button>
        </div>
      `;
      });
    } else {
      itemsHtml = `<div class="packing-empty-state">這個分類目前還沒有品項。</div>`;
    }

    const categorySafeId = category.replace(/[^\w\u4e00-\u9fa5]/g, "");

    card.innerHTML = `
      <div class="packing-category-title">
        <div class="packing-category-title-main">
          <span>${escapeHTML(category)}</span>
        </div>
        <div class="packing-category-actions">
          <span style="font-size:0.75rem; font-weight:normal; opacity:0.8;">(${items.filter(i => i.checked).length}/${items.length})</span>
          <button type="button" class="packing-category-delete-btn" aria-label="刪除分類">✕</button>
        </div>
      </div>
      <div class="packing-items-list">
        ${itemsHtml}
      </div>
      <div class="packing-quick-add">
        <input type="text" class="packing-quick-input" id="lug-input-${categorySafeId}" placeholder="新增品項...">
        <button type="button" class="btn btn-secondary packing-quick-add-btn" style="padding:0.35rem 0.75rem; border-radius:8px; font-size:0.75rem;">新增</button>
      </div>
    `;

    const quickInput = card.querySelector(".packing-quick-input");
    quickInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        addLuggageItem(category);
      }
    });
    card.querySelector(".packing-quick-add-btn").addEventListener("click", () => addLuggageItem(category));
    card.querySelector(".packing-category-delete-btn").addEventListener("click", () => deleteLuggageCategory(category));

    luggageGrid.appendChild(card);
  });

  // 如果清單為空，給個提示
  if (categoriesToRender.length === 0 && totalLug === 0) {
    luggageGrid.innerHTML = `<p style="padding:2rem; text-align:center; color:var(--text-secondary); grid-column:1/-1;">您的行李箱空空如也，請在下方或手動新增物品！</p>`;
  }

  // 2. 待辦清單
  const todoList = trip.todoList || [];
  const todoContainer = document.getElementById("ws-todo-list");
  todoContainer.innerHTML = "";
  document.getElementById("todo-progress-txt").innerText = `${todoList.filter(t=>t.checked).length} / ${todoList.length}`;

  todoList.forEach(item => {
    const isCh = item.checked ? "checked" : "";
    const row = document.createElement("div");
    row.className = `checklist-simple-row ${isCh}`;
    row.onclick = () => toggleTodoItem(item.id);
    row.innerHTML = `
      <div style="display:flex; align-items:center; gap:0.5rem; cursor:pointer;">
        <input type="checkbox" class="packing-checkbox" ${item.checked ? 'checked' : ''} onclick="event.stopPropagation(); toggleTodoItem(item.id)">
        <span class="todo-text" style="font-size:0.9rem;">${escapeHTML(item.name)}</span>
        ${item.date ? `<span style="font-size:0.75rem; opacity:0.6; background:var(--badge-bg); padding:1px 5px; border-radius:4px;">${escapeHTML(item.date)}</span>` : ''}
      </div>
      <button class="packing-delete-btn" onclick="event.stopPropagation(); deleteTodoItem(${item.id})">✕</button>
    `;
    todoContainer.appendChild(row);
  });

  if (todoList.length === 0) {
    todoContainer.innerHTML = `<p style="padding:1rem; text-align:center; color:var(--text-secondary); font-size:0.8rem;">暫無待辦事項。</p>`;
  }

  // 3. 願望清單
  const wishList = trip.wishlist || [];
  const wishContainer = document.getElementById("ws-wish-list");
  wishContainer.innerHTML = "";
  document.getElementById("wish-progress-txt").innerText = `${wishList.filter(t=>t.checked).length} / ${wishList.length}`;

  wishList.forEach(item => {
    const isCh = item.checked ? "checked" : "";
    const row = document.createElement("div");
    row.className = `checklist-simple-row ${isCh}`;
    row.onclick = () => toggleWishItem(item.id);
    row.innerHTML = `
      <div style="display:flex; align-items:center; gap:0.5rem; cursor:pointer;">
        <input type="checkbox" class="packing-checkbox" ${item.checked ? 'checked' : ''} onclick="event.stopPropagation(); toggleWishItem(item.id)">
        <span class="todo-text" style="font-size:0.9rem;">${escapeHTML(item.name)}</span>
        <span style="font-size:0.75rem; color:var(--accent-color); font-weight:700;">(NT$ ${parseInt(item.price).toLocaleString()})</span>
      </div>
      <button class="packing-delete-btn" onclick="event.stopPropagation(); deleteWishItem(${item.id})">✕</button>
    `;
    wishContainer.appendChild(row);
  });

  if (wishList.length === 0) {
    wishContainer.innerHTML = `<p style="padding:1rem; text-align:center; color:var(--text-secondary); font-size:0.8rem;">暫無願望清單。</p>`;
  }
}

// 行李項目互動
window.toggleLuggageItem = function(id) {
  const trip = trips.find(t => t.id === activeTripId);
  if (trip && trip.packingList) {
    const item = trip.packingList.find(i => i.id === id);
    if (item) {
      item.checked = !item.checked;
      persistTrips();
      renderWorkspaceChecklists();
    }
  }
};

window.deleteLuggageItem = function(id) {
  const trip = trips.find(t => t.id === activeTripId);
  if (trip && trip.packingList) {
    trip.packingList = trip.packingList.filter(i => i.id !== id);
    persistTrips();
    renderWorkspaceChecklists();
  }
};

function handleLuggageCategoryAdd() {
  const input = document.getElementById("luggage-new-category");
  const category = input?.value.trim();
  if (!category) {
    showToast("請先輸入想新增的大分類名稱。", "error");
    return;
  }

  const trip = trips.find(t => t.id === activeTripId);
  if (!trip) return;

  const categories = ensurePackingCategoryState(trip);
  if (categories.includes(category)) {
    input.value = "";
    showToast("這個分類已經存在了。", "info");
    return;
  }

  trip.packingCategories.push(category);
  persistTrips();
  input.value = "";
  renderWorkspaceChecklists();
  showToast(`已新增「${category}」分類。`, "success");
}

window.deleteLuggageCategory = function(category) {
  const trip = trips.find(t => t.id === activeTripId);
  if (!trip) return;

  ensurePackingCategoryState(trip);
  const itemsInCategory = (trip.packingList || []).filter(item => (item.category || "日常雜物 🎒").trim() === category);
  const confirmMessage = itemsInCategory.length > 0
    ? `刪除「${category}」會一起移除 ${itemsInCategory.length} 個品項，確定要繼續嗎？`
    : `確定要刪除「${category}」這個分類嗎？`;

  if (!window.confirm(confirmMessage)) return;

  trip.packingCategories = trip.packingCategories.filter(name => name !== category);
  trip.packingList = (trip.packingList || []).filter(item => (item.category || "日常雜物 🎒").trim() !== category);
  persistTrips();
  renderWorkspaceChecklists();
  showToast(`已刪除「${category}」分類。`, "success");
};

window.addLuggageItem = function(category) {
  const categorySafeId = category.replace(/[^\w\u4e00-\u9fa5]/g, "");
  const input = document.getElementById(`lug-input-${categorySafeId}`);
  const name = input.value.trim();
  if (!name) return;

  const trip = trips.find(t => t.id === activeTripId);
  if (trip) {
    if (!trip.packingList) trip.packingList = [];
    ensurePackingCategoryState(trip);
    if (!trip.packingCategories.includes(category)) {
      trip.packingCategories.push(category);
    }
    const newItem = {
      id: Date.now(),
      category: category,
      name: name,
      checked: false
    };
    trip.packingList.push(newItem);
    persistTrips();
    input.value = "";
    renderWorkspaceChecklists();
    showToast(`已將 ${name} 加入行前打包！`, "success");
  }
};

// 待辦項目互動
function toggleTodoItem(id) {
  const trip = trips.find(t => t.id === activeTripId);
  if (trip && trip.todoList) {
    const item = trip.todoList.find(i => i.id === id);
    if (item) {
      item.checked = !item.checked;
      persistTrips();
      renderWorkspaceChecklists();
    }
  }
}

function deleteTodoItem(id) {
  const trip = trips.find(t => t.id === activeTripId);
  if (trip && trip.todoList) {
    trip.todoList = trip.todoList.filter(i => i.id !== id);
    persistTrips();
    renderWorkspaceChecklists();
  }
}

function handleTodoAdd() {
  const nameInput = document.getElementById("todo-new-name");
  const dateInput = document.getElementById("todo-new-date");
  const name = nameInput.value.trim();
  const date = dateInput.value.trim();
  if (!name) return;

  const trip = trips.find(t => t.id === activeTripId);
  if (trip) {
    if (!trip.todoList) trip.todoList = [];
    trip.todoList.push({
      id: Date.now(),
      name: name,
      date: date,
      checked: false
    });
    persistTrips();
    nameInput.value = "";
    dateInput.value = "";
    renderWorkspaceChecklists();
    showToast(`待辦項目已加入！`, "success");
  }
}

// 願望項目互動
function toggleWishItem(id) {
  const trip = trips.find(t => t.id === activeTripId);
  if (trip && trip.wishlist) {
    const item = trip.wishlist.find(i => i.id === id);
    if (item) {
      item.checked = !item.checked;
      persistTrips();
      renderWorkspaceChecklists();
    }
  }
}

function deleteWishItem(id) {
  const trip = trips.find(t => t.id === activeTripId);
  if (trip && trip.wishlist) {
    trip.wishlist = trip.wishlist.filter(i => i.id !== id);
    persistTrips();
    renderWorkspaceChecklists();
  }
}

function handleWishAdd() {
  const nameInput = document.getElementById("wish-new-name");
  const priceInput = document.getElementById("wish-new-price");
  const name = nameInput.value.trim();
  const price = parseInt(priceInput.value) || 0;
  if (!name) return;

  const trip = trips.find(t => t.id === activeTripId);
  if (trip) {
    if (!trip.wishlist) trip.wishlist = [];
    trip.wishlist.push({
      id: Date.now(),
      name: name,
      price: price,
      checked: false
    });
    persistTrips();
    nameInput.value = "";
    priceInput.value = "";
    renderWorkspaceChecklists();
    showToast(`願望清單已更新！`, "success");
  }
}


// ==================== WORKSPACE C: 費用預算與記帳 ====================
function renderWorkspaceBudget() {
  const trip = trips.find(t => t.id === activeTripId);
  if (!trip) return;

  // 1. 渲染費用明細表
  const expenses = trip.ledger || [];
  const tbody = document.getElementById("ws-expense-tbody");
  tbody.innerHTML = "";

  let expenseTotal = 0;
  let subtotalTotal = 0;
  let mePaidSum = 0;
  let friendPaidSum = 0;

  // 排序處理
  const sortBy = document.getElementById("ws-expense-sort-select")?.value || "default";
  let renderedExpenses = [...expenses];

  if (sortBy === "day") {
    renderedExpenses.sort((a, b) => (parseInt(a.day) || 1) - (parseInt(b.day) || 1));
  } else if (sortBy === "category") {
    renderedExpenses.sort((a, b) => (a.category || "").localeCompare(b.category || "", "zh-Hant"));
  } else if (sortBy === "price-asc") {
    renderedExpenses.sort((a, b) => (parseInt(a.cost) || 0) - (parseInt(b.cost) || 0));
  } else if (sortBy === "price-desc") {
    renderedExpenses.sort((a, b) => (parseInt(b.cost) || 0) - (parseInt(a.cost) || 0));
  } else if (sortBy === "name") {
    renderedExpenses.sort((a, b) => (a.name || "").localeCompare(b.name || "", "zh-Hant"));
  }

  if (renderedExpenses.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:2rem; color:var(--text-secondary);">尚未記錄任何消費，點擊右上方「新增支出」！</td></tr>`;
  } else {
    renderedExpenses.forEach(item => {
      const pending = window.VoyageExchangeRates?.isPendingExpense(item) || false;
      const price = pending ? 0 : (parseInt(item.cost) || 0);
      const qty = parseInt(item.splitCount) || 1;
      const rateLine = window.VoyageExchangeRates?.describeExpenseRate(item) || "";
      const priceCellHtml = pending
        ? `<span class="expense-pending-badge" style="display:inline-block; padding:0.1rem 0.45rem; border-radius:999px; background:var(--badge-bg); color:var(--danger); font-weight:700; font-size:0.78rem;">待換算</span><div style="font-size:0.72rem; color:var(--text-secondary); margin-top:2px;">${escapeHTML(rateLine)}</div>`
        : `NT$ ${price.toLocaleString()}${rateLine ? `<div style="font-size:0.72rem; color:var(--text-secondary); margin-top:2px; font-family:inherit;">${escapeHTML(rateLine)}</div>` : ""}`;
      const shareCellHtml = pending ? "—" : `NT$ ${Math.round(price / qty).toLocaleString()}`;
      const subtotal = price; // 價格欄位為整筆總額，或小計，我們以 item.cost 作為總額
      expenseTotal += subtotal;
      subtotalTotal += Math.round(price / qty);

      // 智慧備註與連結縮減處理
      let notesHtml = escapeHTML(item.notes || '').trim();
      const urlRegex = /(https?:\/\/[^\s]+)/g;
      const urls = item.notes ? item.notes.match(urlRegex) : null;
      let linkHtml = "";

      if (urls) {
        urls.forEach(url => {
          notesHtml = notesHtml.replace(url, ""); // 移除網址字串以縮小顯示
          let btnLabel = "🔗 連結";
          if (url.includes("maps") || url.includes("goo.gl")) {
            btnLabel = "🗺️ 地圖";
          }
          linkHtml += `<a href="${url}" target="_blank" class="expense-map-link" style="margin-left:6px; padding:0.2rem 0.45rem; font-size:0.75rem; border-radius:4px; background:var(--badge-bg); color:var(--accent-color); text-decoration:none; display:inline-block; vertical-align:middle; white-space:nowrap;">${btnLabel}</a>`;
        });
      } else {
        // 沒有連結，改為【➕ 新增連結】按鈕，點擊開啟編輯視窗
        linkHtml += `<button onclick="openExpenseModal('${item.id}')" class="expense-map-link" style="margin-left:6px; border:none; background:rgba(0,0,0,0.04); color:var(--text-secondary); padding:0.2rem 0.45rem; font-size:0.75rem; border-radius:4px; cursor:pointer; font-family:inherit; display:inline-block; vertical-align:middle; white-space:nowrap;">➕ 新增連結</button>`;
      }

      notesHtml = notesHtml.replace(/^[\,\s—]+|[\,\s—]+$/g, '').trim();
      
      let cellContentHtml = "";
      if (notesHtml) {
        cellContentHtml = `<span style="color:var(--text-primary); font-weight:500; font-size:0.82rem; vertical-align:middle; display:inline-block; max-width:180px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${notesHtml}">${notesHtml}</span>${linkHtml}`;
      } else {
        cellContentHtml = linkHtml;
      }

      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td style="font-weight:700; color:var(--text-primary); text-align:center;">${escapeHTML(item.name)}</td>
        <td style="text-align:center;"><span class="iti-pill">DAY ${item.day}</span></td>
        <td style="text-align:center;"><span style="display:inline-block; width:8px; height:8px; border-radius:50%; background-color:${CATEGORY_COLORS[item.category] || '#6b7280'}; margin-right:6px; vertical-align:middle;"></span><span style="vertical-align:middle;">${item.category}</span></td>
        <td style="text-align:center; font-family:'Outfit';">${priceCellHtml}</td>
        <td style="text-align:center;">${qty} 人分</td>
        <td style="text-align:center; font-weight:700; color:var(--accent-color); font-family:'Outfit';">${shareCellHtml}</td>
        <td style="font-size:0.8rem; text-align:center;">${cellContentHtml}</td>
        <td style="text-align:center;">
          <div class="card-actions" style="justify-content:center; gap:0.25rem;">
            <button class="btn-icon" onclick="openExpenseModal('${item.id}')" style="width:1.8rem; height:1.8rem; padding:0; display:inline-flex; align-items:center; justify-content:center;">
              <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
            </button>
            <button class="btn-icon" onclick="deleteExpenseItem('${item.id}')" style="width:1.8rem; height:1.8rem; padding:0; color:var(--danger); border-color:transparent; display:inline-flex; align-items:center; justify-content:center;">✕</button>
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    });

    // 總計行
    const totalTr = document.createElement("tr");
    totalTr.className = "total-row";
    totalTr.innerHTML = `
      <td style="text-align:center; font-weight:bold;">總預算累計</td>
      <td colspan="2"></td>
      <td style="text-align:center; font-family:'Outfit';">NT$ ${expenseTotal.toLocaleString()}</td>
      <td></td>
      <td style="text-align:center; font-family:'Outfit'; color:var(--accent-color); font-weight:700;">NT$ ${subtotalTotal.toLocaleString()}</td>
      <td colspan="2" style="text-align:center; font-size:0.85rem; color:var(--text-secondary);">（整趟行程每人預算參考）</td>
    `;
    tbody.appendChild(totalTr);
  }

  // 2. 渲染同行代墊款項
  const advances = trip.advances || [];
  const advBody = document.getElementById("ws-advance-tbody");
  advBody.innerHTML = "";

  // 分帳累計字典
  const payersPaid = {}; // payer => total_amount

  if (advances.length === 0) {
    advBody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:1.5rem; color:var(--text-secondary);">暫無友人代墊，點擊右方新增。</td></tr>`;
  } else {
    advances.forEach(item => {
      const amount = parseInt(item.amount) || 0;
      const count = parseInt(item.splitCount) || 5;
      const share = Math.round(amount / count);

      const payerKey = item.payer.trim();
      payersPaid[payerKey] = (payersPaid[payerKey] || 0) + amount;

      const isLinked = !!item.expenseId;
      const editAction = isLinked ? `openExpenseModal('${item.expenseId}')` : `openAdvanceModal('${item.id}')`;
      const deleteAction = isLinked ? `deleteExpenseItem('${item.expenseId}')` : `deleteAdvanceItem('${item.id}')`;
      const editTitle = isLinked ? "此筆由記帳明細自動生成，點擊編輯記帳" : "修改代墊款項";
      const deleteTitle = isLinked ? "此筆由記帳明細自動生成，點擊刪除記帳" : "刪除代墊款項";
      const linkedBadgeHtml = isLinked ? ` <span class="iti-pill" style="font-size:0.65rem; background:var(--badge-bg); color:var(--accent-color); padding:0.15rem 0.35rem; display:inline-block; border-radius:4px; margin-left:4px;">🔗 連結記帳</span>` : "";

      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td style="font-weight:700;">${escapeHTML(item.payer)}</td>
        <td>${escapeHTML(item.date || '—')}</td>
        <td>${escapeHTML(item.item)}${linkedBadgeHtml}</td>
        <td style="text-align:right; font-family:'Outfit';">${item.conversionPending ? '<span style="color:var(--danger); font-weight:700;">待換算</span>' : `NT$ ${amount.toLocaleString()}`}</td>
        <td style="text-align:center;">${count} 人</td>
        <td style="text-align:right; font-weight:700; font-family:'Outfit';">${item.conversionPending ? "—" : `NT$ ${share.toLocaleString()}`}</td>
        <td style="font-size:0.8rem;">${escapeHTML(item.notes || '—')}</td>
        <td style="text-align:center;">
          <div class="card-actions" style="justify-content:center; gap:0.25rem;">
            <button class="btn-icon" onclick="${editAction}" title="${editTitle}" style="width:1.6rem; height:1.6rem; padding:0; display:inline-flex; align-items:center; justify-content:center;">
              <svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
            </button>
            <button class="btn-icon" onclick="${deleteAction}" title="${deleteTitle}" style="width:1.6rem; height:1.6rem; padding:0; color:var(--danger); border-color:transparent; display:inline-flex; align-items:center; justify-content:center;">✕</button>
          </div>
        </td>
      `;
      advBody.appendChild(tr);
    });
  }

  // 3. 渲染還款管道資訊
  const repays = trip.repayInfo || [];
  const repayBody = document.getElementById("ws-repay-tbody");
  repayBody.innerHTML = "";

  if (repays.length === 0) {
    repayBody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:1.5rem; color:var(--text-secondary);">尚未設定收款轉帳帳戶。</td></tr>`;
  } else {
    repays.forEach(item => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td style="font-weight:700;">${escapeHTML(item.name)}</td>
        <td><span class="iti-pill">${escapeHTML(item.method)}</span></td>
        <td style="font-family:monospace; font-size:0.85rem;">${escapeHTML(item.account)}</td>
        <td style="text-align:center;">
          <button class="btn-icon" onclick="deleteRepayItem('${item.id}')" style="width:1.6rem; height:1.6rem; padding:0; color:var(--danger); border-color:transparent;">✕</button>
        </td>
      `;
      repayBody.appendChild(tr);
    });
  }

  // 4. 計算債務清算關係 (隨隨行成員智慧分帳)
  const members = trip.members && trip.members.length > 0 ? trip.members.map(m => m.trim()) : ["我", "旅伴"];
  const travelersCount = members.length;

  // 初始化每個成員的餘額為 0
  const balances = {};
  members.forEach(m => balances[m] = 0);

  let userPaidTotal = 0;
  let othersPaidTotal = 0;

  // 識別 "我" 對應的成員名字
  const userMember = members.find(m => m === "我" || m.toLowerCase() === "me" || m.toLowerCase() === "user") || members[0] || "我";

  advances.forEach(adv => {
    const amt = parseInt(adv.amount) || 0;
    const split = parseInt(adv.splitCount) || travelersCount;
    const payer = adv.payer.trim();

    if (payer === userMember) {
      userPaidTotal += amt;
    } else {
      othersPaidTotal += amt;
    }

    if (balances[payer] === undefined) {
      balances[payer] = 0;
    }
    balances[payer] += amt;

    // 這筆錢由多少人分攤？扣除所有參與成員的分攤份額
    const share = amt / split;
    members.forEach((m, idx) => {
      if (idx < split) {
        balances[m] -= share;
      }
    });
  });

  // 計算債務清算 (標準多方分帳Settlement)
  const creditors = [];
  const debtors = [];
  Object.entries(balances).forEach(([name, bal]) => {
    if (bal > 0.5) {
      creditors.push({ name, amount: bal });
    } else if (bal < -0.5) {
      debtors.push({ name, amount: Math.abs(bal) });
    }
  });

  creditors.sort((a, b) => b.amount - a.amount);
  debtors.sort((a, b) => b.amount - a.amount);

  const repayments = [];
  let cIdx = 0;
  let dIdx = 0;

  while (cIdx < creditors.length && dIdx < debtors.length) {
    const creditor = creditors[cIdx];
    const debtor = debtors[dIdx];

    const settleAmount = Math.min(creditor.amount, debtor.amount);
    repayments.push({
      from: debtor.name,
      to: creditor.name,
      amount: Math.round(settleAmount)
    });

    creditor.amount -= settleAmount;
    debtor.amount -= settleAmount;

    if (creditor.amount < 0.5) cIdx++;
    if (debtor.amount < 0.5) dIdx++;
  }

  // 渲染債務結果
  const settlementDiv = document.getElementById("ws-ledger-settlement-render");
  settlementDiv.innerHTML = "";

  // 計算累計總花費
  const grandTotalBudget = expenseTotal;
  const grandTotalEl = document.getElementById("ws-ledger-grand-total");
  grandTotalEl.innerText = `NT$ ${grandTotalBudget.toLocaleString()}`;
  renderPendingConversionNotice(trip, grandTotalEl);

  // 計算我的分攤份額
  const userShare = userPaidTotal / travelersCount;
  const userPersonalCost = expenses.filter(e => e.splitCount === 1).reduce((s, i) => s + i.cost, 0);
  document.getElementById("ws-ledger-payer-summary").innerText = `由【${userMember}】支付：NT$ ${(userPersonalCost + userPaidTotal).toLocaleString()} | 旅伴分攤金額：NT$ ${userShare.toLocaleString()} | 同行代墊累計：NT$ ${(userPaidTotal + othersPaidTotal).toLocaleString()}`;

  let settlementHtml = "";
  if (repayments.length === 0) {
    settlementDiv.innerHTML = `<div class="debt-highlight neutral" style="font-size:0.95rem;">同行代墊結算平衡，互不相欠 🤝</div>`;
  } else {
    repayments.forEach(rep => {
      settlementHtml += `<div class="debt-highlight red" style="font-size:0.95rem; margin-bottom:0.35rem;">
        【${escapeHTML(rep.from)}】需要向【${escapeHTML(rep.to)}】還款：<strong>NT$ ${rep.amount.toLocaleString()} 元</strong>
      </div>`;
    });
    settlementDiv.innerHTML = settlementHtml;
  }
}

// 行程表列印／存成 PDF：只用行程欄位（不含帳目、付款、票券與連結）。
window.printActiveItinerary = function() {
  const trip = trips.find(t => t.id === activeTripId);
  if (!trip || !window.VoyageItineraryPrint) {
    showToast("請先開啟一趟旅程再列印行程表。", "error");
    return;
  }
  window.VoyageItineraryPrint.printItinerary(trip);
};

// 待換算支出：不計入台幣總額，需要本人按下才用目前可靠匯率換算（不自動改歷史金額）。
function pendingConversionItems(trip) {
  return (trip?.ledger || []).filter(item => window.VoyageExchangeRates?.isPendingExpense(item));
}

function renderPendingConversionNotice(trip, anchor) {
  let notice = document.getElementById("ws-ledger-pending-notice");
  const pending = pendingConversionItems(trip);
  if (!pending.length) {
    notice?.remove();
    return;
  }
  if (!notice) {
    notice = document.createElement("div");
    notice.id = "ws-ledger-pending-notice";
    notice.setAttribute("role", "status");
    notice.style.cssText = "margin:0.5rem 0; padding:0.5rem 0.75rem; border-radius:8px; background:var(--badge-bg); font-size:0.82rem; line-height:1.5;";
    const host = anchor?.closest(".ledger-card-summary") || anchor?.parentElement;
    host?.append(notice);
  }
  const currencies = [...new Set(pending.map(item => item.originalCurrency))];
  const convertible = currencies.filter(code =>
    window.VoyageExchangeRates?.usableExpenseRate(EXCHANGE_RATE_SNAPSHOT, code));
  notice.innerHTML = `另有 <strong>${pending.length}</strong> 筆外幣支出「待換算」（${currencies.map(escapeHTML).join("、")}），未計入上方台幣總額與分帳。`;
  if (convertible.length) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn btn-secondary";
    button.style.cssText = "margin-left:0.5rem; padding:0.2rem 0.6rem; font-size:0.8rem;";
    button.textContent = "用目前匯率換算";
    button.addEventListener("click", () => convertPendingExpenses());
    notice.append(button);
  } else {
    notice.append(" 目前仍查不到可靠匯率，連上網路後再試。");
  }
}

window.convertPendingExpenses = function() {
  const trip = trips.find(t => t.id === activeTripId);
  const api = window.VoyageExchangeRates;
  if (!trip || !api) return;
  let converted = 0;
  for (const item of pendingConversionItems(trip)) {
    const result = api.convertExpense(Number(item.originalAmount) || 0, item.originalCurrency, EXCHANGE_RATE_SNAPSHOT);
    if (result.status !== "converted") continue;
    item.cost = result.cost;
    item.exchangeRateSnapshot = result.audit;
    delete item.conversionPending;
    for (const advance of trip.advances || []) {
      if (advance.expenseId !== item.id) continue;
      advance.amount = result.cost;
      delete advance.conversionPending;
    }
    converted += 1;
  }
  if (!converted) {
    showToast("目前仍查不到可靠匯率，待換算支出維持不變。", "info");
    return;
  }
  persistTrips();
  renderWorkspaceBudget();
  renderBudgetCharts();
  showToast(`已用目前匯率換算 ${converted} 筆支出。`, "success");
};

// 記帳 CRUD
function openExpenseModal(itemId = null, quickCategory = "") {
  const modal = document.getElementById("expense-modal");
  const form = document.getElementById("expense-form");
  const title = document.getElementById("expense-modal-title");
  
  form.reset();
  document.getElementById("exp-id").value = "";
  const payerInput = document.getElementById("exp-payer");
  if (payerInput) payerInput.value = "";

  // 載入天數下拉選單
  const select = document.getElementById("exp-day");
  select.innerHTML = "";
  const trip = trips.find(t => t.id === activeTripId);
  if (trip) {
    const daysCount = parseInt(trip.duration) || 1;
    for (let i = 1; i <= daysCount; i++) {
      const opt = document.createElement("option");
      opt.value = i;
      opt.innerText = `DAY ${i}`;
      select.appendChild(opt);
    }

    // 動態生成代墊人建議選項 (payer-list)
    const datalist = document.getElementById("payer-list");
    if (datalist) {
      datalist.innerHTML = "";
      const existingPayers = new Set();
      if (trip.members && trip.members.length > 0) {
        trip.members.forEach(name => { if (name) existingPayers.add(name.trim()); });
      } else {
        existingPayers.add("我");
        if (trip.advances) {
          trip.advances.forEach(a => { if (a.payer) existingPayers.add(a.payer.trim()); });
        }
      }
      existingPayers.forEach(name => {
        const opt = document.createElement("option");
        opt.value = name;
        datalist.appendChild(opt);
      });
    }
  }

  if (itemId) {
    title.innerText = "修改消費支出明細";
    if (trip && trip.ledger) {
      const item = trip.ledger.find(e => e.id === itemId);
      if (item) {
        document.getElementById("exp-id").value = item.id;
        document.getElementById("exp-name").value = item.name;
        document.getElementById("exp-day").value = item.day;
        document.getElementById("exp-category").value = item.category;
        const originalCurrency = item.originalCurrency || "TWD";
        const originalAmount = Number(item.originalAmount);
        document.getElementById("exp-currency").value = originalCurrency;
        document.getElementById("exp-price").value = Number.isFinite(originalAmount)
          ? originalAmount
          : item.cost;
        document.getElementById("exp-qty").value = item.splitCount;
        document.getElementById("exp-notes").value = item.notes || "";
        if (payerInput) payerInput.value = item.payer || "";
        onExpenseCurrencyOrAmountChange();
      }
    }
  } else {
    title.innerText = "新增旅程消費支出";
    if (trip) {
      const travelersCount = (trip.members && trip.members.length) || parseInt(trip.travelers) || 1;
      document.getElementById("exp-qty").value = travelersCount;
    } else {
      document.getElementById("exp-qty").value = 1;
    }
  }

  const expenseId = document.getElementById("exp-id").value;
  const reference = document.getElementById("expense-reference");
  reference.hidden = !expenseId;
  reference.open = false;
  document.getElementById("expense-reference-id").textContent = expenseId;
  form.classList.toggle("expense-form-quick", Boolean(quickCategory));
  form.querySelector(".expense-quick-save").hidden = !quickCategory;
  if (quickCategory) {
    title.textContent = `快速記帳 · ${quickCategory}`;
    document.getElementById("exp-category").value = quickCategory;
    document.getElementById("exp-name").value = quickCategory;
    if (select.querySelector(`option[value="${activeItineraryDay}"]`)) select.value = activeItineraryDay;
  }
  onExpenseCurrencyOrAmountChange();
  modal.classList.add("active");
  if (quickCategory) document.getElementById("exp-price").focus();
}

function closeExpenseModal() {
  const modal = document.getElementById("expense-modal");
  const returnToRate = modal.dataset.returnToRate === "true";
  delete modal.dataset.returnToRate;
  modal.classList.remove("active");
  if (returnToRate) {
    document.getElementById("exchange-rate-modal").style.display = "flex";
  }
}

function handleExpenseSubmit(e) {
  e.preventDefault();
  const trip = trips.find(t => t.id === activeTripId);
  if (!trip) return;

  const id = document.getElementById("exp-id").value;
  const name = document.getElementById("exp-name").value.trim();
  const day = parseInt(document.getElementById("exp-day").value) || 1;
  const category = document.getElementById("exp-category").value;
  const currSelect = document.getElementById("exp-currency");
  const currency = currSelect ? currSelect.value : "TWD";
  let inputCost = parseFloat(document.getElementById("exp-price").value) || 0;
  const splitCount = parseInt(document.getElementById("exp-qty").value) || 1;
  let notes = document.getElementById("exp-notes").value.trim();
  const payerInput = document.getElementById("exp-payer");
  const payer = payerInput ? payerInput.value.trim() : "";

  let cost = inputCost;
  let exchangeRateSnapshot = null;
  let conversionPending = false;
  const previousItem = id ? (trip.ledger || []).find(item => item.id === id) : null;
  if (currency !== "TWD" && inputCost > 0) {
    const unchangedForeign = previousItem && !previousItem.conversionPending
      && previousItem.originalCurrency === currency && Number(previousItem.originalAmount) === inputCost
      && previousItem.exchangeRateSnapshot;
    if (unchangedForeign) {
      // Editing other fields never re-prices a historical expense with today's rate.
      cost = Number(previousItem.cost) || 0;
      exchangeRateSnapshot = previousItem.exchangeRateSnapshot;
    } else {
      const converted = window.VoyageExchangeRates?.convertExpense(inputCost, currency, EXCHANGE_RATE_SNAPSHOT)
        || { status: "pending", cost: 0, audit: null };
      cost = converted.cost;
      exchangeRateSnapshot = converted.audit;
      conversionPending = converted.status === "pending";
    }
  } else if (currency === "TWD") {
    cost = Math.round(inputCost);
  }

  if (!trip.ledger) trip.ledger = [];
  if (!trip.advances) trip.advances = [];

  let savedExpenseId = id;
  const expensePayload = {
    name,
    day,
    category,
    cost,
    splitCount,
    notes,
    payer,
    originalCurrency: currency,
    originalAmount: inputCost,
    exchangeRateSnapshot,
    ...(conversionPending && { conversionPending: true })
  };

  if (id) {
    const idx = trip.ledger.findIndex(item => item.id === id);
    if (idx !== -1) {
      const previous = trip.ledger[idx];
      const date = previous.day === day ? previous.date : null;
      trip.ledger[idx] = { id, ...expensePayload, ...(date && { date }) };
    }
    showToast(conversionPending ? "帳目已修改；目前查不到可靠匯率，這筆標為「待換算」。" : "帳目明細已修改！", conversionPending ? "info" : "success");
  } else {
    savedExpenseId = "exp-" + Date.now();
    trip.ledger.push({
      id: savedExpenseId,
      ...expensePayload
    });
    showToast(conversionPending ? "已記帳；目前查不到可靠匯率，這筆標為「待換算」，不計入台幣總額。" : "記帳成功！", conversionPending ? "info" : "success");
  }

  // 自動處理連結的代墊款項
  if (payer) {
    const advIdx = trip.advances.findIndex(adv => adv.expenseId === savedExpenseId);
    const advPayload = {
      expenseId: savedExpenseId,
      payer,
      date: day ? `DAY ${day}` : "",
      item: name,
      amount: cost,
      splitCount,
      notes: notes || "",
      ...(conversionPending && { conversionPending: true })
    };
    if (advIdx !== -1) {
      trip.advances[advIdx] = { id: trip.advances[advIdx].id, ...advPayload };
    } else {
      trip.advances.push({
        id: "adv-" + Date.now(),
        ...advPayload
      });
    }
  } else {
    // 若代墊人為空，則清除可能存在的連結代墊
    trip.advances = trip.advances.filter(adv => adv.expenseId !== savedExpenseId);
  }

  persistTrips();
  delete document.getElementById("expense-modal").dataset.returnToRate;
  closeExpenseModal();
  renderWorkspaceBudget();
  renderBudgetCharts();
}

window.deleteExpenseItem = function(itemId) {
  if (confirm("確認要刪除這筆記帳明細嗎？")) {
    const trip = trips.find(t => t.id === activeTripId);
    if (trip && trip.ledger) {
      trip.ledger = trip.ledger.filter(item => item.id !== itemId);
      if (trip.advances) {
        trip.advances = trip.advances.filter(adv => adv.expenseId !== itemId);
      }
      persistTrips();
      renderWorkspaceBudget();
      renderBudgetCharts();
      showToast("支出明細已移除", "info");
    }
  }
};

// 同行代墊 CRUD
function openAdvanceModal(itemId = null) {
  const modal = document.getElementById("advance-modal");
  const form = document.getElementById("adv-form");
  const title = document.getElementById("adv-modal-title");
  
  form.reset();
  document.getElementById("adv-id").value = "";

  const trip = trips.find(t => t.id === activeTripId);
  if (trip) {
    document.getElementById("adv-travelers").value = parseInt(trip.travelers) || 5;
  }

  if (itemId) {
    title.innerText = "修改同行友人代墊款項";
    if (trip && trip.advances) {
      const item = trip.advances.find(a => a.id === itemId);
      if (item) {
        document.getElementById("adv-id").value = item.id;
        document.getElementById("adv-payer").value = item.payer;
        document.getElementById("adv-date").value = item.date || "";
        document.getElementById("adv-item").value = item.item;
        document.getElementById("adv-amount").value = item.amount;
        document.getElementById("adv-travelers").value = item.splitCount;
        document.getElementById("adv-notes").value = item.notes || "";
      }
    }
  } else {
    title.innerText = "新增旅伴付款代墊記錄";
  }

  modal.classList.add("active");
}

function closeAdvanceModal() {
  document.getElementById("advance-modal").classList.remove("active");
}

function handleAdvanceSubmit(e) {
  e.preventDefault();
  const trip = trips.find(t => t.id === activeTripId);
  if (!trip) return;

  const id = document.getElementById("adv-id").value;
  const payer = document.getElementById("adv-payer").value.trim();
  const date = document.getElementById("adv-date").value.trim();
  const item = document.getElementById("adv-item").value.trim();
  const amount = parseInt(document.getElementById("adv-amount").value) || 0;
  const splitCount = parseInt(document.getElementById("adv-travelers").value) || 5;
  const notes = document.getElementById("adv-notes").value.trim();

  if (!trip.advances) trip.advances = [];

  if (id) {
    const idx = trip.advances.findIndex(a => a.id === id);
    if (idx !== -1) {
      trip.advances[idx] = { id, payer, date, item, amount, splitCount, notes };
    }
    showToast("代墊記錄已成功修改！", "success");
  } else {
    trip.advances.push({
      id: "adv-" + Date.now(),
      payer, date, item, amount, splitCount, notes
    });
    showToast("成功新增代墊記錄！", "success");
  }

  persistTrips();
  closeAdvanceModal();
  renderWorkspaceBudget();
}

window.deleteAdvanceItem = function(id) {
  if (confirm("確認要刪除這筆代墊記錄嗎？")) {
    const trip = trips.find(t => t.id === activeTripId);
    if (trip && trip.advances) {
      trip.advances = trip.advances.filter(a => a.id !== id);
      persistTrips();
      renderWorkspaceBudget();
      showToast("代墊記錄已刪除", "info");
    }
  }
};

// 收收款還款 CRUD
function openRepayModal(itemId = null) {
  const modal = document.getElementById("repay-modal");
  const form = document.getElementById("repay-form");
  form.reset();
  document.getElementById("repay-id").value = "";
  modal.classList.add("active");
}

function closeRepayModal() {
  document.getElementById("repay-modal").classList.remove("active");
}

function handleRepaySubmit(e) {
  e.preventDefault();
  const trip = trips.find(t => t.id === activeTripId);
  if (!trip) return;

  const id = document.getElementById("repay-id").value;
  const name = document.getElementById("rp-name").value.trim();
  const method = document.getElementById("rp-method").value.trim();
  const account = document.getElementById("rp-account").value.trim();

  if (!trip.repayInfo) trip.repayInfo = [];

  trip.repayInfo.push({
    id: "rp-" + Date.now(),
    name, method, account
  });

  persistTrips();
  closeRepayModal();
  renderWorkspaceBudget();
  showToast("收款設定已儲存！", "success");
}

window.deleteRepayItem = function(id) {
  if (confirm("確認要移除這個收款管道嗎？")) {
    const trip = trips.find(t => t.id === activeTripId);
    if (trip && trip.repayInfo) {
      trip.repayInfo = trip.repayInfo.filter(r => r.id !== id);
      persistTrips();
      renderWorkspaceBudget();
      showToast("已移除還款通道", "info");
    }
  }
};


// ==================== WORKSPACE D: 旅程回憶 ====================
function switchDiaryView(view) {
  activeDiaryView = view === "story" ? "story" : "moments";
  document.querySelectorAll(".diary-view-tab").forEach(button => {
    const isActive = button.getAttribute("data-diary-view") === activeDiaryView;
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-selected", String(isActive));
  });
  document.querySelectorAll("[data-diary-view-panel]").forEach(panel => {
    panel.classList.toggle("active", panel.getAttribute("data-diary-view-panel") === activeDiaryView);
  });
  if (activeDiaryView === "story") updateDiaryPreview();
}

function getSortedMemoryMoments(diary) {
  return [...(diary.memories || [])].sort((left, right) => {
    const dayDifference = (parseInt(left.day) || 1) - (parseInt(right.day) || 1);
    if (dayDifference !== 0) return dayDifference;
    const timeDifference = String(left.time || "99:99").localeCompare(String(right.time || "99:99"));
    if (timeDifference !== 0) return timeDifference;
    return String(left.createdAt || "").localeCompare(String(right.createdAt || ""));
  });
}

function renderMemoryMoments(trip, diary = ensureDiaryState(trip)) {
  const timeline = document.getElementById("ws-memory-timeline");
  const count = document.getElementById("ws-memory-count");
  if (!timeline || !count) return;

  const memories = getSortedMemoryMoments(diary);
  count.innerText = `${memories.length} 個片段`;
  if (memories.length === 0) {
    timeline.innerHTML = `
      <div class="memory-empty-state glass">
        <span>🔖</span>
        <h3>這趟旅程還沒有記憶片段</h3>
        <p>旅行中看到喜歡的風景、吃到難忘的料理，或發生一件好笑的小事，都可以先快速記在這裡。</p>
        <button type="button" class="btn btn-primary" data-memory-action="create">＋ 寫下第一個片段</button>
      </div>
    `;
    renderSelectedMemorySummary(diary);
    return;
  }

  timeline.innerHTML = memories.map(memory => {
    const subtitle = [memory.time, memory.scheduleTitle || memory.location].filter(Boolean).join(" · ");
    const tags = memory.tags.map(tag => `<span>#${escapeHTML(tag)}</span>`).join("");
    return `
      <article class="memory-timeline-item${memory.includedInStory ? " is-included" : ""}" data-memory-id="${escapeHTML(memory.id)}">
        <div class="memory-timeline-marker"><span>DAY ${memory.day}</span></div>
        <div class="memory-moment-card glass${memory.image ? " has-image" : ""}">
          ${memory.image ? `<img class="memory-moment-image" src="${escapeHTML(memory.image)}" alt="${escapeHTML(memory.location || memory.scheduleTitle || "旅程記憶照片")}">` : ""}
          <div class="memory-moment-body">
            <div class="memory-moment-meta">
              <span class="memory-day-chip">DAY ${memory.day}</span>
              ${subtitle ? `<span>${escapeHTML(subtitle)}</span>` : ""}
            </div>
            ${memory.location && memory.location !== memory.scheduleTitle ? `<strong class="memory-moment-location">📍 ${escapeHTML(memory.location)}</strong>` : ""}
            <p>${escapeHTML(memory.note)}</p>
            ${tags ? `<div class="memory-moment-tags">${tags}</div>` : ""}
            <div class="memory-moment-actions">
              <button type="button" class="memory-include-btn${memory.includedInStory ? " active" : ""}" data-memory-action="toggle" data-memory-id="${escapeHTML(memory.id)}">
                ${memory.includedInStory ? "✓ 已收進主要回憶" : "＋ 收進主要回憶"}
              </button>
              <div>
                <button type="button" class="btn btn-secondary" data-memory-action="edit" data-memory-id="${escapeHTML(memory.id)}">編輯</button>
                <button type="button" class="btn btn-secondary memory-delete-btn" data-memory-action="delete" data-memory-id="${escapeHTML(memory.id)}">刪除</button>
              </div>
            </div>
          </div>
        </div>
      </article>
    `;
  }).join("");
  renderSelectedMemorySummary(diary);
}

function renderSelectedMemorySummary(diary) {
  const list = document.getElementById("ws-memory-story-list");
  const count = document.getElementById("ws-memory-selected-count");
  if (!list || !count) return;
  const selected = getSortedMemoryMoments(diary).filter(memory => memory.includedInStory);
  count.innerText = selected.length ? `已選 ${selected.length} 個片段` : "尚未選取片段";
  list.innerHTML = selected.length
    ? selected.map(memory => `<span>DAY ${memory.day}${memory.time ? ` · ${escapeHTML(memory.time)}` : ""}｜${escapeHTML(memory.scheduleTitle || memory.location || "旅途片刻")}</span>`).join("")
    : `<em>回到「記憶片段」選擇想放進文章的內容。</em>`;
  const composeButton = document.getElementById("ws-memory-compose-btn");
  if (composeButton) composeButton.disabled = selected.length === 0;
}

function getMemoryTripDays(trip) {
  const itineraryDays = Array.isArray(trip?.itinerary?.days) ? trip.itinerary.days : [];
  if (itineraryDays.length) return itineraryDays;
  const duration = Math.max(1, parseInt(trip?.duration) || 1);
  return Array.from({ length: duration }, (_, index) => ({ dayNum: index + 1, items: [] }));
}

function populateMemoryDayOptions(trip, selectedDay = 1) {
  const daySelect = document.getElementById("memory-moment-day");
  if (!daySelect) return;
  const days = getMemoryTripDays(trip);
  daySelect.innerHTML = days.map(day => {
    const dayNum = parseInt(day.dayNum) || 1;
    const label = day.date ? `DAY ${dayNum} · ${day.date}` : `DAY ${dayNum}`;
    return `<option value="${dayNum}">${escapeHTML(label)}</option>`;
  }).join("");
  const safeDay = days.some(day => (parseInt(day.dayNum) || 1) === parseInt(selectedDay)) ? parseInt(selectedDay) : (parseInt(days[0]?.dayNum) || 1);
  daySelect.value = String(safeDay);
}

function populateMemoryScheduleOptions(trip, dayNumber, selectedItemId = "") {
  const scheduleSelect = document.getElementById("memory-moment-schedule");
  if (!scheduleSelect) return;
  const day = getMemoryTripDays(trip).find(item => (parseInt(item.dayNum) || 1) === parseInt(dayNumber));
  const items = Array.isArray(day?.items) ? day.items : [];
  scheduleSelect.innerHTML = `<option value="">不連結特定行程</option>` + items.map(item => {
    const time = String(item.time || "").trim();
    const label = `${time ? `${time} – ` : ""}${item.title || "未命名行程"}`;
    return `<option value="${escapeHTML(String(item.id || ""))}" data-title="${escapeHTML(String(item.title || "未命名行程"))}">${escapeHTML(label)}</option>`;
  }).join("");
  scheduleSelect.value = items.some(item => String(item.id || "") === String(selectedItemId)) ? String(selectedItemId) : "";
}

function openMemoryMomentModal(memoryId = "") {
  if (!canEditActiveTrip()) {
    showToast("這趟旅程目前是唯讀權限，無法新增或編輯回憶。", "error");
    return;
  }
  const trip = trips.find(item => item.id === activeTripId);
  if (!trip) return;
  const diary = ensureDiaryState(trip);
  const memory = diary.memories.find(item => item.id === memoryId) || null;
  const form = document.getElementById("memory-moment-form");
  form.reset();
  document.getElementById("memory-moment-modal-title").innerText = memory ? "編輯記憶片段" : "新增記憶片段";
  document.getElementById("memory-moment-id").value = memory?.id || "";
  populateMemoryDayOptions(trip, memory?.day || 1);
  populateMemoryScheduleOptions(trip, memory?.day || 1, memory?.scheduleItemId || "");
  document.getElementById("memory-moment-time").value = memory?.time || "";
  document.getElementById("memory-moment-location").value = memory?.location || "";
  document.getElementById("memory-moment-note").value = memory?.note || "";
  document.getElementById("memory-moment-tags").value = (memory?.tags || []).join(", ");
  document.getElementById("memory-moment-included").checked = memory?.includedInStory !== false;
  setMemoryMomentImagePreview(memory?.image || "");
  document.getElementById("memory-moment-modal").classList.add("active");
}

function closeMemoryMomentModal() {
  document.getElementById("memory-moment-modal")?.classList.remove("active");
}

function setMemoryMomentImagePreview(imageData) {
  const input = document.getElementById("memory-moment-image-data");
  const preview = document.getElementById("memory-moment-image-preview");
  const placeholder = document.getElementById("memory-moment-upload-placeholder");
  if (!input || !preview || !placeholder) return;
  input.value = imageData || "";
  if (imageData) {
    preview.src = imageData;
    preview.dataset.mediaRef = imageData;
    preview.style.display = "block";
    placeholder.style.display = "none";
  } else {
    preview.removeAttribute("src");
    delete preview.dataset.mediaRef;
    preview.style.display = "none";
    placeholder.style.display = "flex";
  }
}

function setupMemoryMomentImageUpload() {
  const stage = document.getElementById("memory-moment-upload-stage");
  const fileInput = document.getElementById("memory-moment-image-file");
  if (!stage || !fileInput) return;
  stage.addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", async event => {
    const file = event.target.files?.[0];
    if (file) await handleMemoryMomentImageFile(file);
    event.target.value = "";
  });
  ["dragenter", "dragover"].forEach(eventName => stage.addEventListener(eventName, event => {
    event.preventDefault();
    stage.classList.add("is-dragging");
  }));
  ["dragleave", "drop"].forEach(eventName => stage.addEventListener(eventName, event => {
    event.preventDefault();
    stage.classList.remove("is-dragging");
  }));
  stage.addEventListener("drop", async event => {
    const file = event.dataTransfer?.files?.[0];
    if (file) await handleMemoryMomentImageFile(file);
  });
  window.VoyageMedia?.bindMediaInput?.({
    zone: stage,
    fileInput,
    dragDrop: false,
    onFile: file => handleMemoryMomentImageFile(file),
    onUrl: async url => {
      try {
        const result = await window.VoyageMedia.importImageUrl(url, {
          ...getActiveMediaCloudContext(),
          maxDimension: 1280,
          quality: 0.78
        });
        setMemoryMomentImagePreview(result.reference);
        showToast("圖片網址已匯入。", "success");
      } catch (error) {
        showToast(error?.message || "圖片網址匯入失敗。", "error");
      }
    }
  });
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("照片讀取失敗"));
    reader.readAsDataURL(file);
  });
}

function loadImageFromDataUrl(dataUrl) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("照片格式無法讀取"));
    image.src = dataUrl;
  });
}

async function compressMemoryMomentImage(file) {
  const sourceData = await readFileAsDataUrl(file);
  const image = await loadImageFromDataUrl(sourceData);
  const maxDimension = 1280;
  const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth || image.width, image.naturalHeight || image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round((image.naturalWidth || image.width) * scale));
  canvas.height = Math.max(1, Math.round((image.naturalHeight || image.height) * scale));
  const context = canvas.getContext("2d");
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.78);
}

async function handleMemoryMomentImageFile(file) {
  if (!file?.type?.startsWith("image/")) {
    showToast("請選擇圖片檔案。", "error");
    return;
  }
  if (file.size > 12 * 1024 * 1024) {
    showToast("原始照片請勿超過 12 MB。", "error");
    return;
  }
  try {
    const result = await window.VoyageMedia.processImageFile(file, {
      ...getActiveMediaCloudContext(),
      maxDimension: 1280,
      quality: 0.78
    });
    setMemoryMomentImagePreview(result.reference);
    showToast("片段照片已完成最佳化。", "success");
  } catch (error) {
    showToast(error?.message || "照片處理失敗，請換一張再試。", "error");
  }
}

function parseMemoryTags(value) {
  return [...new Set(String(value || "")
    .split(/[,，\n]/)
    .map(tag => normalizeDiaryHashtag(tag))
    .filter(Boolean))]
    .slice(0, 10);
}

function handleMemoryMomentSubmit(event) {
  event.preventDefault();
  if (!canEditActiveTrip()) {
    showToast("這趟旅程目前是唯讀權限，無法儲存回憶。", "error");
    return;
  }
  const trip = trips.find(item => item.id === activeTripId);
  if (!trip) return;
  const diary = ensureDiaryState(trip);
  const existingId = document.getElementById("memory-moment-id").value;
  const note = document.getElementById("memory-moment-note").value.trim();
  if (!note) {
    showToast("請寫下這個片段的內容。", "error");
    return;
  }

  const day = parseInt(document.getElementById("memory-moment-day").value) || 1;
  const scheduleSelect = document.getElementById("memory-moment-schedule");
  const scheduleItemId = scheduleSelect.value;
  const scheduleTitle = scheduleItemId
    ? scheduleSelect.options[scheduleSelect.selectedIndex]?.getAttribute("data-title") || ""
    : "";
  const now = new Date().toISOString();
  const existing = diary.memories.find(item => item.id === existingId);
  const memory = normalizeMemoryMoment({
    id: existing?.id || `memory-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    day,
    time: document.getElementById("memory-moment-time").value,
    scheduleItemId,
    scheduleTitle,
    location: document.getElementById("memory-moment-location").value.trim(),
    note,
    image: document.getElementById("memory-moment-image-data").value,
    tags: parseMemoryTags(document.getElementById("memory-moment-tags").value),
    includedInStory: document.getElementById("memory-moment-included").checked,
    createdAt: existing?.createdAt || now,
    updatedAt: now
  });

  diary.memories = existing
    ? diary.memories.map(item => item.id === existing.id ? memory : item)
    : [...diary.memories, memory];
  diary.updatedAt = now;
  trip.diary = diary;
  persistTrips();
  closeMemoryMomentModal();
  renderMemoryMoments(trip, diary);
  showToast(existing ? "記憶片段已更新。" : "記憶片段已收藏。", "success");
}

function handleMemoryTimelineAction(event) {
  const actionButton = event.target.closest("[data-memory-action]");
  if (!actionButton) return;
  if (!canEditActiveTrip()) {
    showToast("這趟旅程目前是唯讀權限，無法修改回憶。", "error");
    return;
  }
  const action = actionButton.getAttribute("data-memory-action");
  if (action === "create") {
    openMemoryMomentModal();
    return;
  }
  const memoryId = actionButton.getAttribute("data-memory-id");
  if (!memoryId) return;
  if (action === "edit") {
    openMemoryMomentModal(memoryId);
    return;
  }

  const trip = trips.find(item => item.id === activeTripId);
  if (!trip) return;
  const diary = ensureDiaryState(trip);
  if (action === "toggle") {
    diary.memories = diary.memories.map(memory => memory.id === memoryId
      ? { ...memory, includedInStory: !memory.includedInStory, updatedAt: new Date().toISOString() }
      : memory);
    trip.diary = diary;
    persistTrips();
    renderMemoryMoments(trip, diary);
    return;
  }
  if (action === "delete" && confirm("確定要刪除這個記憶片段嗎？刪除後無法復原。")) {
    diary.memories = diary.memories.filter(memory => memory.id !== memoryId);
    trip.diary = diary;
    persistTrips();
    renderMemoryMoments(trip, diary);
    showToast("記憶片段已刪除。", "info");
  }
}

function composeDiaryFromSelectedMemories() {
  const trip = trips.find(item => item.id === activeTripId);
  const textarea = document.getElementById("ws-diary-text");
  if (!trip || !textarea) return;
  const selected = getSortedMemoryMoments(ensureDiaryState(trip)).filter(memory => memory.includedInStory);
  if (!selected.length) {
    showToast("請先選擇要收進主要回憶的片段。", "info");
    return;
  }
  const assembled = selected.map(memory => {
    const heading = [`DAY ${memory.day}`, memory.time, memory.scheduleTitle || memory.location].filter(Boolean).join(" · ");
    return `${heading}\n${memory.note}`;
  }).join("\n\n");
  const current = textarea.value.trim();
  if (current.includes(assembled)) {
    showToast("這些片段已經整理到文章裡了。", "info");
    return;
  }
  textarea.value = current ? `${current}\n\n${assembled}` : assembled;
  updateDiaryPreview();
  showToast("已依時間把片段整理到文章，仍可自由修改文字。", "success");
}

function renderWorkspaceDiary() {
  const trip = trips.find(t => t.id === activeTripId);
  if (!trip) return;

  const diary = ensureDiaryState(trip);

  document.getElementById("ws-diary-text").value = diary.content || "";
  document.getElementById("ws-diary-weather").value = diary.weather || "晴天";
  document.getElementById("ws-diary-companion").value = diary.companion || trip.companion || "";
  document.getElementById("ws-diary-cost").value = diary.cost || 0;
  document.getElementById("ws-diary-story-title").value = diary.storyTitle || trip.title || "旅途片刻";
  document.getElementById("ws-diary-location").value = diary.locationTag || trip.location || "";
  document.getElementById("ws-diary-hashtags").value = JSON.stringify(diary.hashtags || []);
  document.getElementById("ws-diary-status").value = diary.status || "draft";
  renderDiaryPublicationState(diary);

  // 圖片預覽
  const preview = document.getElementById("ws-diary-preview-img");
  const placeholder = document.getElementById("ws-diary-upload-placeholder");
  const imgUrl = diary.image || trip.image;
  
  if (imgUrl) {
    preview.src = imgUrl;
    preview.style.display = "block";
    preview.classList.add("active");
    placeholder.style.display = "none";
    document.getElementById("ws-diary-image-base64").value = imgUrl;
  } else {
    preview.style.display = "none";
    preview.classList.remove("active");
    placeholder.style.display = "flex";
    document.getElementById("ws-diary-image-base64").value = "";
  }

  setDiaryRating(diary.rating || 5);
  setDiaryMode(diary.mode || "post", { skipPreview: true });
  renderDiaryHashtagChips(trip, diary);
  renderMemoryMoments(trip, diary);
  switchDiaryView(activeDiaryView);
  updateDiaryPreview();
  refreshDiaryEditPermissions();
}

function renderDiaryPublicationState(diary) {
  const note = document.getElementById("ws-diary-status-note");
  const saveButton = document.getElementById("ws-diary-save-btn");
  if (!note || !saveButton) return;

  const status = ["draft", "private", "published"].includes(diary?.status)
    ? diary.status
    : "draft";
  const labels = {
    draft: "草稿只供可編輯成員整理，訪客不會看見。",
    private: "私人完成會同步給旅程 Owner／Editor，但不會顯示於免登入分享。",
    published: "已發布；Owner 仍需在免登入分享設定中勾選「旅程回憶」，訪客才會看見。"
  };
  note.textContent = labels[status];
  note.dataset.tone = status;
  saveButton.textContent = status === "published" ? "更新已發布回憶" : "儲存回憶";
}

async function handleDiaryImageFile(file) {
  if (!file?.type?.startsWith("image/")) {
    showToast("請選擇圖片檔案。", "error");
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    showToast("回憶封面請勿超過 5 MB。", "error");
    return;
  }
  return handleImageUpload(file, "ws-diary-image-base64", "ws-diary-preview-img", "ws-diary-upload-placeholder", {
    maxDimension: 1600,
    quality: 0.8,
    onApplied: updateDiaryPreview
  });
}

function setDiaryRating(rating) {
  document.getElementById("ws-diary-rating-val").value = rating;
  const stars = document.querySelectorAll("#ws-diary-rating-stars .ws-star");
  stars.forEach(star => {
    const starVal = parseInt(star.getAttribute("data-ws-rating"));
    if (starVal <= rating) {
      star.classList.add("active");
    } else {
      star.classList.remove("active");
    }
  });
}

function setDiaryMode(mode, options = {}) {
  const safeMode = mode === "story" ? "story" : "post";
  const workspace = document.getElementById("ws-diary-workspace");
  if (workspace) {
    workspace.dataset.diaryMode = safeMode;
  }

  document.querySelectorAll(".diary-mode-btn").forEach(btn => {
    btn.classList.toggle("active", btn.getAttribute("data-diary-mode") === safeMode);
  });

  const formatBadge = document.getElementById("ws-diary-format-badge");
  const previewModePill = document.getElementById("ws-diary-preview-mode-pill");
  if (formatBadge) {
    formatBadge.innerText = safeMode === "story" ? "IG 限動 9:16" : "IG 貼文 4:5";
  }
  if (previewModePill) {
    previewModePill.innerText = safeMode === "story" ? "限動預覽" : "貼文預覽";
  }

  const postPreview = document.getElementById("ws-diary-post-preview");
  const storyPreview = document.getElementById("ws-diary-story-preview");
  if (postPreview && storyPreview) {
    postPreview.classList.toggle("active", safeMode === "post");
    storyPreview.classList.toggle("active", safeMode === "story");
  }

  if (!options.skipPreview) {
    updateDiaryPreview();
  }
}

function getDiaryHashtagsFromField() {
  try {
    return JSON.parse(document.getElementById("ws-diary-hashtags").value || "[]");
  } catch (error) {
    return [];
  }
}

function setDiaryHashtags(tags) {
  const normalized = [...new Set((tags || []).map(tag => normalizeDiaryHashtag(tag)).filter(Boolean))];
  document.getElementById("ws-diary-hashtags").value = JSON.stringify(normalized);
  return normalized;
}

function renderDiaryHashtagChips(trip, diary = ensureDiaryState(trip)) {
  const selectedTags = setDiaryHashtags(diary.hashtags || getDiaryHashtagsFromField());
  const selectedContainer = document.getElementById("ws-diary-selected-tags");
  const suggestedContainer = document.getElementById("ws-diary-suggested-tags");
  const suggestions = buildDiarySuggestedHashtags(trip, {
    ...diary,
    hashtags: selectedTags,
    content: document.getElementById("ws-diary-text").value.trim() || diary.content || "",
    locationTag: document.getElementById("ws-diary-location").value.trim() || diary.locationTag || trip.location || "",
    weather: document.getElementById("ws-diary-weather").value || diary.weather || "晴天"
  });

  selectedContainer.innerHTML = selectedTags.length > 0
    ? selectedTags.map(tag => `
        <button type="button" class="diary-chip selected" data-diary-remove-tag="${escapeHTML(tag)}">
          #${escapeHTML(tag)}<span class="diary-chip-remove">✕</span>
        </button>
      `).join("")
    : `<span style="font-size:0.82rem; color:var(--text-secondary);">尚未加入 hashtag，可從下方建議快速選。</span>`;

  suggestedContainer.innerHTML = suggestions.length > 0
    ? suggestions.map(tag => `
        <button type="button" class="diary-chip" data-diary-add-tag="${escapeHTML(tag)}">#${escapeHTML(tag)}</button>
      `).join("")
    : `<span style="font-size:0.82rem; color:var(--text-secondary);">目前沒有可建議的 hashtag。</span>`;

  selectedContainer.querySelectorAll("[data-diary-remove-tag]").forEach(btn => {
    btn.addEventListener("click", () => removeDiaryHashtag(btn.getAttribute("data-diary-remove-tag")));
  });
  suggestedContainer.querySelectorAll("[data-diary-add-tag]").forEach(btn => {
    btn.addEventListener("click", () => addDiaryHashtag(btn.getAttribute("data-diary-add-tag")));
  });
}

function addDiaryHashtag(tag) {
  const normalized = normalizeDiaryHashtag(tag);
  if (!normalized) return;

  const trip = trips.find(t => t.id === activeTripId);
  if (!trip) return;

  const currentTags = getDiaryHashtagsFromField();
  if (currentTags.includes(normalized)) return;

  const nextTags = setDiaryHashtags([...currentTags, normalized]);
  trip.diary = { ...ensureDiaryState(trip), hashtags: nextTags };
  renderDiaryHashtagChips(trip, trip.diary);
  updateDiaryPreview();
}

function removeDiaryHashtag(tag) {
  const trip = trips.find(t => t.id === activeTripId);
  if (!trip) return;

  const nextTags = setDiaryHashtags(getDiaryHashtagsFromField().filter(item => item !== tag));
  trip.diary = { ...ensureDiaryState(trip), hashtags: nextTags };
  renderDiaryHashtagChips(trip, trip.diary);
  updateDiaryPreview();
}

function handleDiaryHashtagAdd() {
  const input = document.getElementById("ws-diary-hashtag-input");
  const normalized = normalizeDiaryHashtag(input.value);
  if (!normalized) {
    showToast("請先輸入 hashtag 內容。", "info");
    return;
  }

  addDiaryHashtag(normalized);
  input.value = "";
}

function insertDiarySnippet(type) {
  const textarea = document.getElementById("ws-diary-text");
  if (!textarea) return;

  const snippets = {
    location: `📍 ${document.getElementById("ws-diary-location").value.trim() || "旅行地點"}`,
    cost: `💰 這趟旅程總花費約 NT$ ${(parseInt(document.getElementById("ws-diary-cost").value) || 0).toLocaleString()}`,
    weather: `☀️ 旅途天氣：${document.getElementById("ws-diary-weather").value || "晴天"}`,
    companion: `👥 同行旅伴：${document.getElementById("ws-diary-companion").value.trim() || "旅伴"}`
  };

  const snippet = snippets[type];
  if (!snippet) return;

  const current = textarea.value.trim();
  textarea.value = current ? `${current}\n${snippet}` : snippet;
  updateDiaryPreview();
}

function updateDiaryPreview() {
  const trip = trips.find(t => t.id === activeTripId);
  if (!trip) return;

  const diary = ensureDiaryState(trip);
  const mode = document.querySelector(".diary-mode-btn.active")?.getAttribute("data-diary-mode") || diary.mode || "post";
  const content = document.getElementById("ws-diary-text").value.trim() || diary.content || "寫下一段讓人想收藏的旅行片刻，右邊就會出現貼文預覽。";
  const locationTag = document.getElementById("ws-diary-location").value.trim() || diary.locationTag || trip.location || "旅行地點";
  const storyTitle = document.getElementById("ws-diary-story-title").value.trim() || diary.storyTitle || trip.title || "旅途片刻";
  const weather = document.getElementById("ws-diary-weather").value || diary.weather || "晴天";
  const companion = document.getElementById("ws-diary-companion").value.trim() || diary.companion || trip.companion || "旅伴";
  const cost = parseInt(document.getElementById("ws-diary-cost").value) || diary.cost || 0;
  const image = document.getElementById("ws-diary-image-base64").value || diary.image || trip.image || "";
  const hashtags = getDiaryHashtagsFromField();
  const logoName = localStorage.getItem("voyage_logo_text") || "悠遊小本本";

  setDiaryMode(mode, { skipPreview: true });

  document.getElementById("ws-diary-post-account").innerText = logoName;
  document.getElementById("ws-diary-post-location").innerText = locationTag;
  document.getElementById("ws-diary-post-caption").innerText = content;
  document.getElementById("ws-diary-post-meta").innerText = `${weather} · ${companion} · 推薦 ${parseInt(document.getElementById("ws-diary-rating-val").value) || diary.rating || 5} 星`;
  document.getElementById("ws-diary-post-likes").innerText = storyTitle || trip.title || "這趟旅程值得收藏";

  document.getElementById("ws-diary-story-account").innerText = logoName;
  document.getElementById("ws-diary-story-location").innerText = locationTag;
  document.getElementById("ws-diary-story-headline").innerText = storyTitle;
  document.getElementById("ws-diary-story-caption").innerText = content;
  document.getElementById("ws-diary-story-weather").innerText = weather.startsWith("☀") || weather.startsWith("☁") || weather.startsWith("🌧") || weather.startsWith("❄") || weather.startsWith("💨") ? weather : `☀️ ${weather}`;
  document.getElementById("ws-diary-story-cost").innerText = `💰 NT$${cost.toLocaleString()}`;
  document.getElementById("ws-diary-story-companion").innerText = `👥 ${companion}`;

  const postTagsMarkup = hashtags.map(tag => `<span class="diary-preview-tag">#${escapeHTML(tag)}</span>`).join("");
  const storyTagsMarkup = hashtags.slice(0, 5).map(tag => `<span class="diary-preview-tag">#${escapeHTML(tag)}</span>`).join("");
  document.getElementById("ws-diary-post-tags").innerHTML = postTagsMarkup;
  document.getElementById("ws-diary-story-tags").innerHTML = storyTagsMarkup;

  const postImage = document.getElementById("ws-diary-post-image");
  const storyImage = document.getElementById("ws-diary-story-image");
  if (image) {
    postImage.src = image;
    storyImage.src = image;
    postImage.dataset.mediaRef = image;
    storyImage.dataset.mediaRef = image;
    window.VoyageMedia?.resolveMediaElements?.(postImage);
    window.VoyageMedia?.resolveMediaElements?.(storyImage);
  } else {
    postImage.removeAttribute("src");
    storyImage.removeAttribute("src");
    delete postImage.dataset.mediaRef;
    delete storyImage.dataset.mediaRef;
  }

  renderDiaryHashtagChips(trip, {
    ...diary,
    hashtags,
    content,
    locationTag,
    weather
  });
}

function getDiaryExportData() {
  const trip = trips.find(item => item.id === activeTripId);
  if (!trip) return null;
  const diary = ensureDiaryState(trip);
  const fieldValue = (id) => document.getElementById(id)?.value?.trim?.() || "";
  return {
    mode: document.querySelector(".diary-mode-btn.active")?.getAttribute("data-diary-mode") === "story" ? "story" : "post",
    account: localStorage.getItem("voyage_logo_text") || "悠遊小本本",
    title: fieldValue("ws-diary-story-title") || diary.storyTitle || trip.title || "旅途片刻",
    location: fieldValue("ws-diary-location") || diary.locationTag || trip.location || "旅行地點",
    content: fieldValue("ws-diary-text") || diary.content || "這趟旅程，值得好好記住。",
    weather: document.getElementById("ws-diary-weather")?.value || diary.weather || "晴天",
    companion: fieldValue("ws-diary-companion") || diary.companion || trip.companion || "旅伴",
    cost: parseInt(document.getElementById("ws-diary-cost")?.value) || diary.cost || 0,
    rating: parseInt(document.getElementById("ws-diary-rating-val")?.value) || diary.rating || 5,
    image: document.getElementById("ws-diary-image-base64")?.value || diary.image || trip.image || "",
    hashtags: getDiaryHashtagsFromField().slice(0, 6)
  };
}

function diaryCanvasRoundedPath(context, x, y, width, height, radius) {
  const safeRadius = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + safeRadius, y);
  context.arcTo(x + width, y, x + width, y + height, safeRadius);
  context.arcTo(x + width, y + height, x, y + height, safeRadius);
  context.arcTo(x, y + height, x, y, safeRadius);
  context.arcTo(x, y, x + width, y, safeRadius);
  context.closePath();
}

function drawDiaryCoverImage(context, image, x, y, width, height, radius = 0) {
  context.save();
  if (radius) {
    diaryCanvasRoundedPath(context, x, y, width, height, radius);
    context.clip();
  }
  if (!image) {
    const fallback = context.createLinearGradient(x, y, x + width, y + height);
    fallback.addColorStop(0, "#efb28f");
    fallback.addColorStop(0.52, "#d96a3c");
    fallback.addColorStop(1, "#6f4a3d");
    context.fillStyle = fallback;
    context.fillRect(x, y, width, height);
    context.restore();
    return;
  }
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const sourceWidth = width / scale;
  const sourceHeight = height / scale;
  const sourceX = (image.naturalWidth - sourceWidth) / 2;
  const sourceY = (image.naturalHeight - sourceHeight) / 2;
  context.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, x, y, width, height);
  context.restore();
}

function drawDiaryWrappedText(context, text, x, y, maxWidth, lineHeight, maxLines) {
  const paragraphs = String(text || "").split(/\r?\n/);
  const lines = [];
  paragraphs.forEach((paragraph, paragraphIndex) => {
    let line = "";
    Array.from(paragraph || " ").forEach(character => {
      const candidate = `${line}${character}`;
      if (line && context.measureText(candidate).width > maxWidth) {
        lines.push(line.trimEnd());
        line = character;
      } else {
        line = candidate;
      }
    });
    if (line.trim() || paragraphIndex < paragraphs.length - 1) lines.push(line.trimEnd());
  });
  const visible = lines.slice(0, maxLines);
  if (lines.length > maxLines && visible.length) {
    let finalLine = visible[visible.length - 1];
    while (finalLine && context.measureText(`${finalLine}…`).width > maxWidth) finalLine = finalLine.slice(0, -1);
    visible[visible.length - 1] = `${finalLine}…`;
  }
  visible.forEach((line, index) => context.fillText(line, x, y + (index * lineHeight)));
  return y + (visible.length * lineHeight);
}

function drawDiaryChip(context, label, x, y, options = {}) {
  const horizontalPadding = options.padding || 22;
  const height = options.height || 54;
  const width = context.measureText(label).width + (horizontalPadding * 2);
  diaryCanvasRoundedPath(context, x, y, width, height, height / 2);
  context.fillStyle = options.background || "rgba(255,255,255,0.88)";
  context.fill();
  context.fillStyle = options.color || "#3f3028";
  context.fillText(label, x + horizontalPadding, y + height * 0.68);
  return width;
}

async function loadDiaryExportImage(source) {
  if (!source) return Promise.resolve(null);
  const resolvedSource = await window.VoyageMedia?.resolveMediaReference?.(source) || source;
  return new Promise(resolve => {
    const image = new Image();
    if (/^https?:\/\//i.test(resolvedSource)) image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = resolvedSource;
  });
}

async function buildDiaryExportCanvas(data) {
  const isStory = data.mode === "story";
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = isStory ? 1920 : 1350;
  const context = canvas.getContext("2d");
  const fontFamily = '"Noto Sans TC", "Microsoft JhengHei", sans-serif';
  const image = await loadDiaryExportImage(data.image);
  if (data.image && !image) {
    const imageError = new Error("回憶封面無法安全讀取。");
    imageError.name = "DiaryImageError";
    throw imageError;
  }

  context.fillStyle = "#fbf7f2";
  context.fillRect(0, 0, canvas.width, canvas.height);

  if (isStory) {
    drawDiaryCoverImage(context, image, 0, 0, canvas.width, canvas.height);
    const overlay = context.createLinearGradient(0, 260, 0, canvas.height);
    overlay.addColorStop(0, "rgba(26,18,15,0.08)");
    overlay.addColorStop(0.5, "rgba(26,18,15,0.18)");
    overlay.addColorStop(1, "rgba(26,18,15,0.92)");
    context.fillStyle = overlay;
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.fillStyle = "#ffffff";
    context.font = `700 32px ${fontFamily}`;
    context.fillText(data.account, 78, 112);
    context.font = `500 25px ${fontFamily}`;
    context.fillStyle = "rgba(255,255,255,0.82)";
    context.fillText("TRIP MEMORY", 78, 154);

    context.font = `700 27px ${fontFamily}`;
    drawDiaryChip(context, `📍 ${data.location}`, 72, 870, { height: 58 });
    context.fillStyle = "#ffffff";
    context.font = `800 72px ${fontFamily}`;
    let cursorY = drawDiaryWrappedText(context, data.title, 72, 1015, 920, 88, 3) + 24;
    context.font = `500 34px ${fontFamily}`;
    context.fillStyle = "rgba(255,255,255,0.9)";
    cursorY = drawDiaryWrappedText(context, data.content, 72, cursorY, 920, 52, 6) + 30;
    context.font = `700 25px ${fontFamily}`;
    let chipX = 72;
    [`${data.weather}`, `NT$${Number(data.cost).toLocaleString()}`, `${data.rating} 星`].forEach(label => {
      const chipWidth = drawDiaryChip(context, label, chipX, Math.min(cursorY, 1690), {
        height: 52,
        background: "rgba(255,255,255,0.18)",
        color: "#ffffff"
      });
      chipX += chipWidth + 14;
    });
    context.font = `600 25px ${fontFamily}`;
    context.fillStyle = "rgba(255,255,255,0.86)";
    const tags = data.hashtags.map(tag => `#${tag}`).join("   ");
    if (tags) context.fillText(tags, 72, 1818);
  } else {
    context.fillStyle = "#2f241f";
    context.font = `800 34px ${fontFamily}`;
    context.fillText(data.account, 82, 86);
    context.font = `500 25px ${fontFamily}`;
    context.fillStyle = "#8a7569";
    context.fillText(data.location, 82, 124);
    drawDiaryCoverImage(context, image, 60, 160, 960, 550, 36);

    context.fillStyle = "#2f241f";
    context.font = `800 46px ${fontFamily}`;
    let cursorY = drawDiaryWrappedText(context, data.title, 72, 790, 936, 58, 2) + 18;
    context.font = `500 29px ${fontFamily}`;
    context.fillStyle = "#5f5048";
    cursorY = drawDiaryWrappedText(context, data.content, 72, cursorY, 936, 44, 4) + 24;
    context.font = `700 24px ${fontFamily}`;
    context.fillStyle = "#9a4b2b";
    const tags = data.hashtags.map(tag => `#${tag}`).join("  ");
    if (tags) drawDiaryWrappedText(context, tags, 72, cursorY, 936, 36, 2);
    context.strokeStyle = "rgba(114,84,68,0.16)";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(72, 1244);
    context.lineTo(1008, 1244);
    context.stroke();
    context.font = `600 24px ${fontFamily}`;
    context.fillStyle = "#7f6b60";
    context.fillText(`${data.weather}  ·  ${data.companion}  ·  推薦 ${data.rating} 星`, 72, 1295);
    context.textAlign = "right";
    context.fillText(`NT$${Number(data.cost).toLocaleString()}`, 1008, 1295);
    context.textAlign = "left";
  }
  return canvas;
}

function diaryCanvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("圖片產生失敗。")), "image/png");
    } catch (error) {
      reject(error);
    }
  });
}

function getDiaryExportFilename(data) {
  const safeTitle = String(data.title || "旅程回憶")
    .replace(/[\\/:*?"<>|]/g, "-")
    .replace(/\s+/g, "-")
    .slice(0, 48);
  return `${safeTitle || "旅程回憶"}-${data.mode === "story" ? "9x16" : "4x5"}.png`;
}

function downloadDiaryBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function setDiaryExportBusy(isBusy, message = "") {
  ["ws-diary-download-btn", "ws-diary-share-image-btn"].forEach(id => {
    const button = document.getElementById(id);
    if (button) button.disabled = isBusy;
  });
  const status = document.getElementById("ws-diary-export-status");
  if (status && message) status.textContent = message;
}

async function exportDiaryImage(action = "download") {
  const data = getDiaryExportData();
  if (!data) return;
  setDiaryExportBusy(true, "正在產生高畫質回憶圖卡……");
  try {
    const canvas = await buildDiaryExportCanvas(data);
    const blob = await diaryCanvasToBlob(canvas);
    const filename = getDiaryExportFilename(data);
    const file = typeof File === "function" ? new File([blob], filename, { type: "image/png" }) : null;
    let canShareFile = false;
    if (action === "share" && file && typeof navigator.share === "function" && typeof navigator.canShare === "function") {
      try {
        canShareFile = navigator.canShare({ files: [file] });
      } catch (error) {
        canShareFile = false;
      }
    }
    if (canShareFile) {
      await navigator.share({ title: data.title, text: `${data.title}｜旅程回憶`, files: [file] });
      setDiaryExportBusy(false, "回憶圖卡已交給系統分享選單。");
      return;
    }
    downloadDiaryBlob(blob, filename);
    setDiaryExportBusy(false, action === "share" ? "此裝置不支援直接分享，已改為下載 PNG。" : "高畫質 PNG 已下載。");
  } catch (error) {
    if (error?.name === "AbortError") {
      setDiaryExportBusy(false, "已取消分享，沒有下載或送出任何內容。");
      return;
    }
    const isImageError = error?.name === "SecurityError" || error?.name === "DiaryImageError";
    setDiaryExportBusy(false, isImageError
      ? "外部圖片禁止匯出，請重新上傳封面照片後再試一次。"
      : "圖卡產生失敗，請稍後再試。");
    showToast(isImageError ? "請重新上傳封面照片後再匯出。" : "回憶圖卡產生失敗。", "error");
  }
}

function handleDiaryImportCost() {
  const trip = trips.find(t => t.id === activeTripId);
  if (trip) {
    // 預算總和
    const totalExp = (trip.ledger || []).reduce((sum, item) => sum + (parseInt(item.cost) || 0), 0);
    const totalAdv = (trip.advances || []).reduce((sum, item) => sum + (parseInt(item.amount) || 0), 0);
    const grandCost = Math.max(totalExp, totalAdv);
    
    document.getElementById("ws-diary-cost").value = grandCost;
    updateDiaryPreview();
    showToast(`成功導入此行程預算總支出 $${grandCost.toLocaleString()} 元！`, "success");
  }
}

function handleDiarySave() {
  const trip = trips.find(t => t.id === activeTripId);
  if (!trip) return;
  if (!canEditActiveTrip()) {
    showToast("你目前只有查看權限，不能修改旅程回憶。", "error");
    return;
  }

  const mode = document.querySelector(".diary-mode-btn.active")?.getAttribute("data-diary-mode") || "post";
  const content = document.getElementById("ws-diary-text").value.trim();
  const weather = document.getElementById("ws-diary-weather").value;
  const companion = document.getElementById("ws-diary-companion").value.trim();
  const cost = parseInt(document.getElementById("ws-diary-cost").value) || 0;
  const rating = parseInt(document.getElementById("ws-diary-rating-val").value) || 5;
  const image = document.getElementById("ws-diary-image-base64").value;
  const storyTitle = document.getElementById("ws-diary-story-title").value.trim();
  const locationTag = document.getElementById("ws-diary-location").value.trim();
  const hashtags = getDiaryHashtagsFromField();
  const requestedStatus = document.getElementById("ws-diary-status").value;
  const status = ["draft", "private", "published"].includes(requestedStatus)
    ? requestedStatus
    : "draft";
  const savedAt = new Date().toISOString();
  const previousDiary = ensureDiaryState(trip);

  if (!content) {
    showToast("請填寫日記內容！", "error");
    return;
  }

  trip.diary = {
    ...previousDiary,
    content,
    weather,
    companion,
    cost,
    rating,
    image,
    mode,
    storyTitle,
    locationTag,
    hashtags,
    status,
    publishedAt: status === "published" ? previousDiary.publishedAt || savedAt : null,
    updatedAt: savedAt
  };
  
  // 同步更新 trip 的基本數值，以更新儀表板顯示
  trip.rating = rating;
  if (image) trip.image = image;

  persistTrips();
  const savedMessages = {
    draft: "旅程回憶草稿已儲存！",
    private: "旅程回憶已設為私人完成。",
    published: "旅程回憶已發布；訪客權限仍由分享設定控制。"
  };
  showToast(savedMessages[status], "success");
  renderWorkspaceDiary();
}


// ==================== WORKSPACE E: 票券憑證與備忘錄 ====================
function renderWorkspaceVouchers() {
  const trip = trips.find(t => t.id === activeTripId);
  if (!trip) return;

  const vouchers = trip.vouchers || [];
  const grid = document.getElementById("ws-vouchers-grid");
  grid.innerHTML = "";

  vouchers.forEach(v => {
    const card = document.createElement("div");
    card.className = "voucher-card";
    
    // 依類別設定對應的 class
    let catClass = "cat-memo";
    if (v.category === "機票") catClass = "cat-flight";
    else if (v.category === "住宿") catClass = "cat-hotel";
    else if (v.category === "租車/車票") catClass = "cat-transport";
    else if (v.category === "景點門票") catClass = "cat-ticket";

    let filePreviewHtml = "";
    if (v.fileData) {
      if (v.fileType && v.fileType.startsWith("image/")) {
        filePreviewHtml = `
          <div class="voucher-preview-box" onclick="openLightbox('${v.fileData}')">
            <img src="${v.fileData}" alt="${escapeHTML(v.title)}">
          </div>
        `;
      } else if (v.fileType === "application/pdf" || (v.fileData.startsWith("data:application/pdf"))) {
        filePreviewHtml = `
          <div class="voucher-preview-box" onclick="openPDFInNewTab('${v.fileData}')">
            <div class="voucher-pdf-box">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--danger)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
              <span style="font-size:0.8rem; font-weight:600; color:var(--text-primary); max-width: 90%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${escapeHTML(v.fileName || 'PDF 檔案')}</span>
              <span style="font-size:0.7rem; color:var(--text-secondary);">📄 點擊開啟 PDF 文件</span>
            </div>
          </div>
        `;
      }
    }

    card.innerHTML = `
      <div class="voucher-header">
        <div class="voucher-title">${escapeHTML(v.title)}</div>
        <span class="voucher-badge ${catClass}">${v.category}</span>
      </div>
      ${v.date ? `
      <div class="voucher-date">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
        <span>${v.date}</span>
      </div>` : ''}
      ${v.notes ? `<div class="voucher-notes">${escapeHTML(v.notes)}</div>` : ''}
      ${normalizeExternalUrl(v.link || v.bookingUrl || "") ? `<div class="voucher-link-row"><span>🔗</span><a class="voucher-link-btn" href="${escapeHTML(normalizeExternalUrl(v.link || v.bookingUrl || ""))}" target="_blank" rel="noopener noreferrer">查看訂單 / 連結</a></div>` : ''}
      ${filePreviewHtml}
      <div style="display:flex; justify-content:flex-end; gap:0.5rem; margin-top:auto; padding-top:0.5rem; border-top:1px solid var(--border-color);">
        <button class="btn btn-secondary" style="font-size:0.75rem; padding:0.35rem 0.65rem;" onclick="openVoucherModal(${v.id})">✏️ 編輯</button>
        <button class="btn btn-secondary" style="font-size:0.75rem; padding:0.35rem 0.65rem; color:var(--danger); border-color:rgba(169, 74, 66, 0.2);" onclick="deleteVoucherItem(${v.id})">🗑️ 刪除</button>
      </div>
    `;

    grid.appendChild(card);
  });

  if (vouchers.length === 0) {
    grid.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 3rem; color: var(--text-secondary);">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="opacity: 0.5; margin-bottom: 0.75rem;"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="12" y1="18" x2="12" y2="12"></line><line x1="9" y1="15" x2="15" y2="15"></line></svg>
        <p>目前尚無票券憑證與備忘錄。</p>
        <p style="font-size: 0.8rem; opacity: 0.8; margin-top: 0.25rem;">您可以上傳機票、住宿預訂截圖、PDF 憑證等重要資料，方便隨時查找。</p>
      </div>
    `;
  }
}

// 憑證 Modal 動作
function syncVoucherFlightSectionVisibility() {
  const category = document.getElementById("v-category");
  const flightSection = document.getElementById("v-flight-details-container");
  if (!category || !flightSection) return;

  flightSection.hidden = category.value !== "機票";
}

window.openVoucherModal = function(id = null) {
  const modal = document.getElementById("voucher-modal");
  const form = document.getElementById("voucher-form");
  const title = document.getElementById("voucher-modal-title");
  
  form.reset();
  
  // 清除預覽資訊
  document.getElementById("v-id").value = "";
  document.getElementById("v-file-data").value = "";
  document.getElementById("v-file-name").value = "";
  document.getElementById("v-file-type").value = "";
  
  const previewContainer = document.getElementById("v-file-preview-container");
  previewContainer.style.display = "none";
  previewContainer.innerHTML = "";
  
  if (id) {
    title.innerText = "編輯票券憑證與備忘";
    const trip = trips.find(t => t.id === activeTripId);
    if (trip && trip.vouchers) {
      const v = trip.vouchers.find(item => item.id === id);
      if (v) {
        document.getElementById("v-id").value = v.id;
        document.getElementById("v-title").value = v.title;
        document.getElementById("v-category").value = v.category;
        document.getElementById("v-date").value = v.date || "";
        document.getElementById("v-notes").value = v.notes || "";
        document.getElementById("v-link").value = v.link || v.bookingUrl || "";
        
        if (v.fileData) {
          document.getElementById("v-file-data").value = v.fileData;
          document.getElementById("v-file-name").value = v.fileName || "";
          document.getElementById("v-file-type").value = v.fileType || "";
          showVoucherFilePreview(v.fileName, v.fileSizeStr || "", v.fileType, v.fileData);
        }
      }
    }
  } else {
    title.innerText = "新增票券憑證與備忘";
  }

  syncVoucherFlightSectionVisibility();
  
  modal.classList.add("active");
};

function closeVoucherModal() {
  document.getElementById("voucher-modal").classList.remove("active");
}

// 處理憑證上傳
async function handleVoucherFileUpload(file) {
  if (!file) return;

  if (file.type?.startsWith("image/")) {
    try {
      const result = await window.VoyageMedia.processImageFile(file, {
        ...getActiveMediaCloudContext(),
        maxDimension: 1200,
        quality: 0.75
      });
      document.getElementById("v-file-data").value = result.reference;
      document.getElementById("v-file-name").value = file.name || "image.jpg";
      document.getElementById("v-file-type").value = result.mimeType;
      showVoucherFilePreview(file.name || "image.jpg", formatBytes(result.blob.size), result.mimeType, result.reference);
      window.VoyageMedia?.resolveMediaElements?.(document.getElementById("v-file-preview-container"));
      showToast("圖片憑證已載入。", "success");
    } catch (error) {
      showToast(error?.message || "圖片憑證處理失敗。", "error");
    }
    return;
  }
  
  // PDF 檔案限制 1.5MB 以內
  if (file.type === "application/pdf") {
    if (file.size > 1.5 * 1024 * 1024) {
      showToast("PDF 檔案過大！請上傳小於 1.5MB 的 PDF 檔案。", "error");
      return;
    }
    
    // 讀取為 Base64
    const reader = new FileReader();
    reader.onload = function(e) {
      const dataUrl = e.target.result;
      const sizeStr = formatBytes(file.size);
      
      document.getElementById("v-file-data").value = dataUrl;
      document.getElementById("v-file-name").value = file.name;
      document.getElementById("v-file-type").value = file.type;
      
      showVoucherFilePreview(file.name, sizeStr, file.type, dataUrl);
      showToast("PDF 憑證讀取成功！", "success");
    };
    reader.readAsDataURL(file);
  } 
  // 圖片檔案：自動壓縮處理
  else if (file.type.startsWith("image/")) {
    const reader = new FileReader();
    reader.onload = function(event) {
      const img = new Image();
      img.src = event.target.result;
      img.onload = function() {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;
        
        // 限制寬高最高 1200px
        const max_size = 1200;
        if (width > max_size || height > max_size) {
          if (width > height) {
            height *= max_size / width;
            width = max_size;
          } else {
            width *= max_size / height;
            height = max_size;
          }
        }
        
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        
        // 以 JPEG 0.7 壓縮
        const compressedDataUrl = canvas.toDataURL("image/jpeg", 0.7);
        
        // 計算壓縮後的大小
        const compressedSize = Math.round((compressedDataUrl.length - 22) * 3 / 4);
        const sizeStr = formatBytes(compressedSize);
        
        document.getElementById("v-file-data").value = compressedDataUrl;
        document.getElementById("v-file-name").value = file.name;
        document.getElementById("v-file-type").value = "image/jpeg";
        
        showVoucherFilePreview(file.name, sizeStr, "image/jpeg", compressedDataUrl);
        showToast("圖片憑證已成功壓縮並讀取！", "success");
      };
    };
    reader.readAsDataURL(file);
  } else {
    showToast("不支援的檔案格式！請上傳圖片或 PDF 檔案。", "error");
  }
}

// 顯示預覽 UI
function showVoucherFilePreview(name, sizeStr, type, dataUrl) {
  const container = document.getElementById("v-file-preview-container");
  container.style.display = "flex";
  
  let thumbnailHtml = "";
  if (type.startsWith("image/")) {
    thumbnailHtml = `<img src="${dataUrl}" class="file-preview-thumbnail" alt="預覽">`;
  } else {
    // PDF icon
    thumbnailHtml = `
      <div class="file-preview-thumbnail" style="display:flex; align-items:center; justify-content:center; background:rgba(239, 68, 68, 0.1); color:#ef4444;">
        <span style="font-size:0.8rem; font-weight:bold;">PDF</span>
      </div>
    `;
  }
  
  container.innerHTML = `
    ${thumbnailHtml}
    <div class="file-preview-info">
      <div class="file-preview-name">${escapeHTML(name)}</div>
      <div class="file-preview-size">${sizeStr}</div>
    </div>
    <button type="button" class="file-preview-remove" onclick="removeVoucherFilePreview()">✕</button>
  `;
}

window.removeVoucherFilePreview = function() {
  const container = document.getElementById("v-file-preview-container");
  container.style.display = "none";
  container.innerHTML = "";
  
  document.getElementById("v-file-data").value = "";
  document.getElementById("v-file-name").value = "";
  document.getElementById("v-file-type").value = "";
  
  // 清除 file input 的值以允許重複選擇同一個檔案
  document.getElementById("v-file-input").value = "";
};

// 提交憑證表單
function handleVoucherSubmit(e) {
  e.preventDefault();
  
  const trip = trips.find(t => t.id === activeTripId);
  if (!trip) return;
  
  const idVal = document.getElementById("v-id").value;
  const title = document.getElementById("v-title").value.trim();
  const category = document.getElementById("v-category").value;
  const date = document.getElementById("v-date").value;
  const notes = document.getElementById("v-notes").value.trim();
  const rawLink = document.getElementById("v-link").value.trim();
  const link = normalizeExternalUrl(rawLink);
  const fileData = document.getElementById("v-file-data").value;
  const fileName = document.getElementById("v-file-name").value;
  const fileType = document.getElementById("v-file-type").value;
  
  if (!title) {
    showToast("請填寫憑證名稱！", "error");
    return;
  }
  
  if (rawLink && !link) {
    showToast("請輸入正確的訂單連結或網址！", "error");
    return;
  }

  if (!trip.vouchers) trip.vouchers = [];
  
  if (idVal) {
    // 編輯
    const vId = parseInt(idVal);
    const voucherIndex = trip.vouchers.findIndex(item => item.id === vId);
    if (voucherIndex !== -1) {
      const original = trip.vouchers[voucherIndex];
      trip.vouchers[voucherIndex] = {
        id: vId,
        title,
        category,
        date,
        notes,
        link,
        fileData: fileData || original.fileData,
        fileName: fileName || original.fileName,
        fileType: fileType || original.fileType,
        fileSizeStr: fileData ? formatBytes(Math.round((fileData.length - 22) * 3 / 4)) : original.fileSizeStr
      };
      showToast("憑證已成功更新！", "success");
    }
  } else {
    // 新增
    const newVoucher = {
      id: Date.now(),
      title,
      category,
      date,
      notes,
      link,
      fileData,
      fileName,
      fileType,
      fileSizeStr: fileData ? formatBytes(Math.round((fileData.length - 22) * 3 / 4)) : ""
    };
    trip.vouchers.push(newVoucher);
    showToast("憑證已成功新增！", "success");
  }
  
  persistTrips();
  closeVoucherModal();
  renderWorkspaceVouchers();
}

// 刪除憑證
window.deleteVoucherItem = function(id) {
  if (confirm("確認要刪除此憑證備忘錄嗎？此動作無法復原。")) {
    const trip = trips.find(t => t.id === activeTripId);
    if (trip && trip.vouchers) {
      trip.vouchers = trip.vouchers.filter(item => item.id !== id);
      persistTrips();
      renderWorkspaceVouchers();
      showToast("已成功刪除該憑證備忘", "info");
    }
  }
};

// Lightbox 與 PDF 動作
window.openLightbox = function(src) {
  const lightbox = document.getElementById("lightbox-modal");
  const lightboxImg = document.getElementById("lightbox-img");
  lightboxImg.src = src;
  lightbox.classList.add("active");
};

window.openPDFInNewTab = function(base64Data) {
  try {
    const parts = base64Data.split(';base64,');
    const contentType = parts[0].split(':')[1];
    const raw = window.atob(parts[1]);
    const rawLength = raw.length;
    const uInt8Array = new Uint8Array(rawLength);
    
    for (let i = 0; i < rawLength; ++i) {
      uInt8Array[i] = raw.charCodeAt(i);
    }
    
    const blob = new Blob([uInt8Array], {type: contentType});
    const blobUrl = URL.createObjectURL(blob);
    window.open(blobUrl, '_blank');
  } catch (err) {
    window.open(base64Data, '_blank');
  }
};

// 輔助函數：格式化檔案大小
function formatBytes(bytes, decimals = 2) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}


// ==================== WORKSPACE F: 旅程基本資訊編輯 ====================
function renderTripMemberInputs(count, existingNames = []) {
  const container = document.getElementById("t-members-container");
  if (!container) return;
  container.innerHTML = "";
  for (let i = 0; i < count; i++) {
    const val = existingNames[i] || "";
    const input = document.createElement("input");
    input.type = "text";
    input.className = "form-input";
    input.id = `t-member-name-${i}`;
    input.placeholder = `成員 ${i + 1} 名字`;
    input.value = val;
    input.style.fontSize = "0.85rem";
    input.style.padding = "0.4rem 0.6rem";
    input.style.margin = "0";
    input.style.flex = "1 1 120px";
    input.style.minWidth = "120px";
    input.style.width = "auto";
    input.style.boxSizing = "border-box";
    input.required = true;
    container.appendChild(input);
  }
}

let tripCoverRequest = null;

async function updateTripCover(source, sourceType) {
  const request = Symbol();
  tripCoverRequest = request;
  const status = document.getElementById("t-cover-status");
  status.textContent = "正在裁切並壓縮封面…";
  const targetId = document.getElementById("trip-form-id").value;
  const options = { ...getActiveMediaCloudContext(targetId), tripCover: true, sourceType };
  try {
    const result = sourceType === "url"
      ? await window.VoyageMedia.importImageUrl(source, options)
      : await window.VoyageMedia.processImageFile(source, options);
    if (tripCoverRequest !== request) return;
    applyMediaReference(result.reference, "t-image-base64", "t-upload-preview", "t-upload-text");
    status.textContent = `已裁切並壓縮為 ${Math.ceil(result.blob.size / 1024)} KB。`;
  } catch (error) {
    if (tripCoverRequest !== request) return;
    status.textContent = `${error?.message || "封面處理失敗。"}原封面已保留。`;
  } finally {
    if (tripCoverRequest === request) tripCoverRequest = null;
  }
}

function openTripEditorModal(tripId = null, {quick = false} = {}) {
  tripCoverRequest = null;
  document.getElementById("t-cover-status").textContent = "";
  const modal = document.getElementById("trip-editor-modal");
  delete modal.dataset.openImporter;
  const form = document.getElementById("trip-form");
  const title = document.getElementById("trip-modal-title");
  
  form.reset();
  form.classList.toggle("quick-trip", quick);
  form.classList.remove("show-trip-extras");
  document.getElementById("trip-quick-more").setAttribute("aria-expanded", "false");
  document.getElementById("trip-quick-end").hidden = !quick;
  document.getElementById("trip-quick-options").hidden = !quick;
  const end = document.getElementById("t-end-date");
  end.required = quick;
  end.setCustomValidity("");
  end.oninput = () => end.setCustomValidity("");
  document.getElementById("t-date").oninput = () => end.setCustomValidity("");
  document.getElementById("t-image-base64").value = "";
  document.getElementById("t-upload-preview").style.display = "none";
  document.getElementById("t-upload-preview").src = "";
  document.getElementById("t-upload-text").style.display = "block";
  document.getElementById("trip-form-id").value = "";

  if (tripId) {
    title.innerText = "編輯您的旅程基本設定";
    const trip = trips.find(t => t.id === tripId);
    if (trip) {
      document.getElementById("trip-form-id").value = trip.id;
      document.getElementById("t-title").value = trip.title;
      document.getElementById("t-location").value = trip.location;
      document.getElementById("t-date").value = trip.date;
      document.getElementById("t-duration").value = trip.duration;
      
      const members = trip.members || [];
      const count = members.length || parseInt(trip.travelers) || 2;
      document.getElementById("t-travelers-count").value = count;
      renderTripMemberInputs(count, members);

      document.getElementById("t-luggage").value = trip.luggage || "";
      document.getElementById("t-rental").value = trip.rental || "";
      document.getElementById("t-hotel").value = trip.hotel || "";
      document.getElementById("t-continent").value = trip.continent || "Asia";

      if (trip.image) {
        document.getElementById("t-image-base64").value = trip.image;
        const preview = document.getElementById("t-upload-preview");
        preview.src = trip.image;
        preview.dataset.mediaRef = trip.image;
        window.VoyageMedia?.resolveMediaElements?.(preview);
        preview.style.display = "block";
        document.getElementById("t-upload-text").style.display = "none";
      }
    }
  } else {
    title.innerText = quick ? "建立第一趟旅程" : "規劃新的冒險旅程";
    const today = new Date().toISOString().split('T')[0];
    document.getElementById("t-date").value = today;
    document.getElementById("t-travelers-count").value = quick ? 1 : 2;
    if (quick) {
      end.value = today;
      document.getElementById("t-duration").value = 1;
      renderTripMemberInputs(1, [localStorage.getItem("voyage_user_name") || "我"]);
    } else renderTripMemberInputs(2, ["我", "旅伴"]);
  }

  modal.classList.add("active");
}

function closeTripEditorModal() {
  tripCoverRequest = null;
  const modal = document.getElementById("trip-editor-modal");
  delete modal.dataset.openImporter;
  modal.classList.remove("active");
}

function handleTripSubmit(e) {
  e.preventDefault();
  if (tripCoverRequest) {
    showToast("封面還在處理，完成後就可以儲存旅程。", "error");
    return;
  }

  const id = document.getElementById("trip-form-id").value;
  const openImporter = !id && document.getElementById("trip-editor-modal").dataset.openImporter === "true";
  const title = document.getElementById("t-title").value.trim();
  const location = document.getElementById("t-location").value.trim();
  const date = document.getElementById("t-date").value;
  const quick = !id && e.currentTarget.classList.contains("quick-trip");
  const end = document.getElementById("t-end-date");
  const duration = quick ? 1 + (Date.parse(end.value) - Date.parse(date)) / 86400000
    : parseInt(document.getElementById("t-duration").value) || 2;
  if (quick && (!Number.isSafeInteger(duration) || duration < 1)) {
    end.setCustomValidity("結束日期不能早於出發日期。");
    end.reportValidity();
    return;
  }
  
  const count = parseInt(document.getElementById("t-travelers-count").value) || 2;
  document.getElementById("t-travelers").value = count + "人同行";
  const travelers = count + "人同行";

  const memberNames = [];
  for (let i = 0; i < count; i++) {
    const input = document.getElementById(`t-member-name-${i}`);
    const name = input ? input.value.trim() : "";
    memberNames.push(name || `成員 ${i + 1}`);
  }

  const luggage = document.getElementById("t-luggage").value.trim();
  const rental = document.getElementById("t-rental").value.trim();
  const hotel = document.getElementById("t-hotel").value.trim();
  const continent = document.getElementById("t-continent").value;
  const image = document.getElementById("t-image-base64").value;

  // 生成格式化日期範圍 (例如 10/26 - 10/27)
  let dateRange = date;
  try {
    const start = new Date(date);
    const end = new Date(start);
    end.setDate(start.getDate() + duration - 1);
    const options = { month: '2-digit', day: '2-digit' };
    dateRange = `${start.toLocaleDateString('zh-TW', options)} - ${end.toLocaleDateString('zh-TW', options)}`;
  } catch (e) {
    console.error(e);
  }

  const originalTrips = [...trips];
  const originalActiveTrip = activeTripId;
  if (id) {
    // 修改旅程基本資料
    const idx = trips.findIndex(t => t.id === id);
    if (idx !== -1) {
      trips[idx] = {
        ...trips[idx],
        title, location, date, duration, travelers, members: memberNames, luggage, rental, hotel, continent, dateRange,
        image: image || trips[idx].image
      };

    }
  } else {
    // 新增旅程
    const newTrip = {
      id: "trip-" + Date.now(),
      clientTripUuid: window.VoyageTripIdentity?.createClientTripUuid?.()
        || globalThis.crypto?.randomUUID?.(),
      title, location, date, duration, travelers, members: memberNames, luggage, rental, hotel, continent, dateRange,
      image: image || "assets/paris_cafe.png",
      itinerary: null,
      alternativeSpots: { sights: [], restaurants: [] },
      routePlans: [],
      packingList: [...DEFAULT_PACKING_TEMPLATE],
      packingCategories: extractPackingCategoriesFromList(DEFAULT_PACKING_TEMPLATE),
      todoList: [],
      wishlist: [],
      ledger: [],
      advances: [],
      repayInfo: [],
      diary: {
        content: "",
        rating: 5,
        weather: "晴天",
        companion: travelers,
        image: "",
        cost: 0,
        mode: "post",
        storyTitle: title || "旅途片刻",
        hashtags: [],
        locationTag: location || "",
        status: "draft",
        publishedAt: null,
        updatedAt: null,
        memories: []
      }
    };
    trips.unshift(newTrip);
    if (openImporter || quick) activeTripId = newTrip.id;
  }

  try {
    persistTrips();
  } catch {
    trips = originalTrips;
    activeTripId = originalActiveTrip;
    showToast("裝置空間不足，旅程尚未儲存。表單內容已保留。", "error");
    return;
  }
  const savedMessage = id ? "旅程基本設定已更新！"
    : quick ? "第一趟旅程建好了！可以先新增第一個景點。" : "成功建立新旅程！立即開啟小本本規劃吧！";
  showToast(savedMessage, "success");
  closeTripEditorModal();
  renderTripsList();
  renderDashboard();

  // 如果是在編輯現有旅程，同時重新整理 workspace
  if (activeTripId) {
    enterWorkspace(activeTripId);
    if (openImporter) document.getElementById("iti-import-btn").click();
  }
}

// 圖片轉 base64 上傳輔助
function handleImageUploadLegacy(file, base64InputId, previewImgId, uploadTextId) {
  const reader = new FileReader();
  reader.onload = (e) => {
    const base64Data = e.target.result;
    document.getElementById(base64InputId).value = base64Data;
    const preview = document.getElementById(previewImgId);
    preview.src = base64Data;
    preview.style.display = "block";
    preview.classList.add("active");
    const textEl = document.getElementById(uploadTextId);
    if (textEl) textEl.style.display = "none";
    if (base64InputId === "ws-diary-image-base64") {
      updateDiaryPreview();
    }
    showToast("封面照片上傳成功！", "success");
  };
  reader.readAsDataURL(file);
}

async function importVoucherImageUrl(url) {
  try {
    const result = await window.VoyageMedia.importImageUrl(url, {
      ...getActiveMediaCloudContext(),
      maxDimension: 1200,
      quality: 0.75
    });
    document.getElementById("v-file-data").value = result.reference;
    document.getElementById("v-file-name").value = "imported-image.jpg";
    document.getElementById("v-file-type").value = result.mimeType;
    showVoucherFilePreview("imported-image.jpg", formatBytes(result.blob.size), result.mimeType, result.reference);
    window.VoyageMedia?.resolveMediaElements?.(document.getElementById("v-file-preview-container"));
    showToast("圖片網址已匯入。", "success");
  } catch (error) {
    showToast(error?.message || "圖片網址匯入失敗。", "error");
  }
}

async function handleImageUpload(file, inputId, previewId, placeholderId, options = {}) {
  try {
    const result = await window.VoyageMedia.processImageFile(file, {
      ...getActiveMediaCloudContext(),
      maxDimension: options.maxDimension || 1800,
      quality: options.quality || 0.82,
      sourceType: options.sourceType || "file"
    });
    applyMediaReference(result.reference, inputId, previewId, placeholderId);
    options.onApplied?.(result);
    if (inputId === "ws-diary-image-base64") updateDiaryPreview();
    showToast("圖片已載入。", "success");
    return result;
  } catch (error) {
    showToast(error?.message || "圖片處理失敗。", "error");
    return null;
  }
}


// ==================== 4. 🎛️ 綜合消費預算圖表分析 ====================
function renderBudgetCharts() {
  const countedTrips = realTrips();
  const categoryTotals = { "住宿": 0, "交通": 0, "餐飲": 0, "景點": 0, "購物": 0, "其他": 0, "雜支": 0 };
  let grandTotal = 0;

  countedTrips.forEach(trip => {
    (trip.ledger || []).forEach(item => {
      if (window.VoyageExchangeRates?.isPendingExpense(item)) return;
      const cat = item.category || "其他";
      const cost = parseInt(item.cost) || 0;
      categoryTotals[cat] = (categoryTotals[cat] || 0) + cost;
      grandTotal += cost;
    });
  });

  // 1. 渲染消費明細摘要表
  const tableBody = document.getElementById("budget-table-body");
  tableBody.innerHTML = "";
  
  if (countedTrips.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:2rem; color:var(--text-secondary);">暫無消費預算手記明細</td></tr>`;
  } else {
    const sortedTrips = [...countedTrips].sort((a, b) => new Date(b.date) - new Date(a.date));
    sortedTrips.forEach(trip => {
      // 算該旅程總預算
      const tripTotal = (trip.ledger || []).reduce((sum, item) =>
        sum + (window.VoyageExchangeRates?.isPendingExpense(item) ? 0 : (parseInt(item.cost) || 0)), 0);
      const tripPending = (trip.ledger || []).filter(item => window.VoyageExchangeRates?.isPendingExpense(item)).length;
      const mainCategory = trip.category || (trip.ledger?.[0]?.category) || "其他";

      const tr = document.createElement("tr");
      tr.style.borderBottom = "1px solid var(--border-color)";
      tr.innerHTML = `
        <td style="padding: 1rem; font-weight:700; cursor:pointer; color:var(--accent-color);" onclick="enterWorkspace('${trip.id}')">${escapeHTML(trip.title)}</td>
        <td style="padding: 1rem;">${escapeHTML(trip.location)}</td>
        <td style="padding: 1rem;">${trip.date}</td>
        <td style="padding: 1rem;"><span style="display:inline-block; width:8px; height:8px; border-radius:50%; background-color:${CATEGORY_COLORS[mainCategory] || '#6b7280'}; margin-right:6px;"></span>${mainCategory}</td>
        <td style="padding: 1rem; text-align: right; font-weight:700; color:var(--text-primary);">NT$ ${tripTotal.toLocaleString()}${tripPending ? `<div style="font-size:0.72rem; font-weight:500; color:var(--danger);">另 ${tripPending} 筆待換算，未計入</div>` : ""}</td>
      `;
      tableBody.appendChild(tr);
    });
  }

  // 2. 繪製圓餅圖 (分類佔比)
  const pieSvg = document.getElementById("pie-chart-svg");
  const pieLegend = document.getElementById("pie-chart-legend");
  pieSvg.innerHTML = "";
  pieLegend.innerHTML = "";

  if (grandTotal === 0) {
    pieSvg.innerHTML = `
      <circle cx="120" cy="120" r="90" fill="none" stroke="var(--border-color)" stroke-width="25" opacity="0.3"/>
      <text x="120" y="125" text-anchor="middle" font-size="14" fill="var(--text-secondary)">暫無消費資料</text>
    `;
    return;
  }

  let accumulatedAngle = 0;
  const cx = 120, cy = 120, r = 85;

  Object.entries(categoryTotals).forEach(([cat, val]) => {
    const percentage = val / grandTotal;
    if (percentage === 0) return;

    const angle = percentage * 360;
    const radStart = (accumulatedAngle - 90) * Math.PI / 180;
    const radEnd = (accumulatedAngle + angle - 90) * Math.PI / 180;
    
    const x1 = cx + r * Math.cos(radStart);
    const y1 = cy + r * Math.sin(radStart);
    const x2 = cx + r * Math.cos(radEnd);
    const y2 = cy + r * Math.sin(radEnd);

    const largeArcFlag = angle > 180 ? 1 : 0;
    
    let d = "";
    if (percentage >= 0.999) {
      d = `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z`;
    } else {
      d = `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArcFlag} 1 ${x2} ${y2} Z`;
    }

    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", d);
    path.setAttribute("fill", CATEGORY_COLORS[cat] || '#6b7280');
    path.setAttribute("stroke", "var(--bg-card)");
    path.setAttribute("stroke-width", "2");
    
    path.style.transition = "transform 0.2s ease, opacity 0.2s";
    path.style.cursor = "pointer";
    path.style.transformOrigin = `${cx}px ${cy}px`;
    path.onmouseover = () => {
      path.style.transform = "scale(1.04)";
      path.style.opacity = "0.9";
    };
    path.onmouseout = () => {
      path.style.transform = "scale(1)";
      path.style.opacity = "1";
    };

    pieSvg.appendChild(path);
    accumulatedAngle += angle;

    const legendItem = document.createElement("div");
    legendItem.className = "legend-item";
    legendItem.innerHTML = `
      <span class="legend-color" style="background-color: ${CATEGORY_COLORS[cat] || '#6b7280'};"></span>
      <span style="font-weight:600;">${cat}</span>
      <span style="margin-left:auto; color:var(--text-secondary); font-size:0.78rem;">
        ${(percentage * 100).toFixed(1)}% (NT$ ${val.toLocaleString()})
      </span>
    `;
    pieLegend.appendChild(legendItem);
  });

  // 3. 繪製長條圖 (行程預算排行)
  const barContainer = document.getElementById("bar-chart-container");
  const barLabels = document.getElementById("bar-chart-labels");
  barContainer.innerHTML = "";
  barLabels.innerHTML = "";

  const budgetedTrips = [...countedTrips]
    .map(t => {
      const totalExp = (t.ledger || []).reduce((sum, item) =>
        sum + (window.VoyageExchangeRates?.isPendingExpense(item) ? 0 : (parseInt(item.cost) || 0)), 0);
      return { id: t.id, title: t.title, costSum: totalExp };
    })
    .filter(t => t.costSum > 0)
    .sort((a, b) => b.costSum - a.costSum)
    .slice(0, 5);

  if (budgetedTrips.length === 0) {
    barContainer.innerHTML = `<div style="text-align:center; width:100%; color:var(--text-secondary); margin-bottom: 50px;">無行程記帳支出</div>`;
    return;
  }

  const maxCost = budgetedTrips[0].costSum;

  budgetedTrips.forEach(t => {
    const percentHeight = (t.costSum / maxCost) * 85;
    
    const bar = document.createElement("div");
    bar.style.flex = "1";
    bar.style.height = `${percentHeight}%`;
    bar.style.background = `linear-gradient(to top, var(--accent-color), var(--accent-hover))`;
    bar.style.borderRadius = "8px 8px 0 0";
    bar.style.position = "relative";
    bar.style.cursor = "pointer";
    bar.style.transition = "transform 0.2s ease, filter 0.2s";

    bar.onmouseover = () => {
      bar.style.transform = "scaleY(1.04)";
      bar.style.filter = "brightness(1.1)";
    };
    bar.onmouseout = () => {
      bar.style.transform = "scaleY(1)";
      bar.style.filter = "none";
    };

    const tooltip = document.createElement("div");
    tooltip.style.position = "absolute";
    tooltip.style.top = "-30px";
    tooltip.style.left = "50%";
    tooltip.style.transform = "translateX(-50%)";
    tooltip.style.backgroundColor = "rgba(0,0,0,0.85)";
    tooltip.style.color = "white";
    tooltip.style.padding = "2px 6px";
    tooltip.style.borderRadius = "4px";
    tooltip.style.fontSize = "0.75rem";
    tooltip.style.fontWeight = "bold";
    tooltip.style.whiteSpace = "nowrap";
    tooltip.innerText = `NT$ ${parseInt(t.costSum).toLocaleString()}`;
    bar.appendChild(tooltip);

    bar.onclick = () => enterWorkspace(t.id);
    barContainer.appendChild(bar);

    const label = document.createElement("div");
    label.style.flex = "1";
    label.style.textAlign = "center";
    label.style.overflow = "hidden";
    label.style.textOverflow = "ellipsis";
    label.style.whiteSpace = "nowrap";
    label.style.fontSize = "0.75rem";
    label.style.fontWeight = "600";
    label.innerText = t.title;
    barLabels.appendChild(label);
  });
}


// --- 9. Toast 提示框系統 ---
function showToast(message, type = "success") {
  const existing = document.querySelector(".toast");
  if (existing) existing.remove();

  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  
  let icon = "";
  if (type === "success") icon = '✓';
  else if (type === "error") icon = '✕';
  else icon = 'ℹ';

  toast.innerHTML = `
    <span style="font-weight:bold; font-size:1.1rem; display:inline-block; border-radius:50%; width:20px; height:20px; text-align:center; line-height:20px; background:rgba(255,255,255,0.2);">${icon}</span>
    <span>${message}</span>
  `;

  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = "slideInToast 0.3s cubic-bezier(0.16, 1, 0.3, 1) reverse forwards";
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 3000);
}

// --- 實用輔助函數 ---
function escapeHTML(str) {
  if (!str) return '';
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function normalizeExternalUrl(value) {
  if (!value) return "";

  const trimmed = value.trim();
  if (!trimmed) return "";

  const withProtocol = /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed) ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return "";
    }
    return parsed.toString();
  } catch (error) {
    return "";
  }
}

// 複製地址到剪貼簿，提供給時間軸上的地址卡片點擊使用
window.copyAddress = function(e, text) {
  if (e) e.stopPropagation();
  if (!text) return;
  navigator.clipboard.writeText(text).then(() => {
    showToast("地址已複製，方便手機導航！", "success");
  }).catch(err => {
    console.error("無法複製地址:", err);
    showToast("複製失敗，請手動複製", "error");
  });
};

// 複製標題到剪貼簿，提供給各版面標題【複製】按鈕點擊使用
window.copyTitle = function(e, text) {
  if (e) {
    e.stopPropagation();
    e.preventDefault();
  }
  if (!text) return;
  navigator.clipboard.writeText(text).then(() => {
    showToast(`已複製標題：「${text}」`, "success");
  }).catch(err => {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    document.body.appendChild(textArea);
    textArea.select();
    try {
      document.execCommand("copy");
      showToast(`已複製標題：「${text}」`, "success");
    } catch (e2) {
      console.error("無法複製標題:", e2);
      showToast("複製失敗，請手動複製", "error");
    }
    document.body.removeChild(textArea);
  });
};

// 高解析度真實景點/商家資料庫，避免第三方 Map API CORS 限制
const LOCAL_GEO_DATABASE = [
  {
    keys: ["一月家", "rejrjhwnbrtdkxnq8"],
    name: "一月家",
    address: "三重縣伊勢市曾禰2-4-4",
    rating: "⭐️ 4.4 (530 則評論)",
    hours: "14:00 - 22:00",
    type: "food"
  },
  {
    keys: ["rental 819", "rental819", "5vbhsaaqtjkriknt6"],
    name: "Rental 819 伊勢店",
    address: "三重縣伊勢市本町2-1",
    rating: "⭐️ 4.6 (120 則評論)",
    hours: "10:00 - 19:00 (週三公休)",
    type: "bike"
  },
  {
    keys: ["伊勢神宮", "神宮內宮", "神宮外宮"],
    name: "伊勢神宮 內宮",
    address: "三重縣伊勢市宇治館町1",
    rating: "⭐️ 4.7 (12,500 則評論)",
    hours: "05:00 - 17:00",
    type: "sight"
  },
  {
    keys: ["蓬萊軒", "鰻魚飯"],
    name: "熱田蓬萊軒 總店",
    address: "愛知縣名古屋市熱田區神宮2-10-26",
    rating: "⭐️ 4.6 (5,400 則評論)",
    hours: "11:30 - 14:00, 16:30 - 20:30 (週三公休)",
    type: "food"
  },
  {
    keys: ["hana部落廚房", "hana廚房", "部落廚房"],
    name: "Hana部落廚房",
    address: "嘉義縣阿里山鄉第二鄰 (來吉部落)",
    rating: "⭐️ 4.5 (1,800 則評論)",
    hours: "11:00 - 17:00 (週一二公休)",
    type: "food"
  },
  {
    keys: ["游芭絲"],
    name: "游芭絲鄒宴專門店",
    address: "嘉義縣阿里山鄉山美村1鄰18號",
    rating: "⭐️ 4.4 (2,600 則評論)",
    hours: "11:00 - 15:00, 16:30 - 19:30 (週四公休)",
    type: "food"
  },
  {
    keys: ["永富苦茶油雞", "街角永富"],
    name: "街角永富苦茶油雞",
    address: "嘉義縣番路鄉公田村5鄰龍美10-6 號",
    rating: "⭐️ 4.3 (1,200 則評論)",
    hours: "11:00 - 19:00 (週二三公休)",
    type: "food"
  },
  {
    keys: ["山賓餐廳"],
    name: "山賓餐廳",
    address: "嘉義縣阿里山鄉中正村19號",
    rating: "⭐️ 4.3 (1,500 則評論)",
    hours: "11:00 - 20:30",
    type: "food"
  },
  {
    keys: ["茶田35號"],
    name: "茶田35號",
    address: "嘉義縣阿里山鄉中正村35號",
    rating: "⭐️ 4.6 (380 則評論)",
    hours: "04:00 - 13:00",
    type: "food"
  },
  {
    keys: ["熱田神宮"],
    name: "熱田神宮",
    address: "愛知縣名古屋市熱田區神宮1-1-1",
    rating: "⭐️ 4.5 (8,900 則評論)",
    hours: "24小時開放",
    type: "sight"
  },
  {
    keys: ["名古屋電視塔", "mirai tower"],
    name: "中部電力 MIRAI TOWER",
    address: "愛知縣名古屋市中區錦3-6-15",
    rating: "⭐️ 4.3 (4,200 則評論)",
    hours: "10:00 - 21:00",
    type: "sight"
  },
  {
    keys: ["oasis 21", "綠洲21"],
    name: "綠洲21 (Oasis 21)",
    address: "愛知縣名古屋市東區東櫻1-11-1",
    rating: "⭐️ 4.2 (8,900 則評論)",
    hours: "10:00 - 22:00",
    type: "sight"
  }
];

// 智慧 Google 地圖 URL 自動填充與 Mock 地區、星級預估
function setupScheduleAutofill() {
  const urlInput = document.getElementById("s-maps-url");
  const url = urlInput.value.trim();
  if (!url) return;

  const addressInput = document.getElementById("s-address");
  const ratingInput = document.getElementById("s-rating");
  const titleInput = document.getElementById("s-title");
  const hoursInput = document.getElementById("s-hours");

  const trip = trips.find(t => t.id === activeTripId);
  if (!trip) return;

  let extractedName = extractPlaceNameFromUrl(url);

  // 1. 先匹配高解析度真實資料庫 LOCAL_GEO_DATABASE
  let foundSpot = null;
  const urlLower = url.toLowerCase();
  const searchName = (titleInput.value || extractedName || "").trim().toLowerCase();

  foundSpot = LOCAL_GEO_DATABASE.find(item => {
    if (urlLower) {
      const hasUrlKey = item.keys.some(k => k.length >= 6 && urlLower.includes(k.toLowerCase()));
      if (hasUrlKey) return true;
    }
    if (searchName) {
      const hasTitleKey = item.keys.some(k => k.length >= 2 && (searchName.includes(k.toLowerCase()) || k.toLowerCase().includes(searchName)));
      if (hasTitleKey) return true;
    }
    return false;
  });

  // 2. 如果沒匹配到，再匹配該旅程的備案庫 (景點/餐廳)
  if (!foundSpot) {
    const alt = trip.alternativeSpots || { sights: [], restaurants: [] };
    const allSpots = [...alt.sights, ...alt.restaurants];
    
    foundSpot = allSpots.find(spot => spot.mapsUrl && spot.mapsUrl.trim() === url);

    if (!foundSpot && extractedName) {
      const extractedLower = extractedName.toLowerCase();
      foundSpot = allSpots.find(spot => spot.name && spot.name.toLowerCase().includes(extractedLower));
    }
  }

  // 3. 如果在備案庫或真實資料庫中找到了，直接強制套用以保證資訊準確 (會覆蓋預設的 Nagoya mock 地址與 hours)
  if (foundSpot) {
    addressInput.value = foundSpot.address || "";
    ratingInput.value = foundSpot.rating || "";
    hoursInput.value = foundSpot.hours || "";
    if (typeGroup === "restaurants") {
      if (foundSpot.name) {
        subtypeInput.value = foundSpot.name;
      }
      if (!titleInput.value || titleInput.value.includes("maps.app.goo.gl") || titleInput.value.startsWith("http")) {
        titleInput.value = foundSpot.subtype || inferRestaurantThemeFromPlaceName(foundSpot.name || extractedName || "") || foundSpot.name || "";
      }
    } else if (foundSpot.name && (!titleInput.value || titleInput.value.includes("maps.app.goo.gl") || titleInput.value.startsWith("http"))) {
      titleInput.value = foundSpot.name;
    }
    if (foundSpot.type) {
      const typeSelect = document.getElementById("s-type");
      if (typeSelect) {
        typeSelect.value = foundSpot.type;
        typeSelect.dispatchEvent(new Event("change"));
      }
    }
    showToast(`已自動填充「${foundSpot.name || '商家'}」的真實營業時間與資訊！`, "success");
    return;
  }

  // 4. 若無匹配備案，進行智慧 Mock 預測
  const searchNameForMock = (titleInput.value || extractedName || "").trim();
  const urlForMock = url;

  // 1) Smart Mock Rating
  if (!ratingInput.value || ratingInput.value.startsWith("⭐️")) {
    const score = (4.2 + Math.random() * 0.7).toFixed(1);
    const reviews = Math.floor(Math.random() * 7500) + 500;
    ratingInput.value = `⭐️ ${score}`;
  }

  // 2) Smart Mock Address
  const fullSearchStr = `${searchNameForMock} ${urlForMock} ${trip.location || ""}`.toLowerCase();
  let mockAddresses = [];
  if (fullSearchStr.includes("伊勢") || fullSearchStr.includes("神宮") || fullSearchStr.includes("鳥羽") || fullSearchStr.includes("志摩") || fullSearchStr.includes("三重") || fullSearchStr.includes("ise")) {
    mockAddresses = [
      "三重縣伊勢市宇治館町 1",
      "三重縣伊勢市本町 1-2-3",
      "三重縣鳥羽市鳥羽 3-3-6",
      "三重縣志摩市阿兒町神明 724-1"
    ];
  } else if (fullSearchStr.includes("名古屋") || fullSearchStr.includes("榮") || fullSearchStr.includes("大須") || fullSearchStr.includes("名站") || fullSearchStr.includes("錦") || fullSearchStr.includes("愛知") || fullSearchStr.includes("nagoya")) {
    mockAddresses = [
      "愛知縣名古屋市中區榮 3-5-1",
      "愛知縣名古屋市中村區名站 1-1-4",
      "愛知縣名古屋市中區錦 3-15-4",
      "愛知縣名古屋市千種區今池 1-3-2",
      "愛知縣名古屋市中區大須 2-18-4"
    ];
  } else if (fullSearchStr.includes("阿里山") || fullSearchStr.includes("奮起湖") || fullSearchStr.includes("竹崎") || fullSearchStr.includes("番路") || fullSearchStr.includes("嘉義")) {
    mockAddresses = [
      "嘉義縣阿里山鄉中正村 56 號",
      "嘉義縣竹崎鄉中和村奮起湖 178 號",
      "嘉義市東區中山路 199 號",
      "嘉義縣番路鄉公田村 1 號"
    ];
  } else if (fullSearchStr.includes("台北") || fullSearchStr.includes("信義") || fullSearchStr.includes("萬華") || fullSearchStr.includes("台灣")) {
    mockAddresses = [
      "台北市信義區信義路五段 7 號",
      "台北市萬華區成都路 10 號",
      "台中市西屯區台灣大道三段 99 號"
    ];
  } else {
    // Check trip location
    const loc = (trip.location || "").toLowerCase();
    if (loc.includes("名古屋") || loc.includes("愛知") || loc.includes("nagoya")) {
      mockAddresses = [
        "愛知縣名古屋市中區榮 3-5-1",
        "愛知縣名古屋市中村區名站 1-1-4",
        "愛知縣名古屋市中區錦 3-15-4"
      ];
    } else if (loc.includes("伊勢") || loc.includes("三重") || loc.includes("ise")) {
      mockAddresses = [
        "三重縣伊勢市宇治館町 1",
        "三重縣伊勢市本町 1-2-3"
      ];
    } else if (loc.includes("阿里山") || loc.includes("嘉義")) {
      mockAddresses = [
        "嘉義縣阿里山鄉中正村 56 號",
        "嘉義縣竹崎鄉中和村奮起湖 178 號"
      ];
    }
  }

  const currentAddress = addressInput.value.trim();
  const isDefaultNagoyaAddress = ["愛知縣名古屋市中區榮 3-5-1", "愛知縣名古屋市中村區名站 1-1-4", "愛知縣名古屋市中區錦 3-15-4", "愛知縣名古屋市千種區今池 1-3-2", "愛知縣名古屋市中區大須 2-18-4"].includes(currentAddress);
  if (!currentAddress || isDefaultNagoyaAddress) {
    if (mockAddresses.length > 0) {
      const randomIndex = Math.floor(Math.random() * mockAddresses.length);
      addressInput.value = mockAddresses[randomIndex];
    } else {
      const roadNum = Math.floor(Math.random() * 200) + 1;
      addressInput.value = `${trip.location || "未知目的地"}市中心路 ${roadNum} 號`;
    }
  }

  // 3) Smart Mock Business Hours
  const type = document.getElementById("s-type").value;
  let predictedHours = "";
  const nameLower = searchNameForMock.toLowerCase();

  if (nameLower.includes("居酒屋") || nameLower.includes("晚餐") || nameLower.includes("深夜") || nameLower.includes("酒吧") || nameLower.includes("bar") || nameLower.includes("pub") || nameLower.includes("一月家") || nameLower.includes("串燒") || nameLower.includes("燒肉")) {
    predictedHours = "17:00 - 23:00";
  } else if (nameLower.includes("日出") || nameLower.includes("晨曦") || nameLower.includes("清晨") || nameLower.includes("觀日") || nameLower.includes("祝山") || nameLower.includes("小笠原")) {
    predictedHours = "04:30 - 12:00";
  } else if (nameLower.includes("早餐") || nameLower.includes("早點") || nameLower.includes("早午餐")) {
    predictedHours = "06:00 - 11:30";
  } else if (nameLower.includes("租車") || nameLower.includes("牽車") || nameLower.includes("租重機") || nameLower.includes("車行") || nameLower.includes("rental")) {
    predictedHours = "09:00 - 19:00";
  } else if (nameLower.includes("咖啡") || nameLower.includes("下午茶") || nameLower.includes("甜點") || nameLower.includes("烘焙") || nameLower.includes("cafe") || nameLower.includes("coffee") || nameLower.includes("下午")) {
    predictedHours = "10:00 - 19:00";
  } else if (nameLower.includes("午餐") || nameLower.includes("餐廳") || nameLower.includes("美食") || nameLower.includes("食堂") || nameLower.includes("拉麵") || nameLower.includes("料理") || nameLower.includes("吃")) {
    predictedHours = "11:00 - 15:00, 17:00 - 21:30";
  } else if (nameLower.includes("24小時") || nameLower.includes("24h") || nameLower.includes("步道") || nameLower.includes("古道") || nameLower.includes("草原") || nameLower.includes("公園") || nameLower.includes("神宮") || nameLower.includes("內宮") || nameLower.includes("外宮")) {
    predictedHours = "24小時開放";
  } else {
    if (type === "food") {
      predictedHours = "11:00 - 15:00, 17:00 - 21:30";
    } else if (type === "sight") {
      predictedHours = Math.random() > 0.4 ? "08:00 - 17:00" : "24小時開放";
    } else if (type === "hotel" || type === "flight") {
      predictedHours = "24小時營業";
    } else {
      predictedHours = "09:00 - 18:00";
    }
  }

  const currentHours = hoursInput.value.trim();
  const isDefaultMockHours = ["08:00 - 17:00", "24小時開放", "11:00 - 15:00, 17:00 - 21:30", "24小時營業", "09:00 - 18:00"].includes(currentHours);
  if (!currentHours || isDefaultMockHours) {
    hoursInput.value = predictedHours;
  }

  if (!titleInput.value && extractedName) {
    titleInput.value = extractedName;
  }

  showToast("已依據關鍵字/類別預估並填充商家資訊！", "info");
}

// 智慧 Google 地圖 URL 自動填充 (備案庫卡片)
function inferRestaurantThemeFromPlaceName(name) {
  const text = String(name || "").toLowerCase();
  if (!text) return "";
  if (text.includes("冰") || text.includes("豆花") || text.includes("剉冰") || text.includes("雪花冰")) return "吃冰";
  if (text.includes("咖啡") || text.includes("cafe") || text.includes("coffee")) return "咖啡廳";
  if (text.includes("燒肉") || text.includes("烤肉") || text.includes("焼肉")) return "燒肉";
  if (text.includes("火鍋") || text.includes("鍋")) return "火鍋";
  if (text.includes("拉麵") || text.includes("麵")) return "吃麵";
  if (text.includes("早餐") || text.includes("早午餐")) return "早午餐";
  if (text.includes("甜點") || text.includes("蛋糕") || text.includes("甜品")) return "甜點";
  if (text.includes("牛肉湯")) return "牛肉湯";
  if (text.includes("宵夜")) return "宵夜";
  return "美食清單";
}

function setupAlternativeAutofill() {
  const urlInput = document.getElementById("a-mapsurl");
  const url = urlInput.value.trim();
  if (!url) return;

  const addressInput = document.getElementById("a-address");
  const ratingInput = document.getElementById("a-rating");
  const titleInput = document.getElementById("a-name");
  const hoursInput = document.getElementById("a-hours");
  const subtypeInput = document.getElementById("a-subtype");
  const typeGroup = document.getElementById("alt-type-group").value; // sights 或 restaurants

  const trip = trips.find(t => t.id === activeTripId);
  if (!trip) return;

  let extractedName = extractPlaceNameFromUrl(url);

  // 1. 先匹配高解析度真實資料庫 LOCAL_GEO_DATABASE
  let foundSpot = null;
  const urlLower = url.toLowerCase();
  const searchName = (titleInput.value || extractedName || "").trim().toLowerCase();

  foundSpot = LOCAL_GEO_DATABASE.find(item => {
    if (urlLower) {
      const hasUrlKey = item.keys.some(k => k.length >= 6 && urlLower.includes(k.toLowerCase()));
      if (hasUrlKey) return true;
    }
    if (searchName) {
      const hasTitleKey = item.keys.some(k => k.length >= 2 && (searchName.includes(k.toLowerCase()) || k.toLowerCase().includes(searchName)));
      if (hasTitleKey) return true;
    }
    return false;
  });

  // 2. 如果沒匹配到，再匹配該旅程的備案庫 (景點/餐廳)
  if (!foundSpot) {
    const alt = trip.alternativeSpots || { sights: [], restaurants: [] };
    const allSpots = [...alt.sights, ...alt.restaurants];
    
    foundSpot = allSpots.find(spot => spot.mapsUrl && spot.mapsUrl.trim() === url);

    if (!foundSpot && extractedName) {
      const extractedLower = extractedName.toLowerCase();
      foundSpot = allSpots.find(spot => spot.name && spot.name.toLowerCase().includes(extractedLower));
    }
  }

  // 3. 如果找到了，直接強制套用
  if (foundSpot) {
    addressInput.value = foundSpot.address || "";
    ratingInput.value = foundSpot.rating || "";
    hoursInput.value = foundSpot.hours || "";
    if (foundSpot.name && (!titleInput.value || titleInput.value.includes("maps.app.goo.gl") || titleInput.value.startsWith("http"))) {
      titleInput.value = foundSpot.name;
    }
    if (foundSpot.subtype) {
      subtypeInput.value = foundSpot.subtype;
    } else if (foundSpot.type) {
      subtypeInput.value = foundSpot.type === "food" ? "美食餐廳" : "觀光景點";
    }
    showToast(`已自動填充「${foundSpot.name || '商家'}」的真實營業時間與資訊！`, "success");
    return;
  }

  // 4. 若無匹配備案，進行智慧 Mock 預測
  const searchNameForMock = (titleInput.value || extractedName || "").trim();
  const urlForMock = url;

  // 1) Smart Mock Rating
  if (!ratingInput.value || ratingInput.value.startsWith("⭐️")) {
    const score = (4.2 + Math.random() * 0.7).toFixed(1);
    const reviews = Math.floor(Math.random() * 7500) + 500;
    ratingInput.value = `⭐️ ${score} (${reviews.toLocaleString()} 則評論)`;
  }

  // 2) Smart Mock Address
  const fullSearchStr = `${searchNameForMock} ${urlForMock} ${trip.location || ""}`.toLowerCase();
  let mockAddresses = [];
  if (fullSearchStr.includes("伊勢") || fullSearchStr.includes("神宮") || fullSearchStr.includes("鳥羽") || fullSearchStr.includes("志摩") || fullSearchStr.includes("三重") || fullSearchStr.includes("ise")) {
    mockAddresses = [
      "三重縣伊勢市宇治館町 1",
      "三重縣伊勢市本町 1-2-3",
      "三重縣鳥羽市鳥羽 3-3-6",
      "三重縣志摩市阿兒町神明 724-1"
    ];
  } else if (fullSearchStr.includes("名古屋") || fullSearchStr.includes("榮") || fullSearchStr.includes("大須") || fullSearchStr.includes("名站") || fullSearchStr.includes("錦") || fullSearchStr.includes("愛知") || fullSearchStr.includes("nagoya")) {
    mockAddresses = [
      "愛知縣名古屋市中區榮 3-5-1",
      "愛知縣名古屋市中村區名站 1-1-4",
      "愛知縣名古屋市中區錦 3-15-4",
      "愛知縣名古屋市千種區今池 1-3-2",
      "愛知縣名古屋市中區大須 2-18-4"
    ];
  } else if (fullSearchStr.includes("阿里山") || fullSearchStr.includes("奮起湖") || fullSearchStr.includes("竹崎") || fullSearchStr.includes("番路") || fullSearchStr.includes("嘉義")) {
    mockAddresses = [
      "嘉義縣阿里山鄉中正村 56 號",
      "嘉義縣竹崎鄉中和村奮起湖 178 號",
      "嘉義市東區中山路 199 號",
      "嘉義縣番路鄉公田村 1 號"
    ];
  } else if (fullSearchStr.includes("台北") || fullSearchStr.includes("信義") || fullSearchStr.includes("萬華") || fullSearchStr.includes("台灣")) {
    mockAddresses = [
      "台北市信義區信義路五段 7 號",
      "台北市萬華區成都路 10 號",
      "台中市西屯區台灣大道三段 99 號"
    ];
  } else {
    const loc = (trip.location || "").toLowerCase();
    if (loc.includes("名古屋") || loc.includes("愛知") || loc.includes("nagoya")) {
      mockAddresses = [
        "愛知縣名古屋市中區榮 3-5-1",
        "愛知縣名古屋市中村區名站 1-1-4",
        "愛知縣名古屋市中區錦 3-15-4"
      ];
    } else if (loc.includes("伊勢") || loc.includes("三重") || loc.includes("ise")) {
      mockAddresses = [
        "三重縣伊勢市宇治館町 1",
        "三重縣伊勢市本町 1-2-3"
      ];
    } else if (loc.includes("阿里山") || loc.includes("嘉義")) {
      mockAddresses = [
        "嘉義縣阿里山鄉中正村 56 號",
        "嘉義縣竹崎鄉中和村奮起湖 178 號"
      ];
    }
  }

  const currentAddress = addressInput.value.trim();
  const isDefaultNagoyaAddress = ["愛知縣名古屋市中區榮 3-5-1", "愛知縣名古屋市中村區名站 1-1-4", "愛知縣名古屋市中區錦 3-15-4", "愛知縣名古屋市千種區今池 1-3-2", "愛知縣名古屋市中區大須 2-18-4"].includes(currentAddress);
  if (!currentAddress || isDefaultNagoyaAddress) {
    if (mockAddresses.length > 0) {
      const randomIndex = Math.floor(Math.random() * mockAddresses.length);
      addressInput.value = mockAddresses[randomIndex];
    } else {
      const roadNum = Math.floor(Math.random() * 200) + 1;
      addressInput.value = `${trip.location || "未知目的地"}市中心路 ${roadNum} 號`;
    }
  }

  // 3) Smart Mock Business Hours
  let predictedHours = "";
  const nameLower = searchNameForMock.toLowerCase();

  if (nameLower.includes("居酒屋") || nameLower.includes("晚餐") || nameLower.includes("深夜") || nameLower.includes("酒吧") || nameLower.includes("bar") || nameLower.includes("pub") || nameLower.includes("一月家") || nameLower.includes("串燒") || nameLower.includes("燒肉")) {
    predictedHours = "17:00 - 23:00";
  } else if (nameLower.includes("日出") || nameLower.includes("晨曦") || nameLower.includes("清晨") || nameLower.includes("觀日") || nameLower.includes("祝山") || nameLower.includes("小笠原")) {
    predictedHours = "04:30 - 12:00";
  } else if (nameLower.includes("早餐") || nameLower.includes("早點") || nameLower.includes("早午餐")) {
    predictedHours = "06:00 - 11:30";
  } else if (nameLower.includes("租車") || nameLower.includes("牽車") || nameLower.includes("租重機") || nameLower.includes("車行") || nameLower.includes("rental")) {
    predictedHours = "09:00 - 19:00";
  } else if (nameLower.includes("咖啡") || nameLower.includes("下午茶") || nameLower.includes("甜點") || nameLower.includes("烘焙") || nameLower.includes("cafe") || nameLower.includes("coffee") || nameLower.includes("下午")) {
    predictedHours = "10:00 - 19:00";
  } else if (nameLower.includes("午餐") || nameLower.includes("餐廳") || nameLower.includes("美食") || nameLower.includes("食堂") || nameLower.includes("拉麵") || nameLower.includes("料理") || nameLower.includes("吃")) {
    predictedHours = "11:00 - 15:00, 17:00 - 21:30";
  } else if (nameLower.includes("24小時") || nameLower.includes("24h") || nameLower.includes("步道") || nameLower.includes("古道") || nameLower.includes("草原") || nameLower.includes("公園") || nameLower.includes("神宮") || nameLower.includes("內宮") || nameLower.includes("外宮")) {
    predictedHours = "24小時開放";
  } else {
    if (typeGroup === "restaurants") {
      predictedHours = "11:00 - 15:00, 17:00 - 21:30";
    } else {
      predictedHours = Math.random() > 0.4 ? "08:00 - 17:00" : "24小時開放";
    }
  }

  const currentHours = hoursInput.value.trim();
  const isDefaultMockHours = ["08:00 - 17:00", "24小時開放", "11:00 - 15:00, 17:00 - 21:30", "24小時營業", "09:00 - 18:00"].includes(currentHours);
  if (!currentHours || isDefaultMockHours) {
    hoursInput.value = predictedHours;
  }

  if (!titleInput.value && extractedName) {
    titleInput.value = extractedName;
  }

  showToast("已依據關鍵字/類別預估並填充商家資訊！", "info");
}

// 從 Google 地圖 Place 長連結中提取名稱
function extractPlaceNameFromUrl(url) {
  try {
    const decoded = decodeURIComponent(url);
    const placeMatch = decoded.match(/\/maps\/place\/([^/@]+)/);
    if (placeMatch && placeMatch[1]) {
      return placeMatch[1].replace(/\+/g, ' ');
    }
  } catch (e) {
    console.error("Error decoding URL for place name:", e);
  }
  return null;
}

// 編輯單日行程摘要
function extractPlaceNameFromUrl(url) {
  try {
    const decoded = decodeURIComponent(String(url || ""));

    const placeMatch = decoded.match(/\/maps\/place\/([^/@?]+)/);
    if (placeMatch && placeMatch[1]) {
      return placeMatch[1].replace(/\+/g, " ").trim();
    }

    const queryMatch = decoded.match(/[?&]query=([^&]+)/);
    if (queryMatch && queryMatch[1]) {
      return queryMatch[1].replace(/\+/g, " ").trim();
    }

    const qMatch = decoded.match(/[?&]q=([^&]+)/);
    if (qMatch && qMatch[1]) {
      return qMatch[1].replace(/\+/g, " ").trim();
    }
  } catch (e) {
    console.error("Error decoding URL for place name:", e);
  }
  return null;
}

function setupAlternativeAutofill() {
  const urlInput = document.getElementById("a-mapsurl");
  const url = urlInput.value.trim();
  if (!url) return;

  const addressInput = document.getElementById("a-address");
  const ratingInput = document.getElementById("a-rating");
  const titleInput = document.getElementById("a-name");
  const hoursInput = document.getElementById("a-hours");
  const subtypeInput = document.getElementById("a-subtype");
  const typeGroup = document.getElementById("alt-type-group").value;
  const trip = trips.find(t => t.id === activeTripId);
  if (!trip) return;

  const extractedName = extractPlaceNameFromUrl(url);
  const urlLower = url.toLowerCase();
  const searchName = (subtypeInput.value || titleInput.value || extractedName || "").trim().toLowerCase();

  let foundSpot = LOCAL_GEO_DATABASE.find(item => {
    if (urlLower) {
      const hasUrlKey = item.keys.some(k => k.length >= 6 && urlLower.includes(k.toLowerCase()));
      if (hasUrlKey) return true;
    }
    if (searchName) {
      const hasTitleKey = item.keys.some(k => k.length >= 2 && (searchName.includes(k.toLowerCase()) || k.toLowerCase().includes(searchName)));
      if (hasTitleKey) return true;
    }
    return false;
  });

  if (!foundSpot) {
    const alt = trip.alternativeSpots || { sights: [], restaurants: [] };
    const allSpots = [...alt.sights, ...alt.restaurants];
    foundSpot = allSpots.find(spot => spot.mapsUrl && spot.mapsUrl.trim() === url);

    if (!foundSpot && extractedName) {
      const extractedLower = extractedName.toLowerCase();
      foundSpot = allSpots.find(spot => {
        const nameMatched = spot.name && spot.name.toLowerCase().includes(extractedLower);
        const subtypeMatched = spot.subtype && spot.subtype.toLowerCase().includes(extractedLower);
        return nameMatched || subtypeMatched;
      });
    }
  }

  if (foundSpot) {
    addressInput.value = foundSpot.address || "";
    ratingInput.value = foundSpot.rating || "";
    hoursInput.value = foundSpot.hours || "";

    if (typeGroup === "restaurants") {
      if (foundSpot.name) {
        subtypeInput.value = foundSpot.name;
      } else if (extractedName) {
        subtypeInput.value = extractedName;
      }

      if (!titleInput.value || titleInput.value.includes("maps.app.goo.gl") || titleInput.value.startsWith("http")) {
        titleInput.value = foundSpot.subtype || inferRestaurantThemeFromPlaceName(foundSpot.name || extractedName || "") || foundSpot.name || "";
      }
    } else {
      if (foundSpot.name && (!titleInput.value || titleInput.value.includes("maps.app.goo.gl") || titleInput.value.startsWith("http"))) {
        titleInput.value = foundSpot.name;
      }

      if (foundSpot.subtype) {
        subtypeInput.value = foundSpot.subtype;
      } else if (foundSpot.type) {
        subtypeInput.value = foundSpot.type === "food" ? "美食餐廳" : "觀光景點";
      }
    }

    showToast(`已自動帶入 ${foundSpot.name || "店家"} 的資料`, "success");
    return;
  }

  if (!ratingInput.value || ratingInput.value.startsWith("⭐")) {
    const score = (4.2 + Math.random() * 0.7).toFixed(1);
    const reviews = Math.floor(Math.random() * 7500) + 500;
    ratingInput.value = `⭐ ${score} (${reviews.toLocaleString()} 則評論)`;
  }

  if (!addressInput.value.trim()) {
    if (trip.location && trip.location.includes("台南")) {
      addressInput.value = "台南市中西區海安路二段附近";
    } else if (trip.location) {
      addressInput.value = `${trip.location} 附近`;
    }
  }

  if (!hoursInput.value.trim()) {
    hoursInput.value = typeGroup === "restaurants" ? "11:00 - 15:00, 17:00 - 21:30" : "08:00 - 17:00";
  }

  if (typeGroup === "restaurants") {
    if (extractedName && !subtypeInput.value) {
      subtypeInput.value = extractedName;
    }
    if (!titleInput.value && extractedName) {
      titleInput.value = inferRestaurantThemeFromPlaceName(extractedName) || extractedName;
    }
  } else if (!titleInput.value && extractedName) {
    titleInput.value = extractedName;
  }

  showToast("已依 Google Maps 連結嘗試帶入資料，請再檢查一次內容。", "info");
}

function extractPlaceNameFromUrl(url) {
  try {
    const decoded = decodeURIComponent(String(url || ""));

    const placeMatch = decoded.match(/\/maps\/place\/([^/@?]+)/);
    if (placeMatch && placeMatch[1]) {
      return placeMatch[1].replace(/\+/g, " ").trim();
    }

    const queryMatch = decoded.match(/[?&]query=([^&]+)/);
    if (queryMatch && queryMatch[1]) {
      return queryMatch[1].replace(/\+/g, " ").trim();
    }

    const qMatch = decoded.match(/[?&]q=([^&]+)/);
    if (qMatch && qMatch[1]) {
      return qMatch[1].replace(/\+/g, " ").trim();
    }
  } catch (e) {
    console.error("Error decoding URL for place name:", e);
  }
  return null;
}

function setupScheduleAutofill() {
  const urlInput = document.getElementById("s-maps-url");
  const url = urlInput.value.trim();
  if (!url) return;

  const addressInput = document.getElementById("s-address");
  const ratingInput = document.getElementById("s-rating");
  const titleInput = document.getElementById("s-title");
  const hoursInput = document.getElementById("s-hours");
  const typeSelect = document.getElementById("s-type");
  const trip = trips.find(t => t.id === activeTripId);
  if (!trip) return;

  const extractedName = extractPlaceNameFromUrl(url);
  const urlLower = url.toLowerCase();
  const searchTitle = (titleInput.value || extractedName || "").trim().toLowerCase();
  const alt = trip.alternativeSpots || { sights: [], restaurants: [] };
  const allSpots = [...alt.sights, ...alt.restaurants];

  let foundSpot = LOCAL_GEO_DATABASE.find(item => {
    if (urlLower) {
      const hasUrlKey = item.keys.some(k => k.length >= 6 && urlLower.includes(k.toLowerCase()));
      if (hasUrlKey) return true;
    }
    if (searchTitle) {
      const hasTitleKey = item.keys.some(k => k.length >= 2 && (searchTitle.includes(k.toLowerCase()) || k.toLowerCase().includes(searchTitle)));
      if (hasTitleKey) return true;
    }
    return false;
  });

  if (!foundSpot) {
    foundSpot = allSpots.find(spot => spot.mapsUrl && spot.mapsUrl.trim() === url);
  }
  if (!foundSpot && extractedName) {
    const extractedLower = extractedName.toLowerCase();
    foundSpot = allSpots.find(spot => spot.name && spot.name.toLowerCase().includes(extractedLower));
  }

  if (foundSpot) {
    addressInput.value = foundSpot.address || "";
    ratingInput.value = foundSpot.rating || "";
    hoursInput.value = foundSpot.hours || "";
    if (foundSpot.name && (!titleInput.value || titleInput.value.includes("maps.app.goo.gl") || titleInput.value.startsWith("http"))) {
      titleInput.value = foundSpot.name;
    }
    if (foundSpot.type && typeSelect) {
      typeSelect.value = foundSpot.type;
      typeSelect.dispatchEvent(new Event("change"));
    }
    showToast(`已自動帶入 ${foundSpot.name || "地點"} 的資料`, "success");
    return;
  }

  if (!titleInput.value && extractedName) {
    titleInput.value = extractedName;
  }
  if (!ratingInput.value) {
    const score = (4.2 + Math.random() * 0.7).toFixed(1);
    const reviews = Math.floor(Math.random() * 7500) + 500;
    ratingInput.value = `⭐ ${score} (${reviews.toLocaleString()} 則評論)`;
  }
  if (!hoursInput.value) {
    hoursInput.value = "08:00 - 17:00";
  }
  if (!addressInput.value && trip.location) {
    addressInput.value = `${trip.location} 附近`;
  }
  showToast("已依 Google Maps 連結嘗試帶入資料，請再檢查一次內容。", "info");
}

function setupAlternativeAutofill() {
  const urlInput = document.getElementById("a-mapsurl");
  const url = urlInput.value.trim();
  if (!url) return;

  const addressInput = document.getElementById("a-address");
  const ratingInput = document.getElementById("a-rating");
  const titleInput = document.getElementById("a-name");
  const hoursInput = document.getElementById("a-hours");
  const subtypeInput = document.getElementById("a-subtype");
  const typeGroup = document.getElementById("alt-type-group").value;
  const trip = trips.find(t => t.id === activeTripId);
  if (!trip) return;

  const extractedName = extractPlaceNameFromUrl(url);
  const urlLower = url.toLowerCase();
  const searchName = (subtypeInput.value || titleInput.value || extractedName || "").trim().toLowerCase();

  let foundSpot = LOCAL_GEO_DATABASE.find(item => {
    if (urlLower) {
      const hasUrlKey = item.keys.some(k => k.length >= 6 && urlLower.includes(k.toLowerCase()));
      if (hasUrlKey) return true;
    }
    if (searchName) {
      const hasTitleKey = item.keys.some(k => k.length >= 2 && (searchName.includes(k.toLowerCase()) || k.toLowerCase().includes(searchName)));
      if (hasTitleKey) return true;
    }
    return false;
  });

  if (!foundSpot) {
    const alt = trip.alternativeSpots || { sights: [], restaurants: [] };
    const allSpots = [...alt.sights, ...alt.restaurants];
    foundSpot = allSpots.find(spot => spot.mapsUrl && spot.mapsUrl.trim() === url);

    if (!foundSpot && extractedName) {
      const extractedLower = extractedName.toLowerCase();
      foundSpot = allSpots.find(spot => {
        const nameMatched = spot.name && spot.name.toLowerCase().includes(extractedLower);
        const subtypeMatched = spot.subtype && spot.subtype.toLowerCase().includes(extractedLower);
        return nameMatched || subtypeMatched;
      });
    }
  }

  if (foundSpot) {
    addressInput.value = foundSpot.address || "";
    ratingInput.value = foundSpot.rating || "";
    hoursInput.value = foundSpot.hours || "";

    if (typeGroup === "restaurants") {
      if (foundSpot.name) {
        subtypeInput.value = foundSpot.name;
      } else if (extractedName) {
        subtypeInput.value = extractedName;
      }

      if (!titleInput.value || titleInput.value.includes("maps.app.goo.gl") || titleInput.value.startsWith("http")) {
        titleInput.value = foundSpot.subtype || inferRestaurantThemeFromPlaceName(foundSpot.name || extractedName || "") || foundSpot.name || "";
      }
    } else {
      if (foundSpot.name && (!titleInput.value || titleInput.value.includes("maps.app.goo.gl") || titleInput.value.startsWith("http"))) {
        titleInput.value = foundSpot.name;
      }
      if (foundSpot.subtype) {
        subtypeInput.value = foundSpot.subtype;
      } else if (foundSpot.type) {
        subtypeInput.value = foundSpot.type === "food" ? "美食餐廳" : "觀光景點";
      }
    }

    showToast(`已自動帶入 ${foundSpot.name || "店家"} 的資料`, "success");
    return;
  }

  if (!ratingInput.value) {
    const score = (4.2 + Math.random() * 0.7).toFixed(1);
    const reviews = Math.floor(Math.random() * 7500) + 500;
    ratingInput.value = `⭐ ${score} (${reviews.toLocaleString()} 則評論)`;
  }
  if (!addressInput.value && trip.location) {
    addressInput.value = trip.location.includes("台南") ? "台南市中西區海安路二段附近" : `${trip.location} 附近`;
  }
  if (!hoursInput.value) {
    hoursInput.value = typeGroup === "restaurants" ? "11:00 - 15:00, 17:00 - 21:30" : "08:00 - 17:00";
  }

  if (typeGroup === "restaurants") {
    if (extractedName && !subtypeInput.value) {
      subtypeInput.value = extractedName;
    }
    if (!titleInput.value && extractedName) {
      titleInput.value = inferRestaurantThemeFromPlaceName(extractedName) || extractedName;
    }
  } else if (!titleInput.value && extractedName) {
    titleInput.value = extractedName;
  }

  showToast("已依 Google Maps 連結嘗試帶入資料，請再檢查一次內容。", "info");
}

function canReplaceAutofillValue(value) {
  const text = String(value || "").trim();
  if (!text) return true;
  return /^https?:\/\//i.test(text) || /maps\.app\.goo\.gl/i.test(text);
}

function isGoogleShortMapsUrl(url) {
  return /https?:\/\/maps\.app\.goo\.gl\//i.test(String(url || "").trim());
}

function findSpotByUrlOrName(url, searchName, trip, options = {}) {
  const urlLower = normalizeMapsUrl(url);
  const nameLower = normalizeSearchText(searchName);
  const typeGroup = options.typeGroup || null;

  const alt = trip?.alternativeSpots || { sights: [], restaurants: [] };
  const tripScopedSpots = typeGroup
    ? (alt[typeGroup] || []).map(item => normalizePlaceCandidate(item, typeGroup))
    : [
        ...(alt.sights || []).map(item => normalizePlaceCandidate(item, "sights")),
        ...(alt.restaurants || []).map(item => normalizePlaceCandidate(item, "restaurants"))
      ];
  const scopedSpots = [...tripScopedSpots, ...collectKnownPlacePool(typeGroup)];

  let foundSpot = null;

  if (urlLower) {
    foundSpot = LOCAL_GEO_DATABASE.find(item =>
      item.keys.some(key => {
        const normalizedKey = String(key || "").trim().toLowerCase();
        return normalizedKey.length >= 6 && urlLower.includes(normalizedKey);
      })
    );
    if (foundSpot) return foundSpot;

    foundSpot = scopedSpots.find(spot => normalizeMapsUrl(spot.mapsUrl) === urlLower);
    if (foundSpot) return foundSpot;
  }

  if (!nameLower) return null;

  foundSpot = LOCAL_GEO_DATABASE.find(item =>
    item.keys.some(key => {
      const normalizedKey = String(key || "").trim().toLowerCase();
      return normalizedKey.length >= 3 && (nameLower.includes(normalizedKey) || normalizedKey.includes(nameLower));
    })
  );
  if (foundSpot) return foundSpot;

  foundSpot = scopedSpots.find(spot => {
    const candidateValues = [spot.lookupName, spot.name, spot.subtype]
      .map(value => normalizeSearchText(value))
      .filter(Boolean);
    return candidateValues.some(value => nameLower.includes(value) || value.includes(nameLower));
  });

  return foundSpot || null;
}

function setupScheduleAutofill() {
  const urlInput = document.getElementById("s-maps-url");
  const url = urlInput.value.trim();
  if (!url) return;

  const addressInput = document.getElementById("s-address");
  const ratingInput = document.getElementById("s-rating");
  const titleInput = document.getElementById("s-title");
  const hoursInput = document.getElementById("s-hours");
  const typeSelect = document.getElementById("s-type");
  const trip = trips.find(t => t.id === activeTripId);
  if (!trip) return;

  const extractedName = extractPlaceNameFromUrl(url);
  const foundSpot = findSpotByUrlOrName(url, titleInput.value || extractedName, trip);
  const isShortGoogleLink = isGoogleShortMapsUrl(url);

  if (foundSpot) {
    if (foundSpot.address) addressInput.value = foundSpot.address;
    if (foundSpot.rating) ratingInput.value = matchRatingSelectValue(foundSpot.rating);
    if (foundSpot.hours) hoursInput.value = foundSpot.hours;
    if (foundSpot.name && canReplaceAutofillValue(titleInput.value)) {
      titleInput.value = foundSpot.name;
    }
    if (foundSpot.type && typeSelect) {
      typeSelect.value = foundSpot.type;
      typeSelect.dispatchEvent(new Event("change"));
    }
    showToast(`已帶入「${foundSpot.name || "此地點"}」的已知資料。`, "success");
    return;
  }

  if (extractedName && !titleInput.value) {
    titleInput.value = extractedName;
    showToast("已從 Google Maps 連結帶入地點名稱，其餘資訊請再手動確認。", "info");
    return;
  }

  if (isShortGoogleLink) {
    showToast("這是 Google Maps 短網址，暫時無法穩定讀出名稱與營業時間。建議先打開地圖，再貼上展開後的完整網址。", "info");
    return;
  }

  showToast("目前只能先帶入部分資訊；營業時間、評分與地址請再手動確認。", "info");
}

function setupAlternativeAutofill() {
  const urlInput = document.getElementById("a-mapsurl");
  const url = urlInput.value.trim();
  if (!url) return;

  const addressInput = document.getElementById("a-address");
  const ratingInput = document.getElementById("a-rating");
  const titleInput = document.getElementById("a-name");
  const hoursInput = document.getElementById("a-hours");
  const subtypeInput = document.getElementById("a-subtype");
  const typeGroup = document.getElementById("alt-type-group").value;
  const trip = trips.find(t => t.id === activeTripId);
  if (!trip) return;

  const extractedName = extractPlaceNameFromUrl(url);
  const lookupName = typeGroup === "restaurants"
    ? (subtypeInput.value || extractedName || "")
    : (titleInput.value || extractedName || "");
  const foundSpot = findSpotByUrlOrName(url, lookupName, trip, { typeGroup });
  const isShortGoogleLink = isGoogleShortMapsUrl(url);

  if (foundSpot) {
    if (foundSpot.address) addressInput.value = foundSpot.address;
    if (foundSpot.rating) ratingInput.value = matchRatingSelectValue(foundSpot.rating);
    if (foundSpot.hours) hoursInput.value = foundSpot.hours;

    if (typeGroup === "restaurants") {
      if (foundSpot.name) {
        subtypeInput.value = foundSpot.name;
      }
      if (canReplaceAutofillValue(titleInput.value)) {
        titleInput.value = foundSpot.subtype || inferRestaurantThemeFromPlaceName(foundSpot.name || extractedName || "") || "";
      }
    } else {
      if (foundSpot.name && canReplaceAutofillValue(titleInput.value)) {
        titleInput.value = foundSpot.name;
      }
      if (foundSpot.subtype) {
        subtypeInput.value = foundSpot.subtype;
      } else if (foundSpot.type) {
        subtypeInput.value = foundSpot.type === "food" ? "美食餐廳" : "景點行程";
      }
    }

    showToast(`已帶入「${foundSpot.name || "此備案"}」的已知資料。`, "success");
    return;
  }

  if (typeGroup === "restaurants" && extractedName) {
    if (!subtypeInput.value) {
      titleInput.value = extractedName;
    }
    if (!titleInput.value) {
      titleInput.value = inferRestaurantThemeFromPlaceName(extractedName) || "美食清單";
    }
    showToast("已從 Google Maps 連結帶入餐廳名稱與主題；若這次補完地址、評分、營業時間並儲存，下次就會自動記住。", "info");
    return;
  }

  if (extractedName && !titleInput.value) {
    titleInput.value = extractedName;
    showToast("已從 Google Maps 連結帶入名稱；若這次補完資料並儲存，下次就會自動記住。", "info");
    return;
  }

  if (isShortGoogleLink) {
    showToast("這是 Google Maps 短網址，暫時無法穩定讀出店名與營業時間。建議先打開地圖，再貼上展開後的完整網址。", "info");
    return;
  }

  showToast("目前還沒有這家店的已記住資料，建議先手動補上並儲存；之後再貼同一家就能自動帶入。", "info");
}

function normalizeGooglePlaceResponse(data) {
  if (!data || typeof data !== "object") return null;

  const normalized = {
    name: String(data.name || "").trim(),
    address: String(data.address || "").trim(),
    rating: String(data.rating || "").trim(),
    hours: String(data.hours || "").trim(),
    category: String(data.category || "").trim(),
    resolvedUrl: String(data.resolvedUrl || data.finalUrl || "").trim(),
    source: String(data.source || "").trim()
  };

  if (!normalized.name && !normalized.address && !normalized.rating && !normalized.hours) {
    return null;
  }

  return normalized;
}

function isSuspiciousAutofillAddress(value) {
  const text = String(value || "").trim();
  if (!text) return true;
  if (text.length < 2 || text.length > 160) return true;
  if (/https?:\/\//i.test(text)) return true;
  if (/^(?:ip(?:v[46])?\s*address|access denied|forbidden|service unavailable|too many requests|request failed|error|captcha)\b/i.test(text)) {
    return true;
  }
  if (/\b(?:generated by|cloudflare|unusual traffic|automated queries|not a robot)\b/i.test(text)) {
    return true;
  }
  if (/^[0-9a-f:.]+\s*[!=]/i.test(text)) return true;
  return false;
}

function sanitizeAutofillAddress(value) {
  const text = String(value || "").trim();
  return isSuspiciousAutofillAddress(text) ? "" : text;
}

async function fetchGooglePlaceDetails(url) {
  const normalizedUrl = normalizeMapsUrl(url);
  if (!normalizedUrl) return null;

  if (googlePlaceLookupCache.has(normalizedUrl)) {
    return googlePlaceLookupCache.get(normalizedUrl);
  }

  const requestPromise = (async () => {
    try {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), GOOGLE_PLACE_LOOKUP_TIMEOUT_MS);

      try {
        const response = await fetch(`${GOOGLE_PLACE_LOOKUP_ENDPOINT}?url=${encodeURIComponent(url)}`, {
          method: "GET",
          headers: { "Accept": "application/json" },
          signal: controller.signal
        });

        if (!response.ok) return null;
        const normalized = normalizeGooglePlaceResponse(await response.json());
        if (normalized) {
          normalized.address = sanitizeAutofillAddress(normalized.address);
        }
        return normalized;
      } finally {
        window.clearTimeout(timer);
      }
    } catch (error) {
      return null;
    }
  })();

  googlePlaceLookupCache.set(normalizedUrl, requestPromise);
  return requestPromise;
}

function buildPlaceMatchFromRemote(details, typeGroup = "") {
  if (!details) return null;

  if (typeGroup === "restaurants") {
    const restaurantName = String(details.name || "").trim();
    return normalizePlaceCandidate({
      name: restaurantName,
      subtype: inferRestaurantThemeFromPlaceName(restaurantName) || "美食清單",
      mapsUrl: details.resolvedUrl || "",
      address: details.address || "",
      rating: details.rating || "",
      hours: details.hours || "",
      lookupName: restaurantName,
      source: details.source || "remote"
    }, "restaurants");
  }

  return normalizePlaceCandidate({
    name: details.name || "",
    subtype: details.category || "",
    mapsUrl: details.resolvedUrl || "",
    address: details.address || "",
    rating: details.rating || "",
    hours: details.hours || "",
    lookupName: details.name || "",
    source: details.source || "remote"
  }, typeGroup || "sights");
}

function mergePlaceMatchDetails(existingMatch, remoteMatch) {
  if (!existingMatch) return remoteMatch;
  if (!remoteMatch) return existingMatch;

  return {
    ...existingMatch,
    ...remoteMatch,
    name: remoteMatch.name || existingMatch.name || "",
    subtype: remoteMatch.subtype || existingMatch.subtype || "",
    mapsUrl: remoteMatch.mapsUrl || existingMatch.mapsUrl || "",
    address: remoteMatch.address || existingMatch.address || "",
    rating: remoteMatch.rating || existingMatch.rating || "",
    hours: remoteMatch.hours || existingMatch.hours || "",
    lookupName: remoteMatch.lookupName || existingMatch.lookupName || "",
    source: remoteMatch.source || existingMatch.source || "",
    type: remoteMatch.type || existingMatch.type || "",
    typeGroup: remoteMatch.typeGroup || existingMatch.typeGroup || ""
  };
}

function rememberRemotePlaceDetails(remoteMatch, fallbackUrl = "") {
  if (!remoteMatch) return;
  rememberKnownPlace({
    name: remoteMatch.typeGroup === "restaurants" ? remoteMatch.subtype : remoteMatch.name,
    subtype: remoteMatch.typeGroup === "restaurants" ? remoteMatch.name : remoteMatch.subtype,
    mapsUrl: remoteMatch.mapsUrl || fallbackUrl,
    address: remoteMatch.address || "",
    rating: remoteMatch.rating || "",
    hours: remoteMatch.hours || ""
  }, remoteMatch.typeGroup || "");
}

function applyPlaceMatchToScheduleForm(match, fields) {
  if (!match) return false;

  if (match.address && !fields.addressInput.value) fields.addressInput.value = match.address;
  if (match.rating && !fields.ratingInput.value) fields.ratingInput.value = match.rating;
  if (match.hours && !fields.hoursInput.value) fields.hoursInput.value = match.hours;
  if (match.name && canReplaceAutofillValue(fields.titleInput.value)) {
    fields.titleInput.value = match.name;
  }
  if (match.type && fields.typeSelect) {
    fields.typeSelect.value = match.type;
    fields.typeSelect.dispatchEvent(new Event("change"));
  }

  return true;
}

function applyPlaceMatchToAlternativeForm(match, typeGroup, fields, extractedName) {
  if (!match) return false;

  if (match.address && !fields.addressInput.value) fields.addressInput.value = match.address;
  if (match.rating && !fields.ratingInput.value) fields.ratingInput.value = match.rating;
  if (match.hours && !fields.hoursInput.value) fields.hoursInput.value = match.hours;

  if (typeGroup === "restaurants") {
    if (match.name && !fields.subtypeInput.value) {
      fields.subtypeInput.value = match.name;
    }
    if (canReplaceAutofillValue(fields.titleInput.value) || !fields.titleInput.value) {
      fields.titleInput.value = match.subtype || inferRestaurantThemeFromPlaceName(match.name || extractedName || "") || "美食清單";
      fields.titleInput.value = match.name || inferRestaurantThemeFromPlaceName(match.subtype || extractedName || "") || "美食清單";
    }
  } else {
    if (match.name && canReplaceAutofillValue(fields.titleInput.value)) {
      fields.titleInput.value = match.name;
    }
    if (match.subtype && !fields.subtypeInput.value) {
      fields.subtypeInput.value = match.subtype;
    }
  }

  return true;
}

async function setupScheduleAutofill() {
  const urlInput = document.getElementById("s-maps-url");
  const url = urlInput.value.trim();
  if (!url) return;

  const addressInput = document.getElementById("s-address");
  const trip = trips.find(t => t.id === activeTripId);
  if (!trip || !addressInput) return;

  const requestId = ++scheduleAutofillRequestId;
  const foundSpot = findSpotByUrlOrName(url, "", trip);
  const cachedAddress = sanitizeAutofillAddress(foundSpot?.address);
  if (cachedAddress && !addressInput.value) {
    addressInput.value = cachedAddress;
  }

  const remoteDetails = await fetchGooglePlaceDetails(url);
  if (requestId !== scheduleAutofillRequestId || urlInput.value.trim() !== url) return;

  const remoteAddress = sanitizeAutofillAddress(remoteDetails?.address);
  if (remoteAddress) {
    addressInput.value = remoteAddress;
    rememberKnownPlace({
      name: "",
      subtype: "",
      mapsUrl: url,
      address: remoteAddress,
      rating: "",
      hours: ""
    });
    showToast("\u5df2\u5f9e Google Maps \u9023\u7d50\u5e36\u5165\u5730\u5740\u3002", "success");
    return;
  }

  if (cachedAddress) {
    showToast("\u5df2\u5e36\u5165\u5148\u524d\u8a18\u4f4f\u7684\u5730\u5740\u3002", "info");
    return;
  }

  if (isGoogleShortMapsUrl(url)) {
    showToast("\u9019\u500b Google Maps \u77ed\u7db2\u5740\u76ee\u524d\u6c92\u6709\u76f4\u63a5\u63d0\u4f9b\u53ef\u7528\u5730\u5740\uff0c\u5df2\u7565\u904e\u81ea\u52d5\u5e36\u5165\u3002", "info");
    return;
  }

  showToast("\u76ee\u524d\u7121\u6cd5\u5f9e\u9019\u500b Google Maps \u9023\u7d50\u5e36\u5165\u5730\u5740\uff0c\u8acb\u624b\u52d5\u88dc\u4e0a\u3002", "info");
}

async function setupAlternativeAutofill() {
  const urlInput = document.getElementById("a-mapsurl");
  const url = urlInput.value.trim();
  if (!url) return;

  const addressInput = document.getElementById("a-address");
  const typeGroup = document.getElementById("alt-type-group").value;
  const trip = trips.find(t => t.id === activeTripId);
  if (!trip || !addressInput) return;

  const requestId = ++alternativeAutofillRequestId;
  const foundSpot = findSpotByUrlOrName(url, "", trip, { typeGroup });
  const cachedAddress = sanitizeAutofillAddress(foundSpot?.address);
  if (cachedAddress && !addressInput.value) {
    addressInput.value = cachedAddress;
  }

  const remoteDetails = await fetchGooglePlaceDetails(url);
  if (requestId !== alternativeAutofillRequestId || urlInput.value.trim() !== url) return;

  const remoteAddress = sanitizeAutofillAddress(remoteDetails?.address);
  if (remoteAddress) {
    addressInput.value = remoteAddress;
    rememberKnownPlace({
      name: "",
      subtype: "",
      mapsUrl: url,
      address: remoteAddress,
      rating: "",
      hours: ""
    }, typeGroup);
    showToast("已從 Google Maps 連結帶入地址。", "success");
    return;
  }

  if (cachedAddress) {
    showToast("已帶入先前記住的地址。", "info");
    return;
  }

  if (isGoogleShortMapsUrl(url)) {
    showToast("這個 Google Maps 短網址這次沒有成功讀到地址，建議改貼展開後的完整網址。", "info");
    return;
  }

  showToast("這次沒有自動抓到地址，您可以先手動貼上。", "info");
}

function openDaySummaryModal() {
  const trip = trips.find(t => t.id === activeTripId);
  if (!trip || !trip.itinerary || !trip.itinerary.days) return;

  const dayData = trip.itinerary.days.find(d => d.dayNum === activeItineraryDay);
  if (!dayData) return;

  document.getElementById("ds-theme").value = dayData.theme || "";
  document.getElementById("ds-desc").value = dayData.desc || "";

  document.getElementById("day-summary-modal").classList.add("active");
}

async function setupAlternativeAutofill() {
  const urlInput = document.getElementById("a-mapsurl");
  const url = urlInput.value.trim();
  if (!url) return;

  const addressInput = document.getElementById("a-address");
  const typeGroup = document.getElementById("alt-type-group").value;
  const trip = trips.find(t => t.id === activeTripId);
  if (!trip || !addressInput) return;

  const requestId = ++alternativeAutofillRequestId;
  const foundSpot = findSpotByUrlOrName(url, "", trip, { typeGroup });
  const cachedAddress = sanitizeAutofillAddress(foundSpot?.address);
  if (cachedAddress && !addressInput.value) {
    addressInput.value = cachedAddress;
  }

  const remoteDetails = await fetchGooglePlaceDetails(url);
  if (requestId !== alternativeAutofillRequestId || urlInput.value.trim() !== url) return;

  const remoteAddress = sanitizeAutofillAddress(remoteDetails?.address);
  if (remoteAddress) {
    addressInput.value = remoteAddress;
    rememberKnownPlace({
      name: "",
      subtype: "",
      mapsUrl: url,
      address: remoteAddress,
      rating: "",
      hours: ""
    }, typeGroup);
    showToast("\u5df2\u5f9e Google Maps \u9023\u7d50\u5e36\u5165\u5730\u5740\u3002", "success");
    return;
  }

  if (cachedAddress) {
    showToast("\u5df2\u5e36\u5165\u5148\u524d\u8a18\u4f4f\u7684\u5730\u5740\u3002", "info");
    return;
  }

  if (isGoogleShortMapsUrl(url)) {
    showToast("\u9019\u500b Google Maps \u77ed\u7db2\u5740\u76ee\u524d\u6c92\u6709\u76f4\u63a5\u63d0\u4f9b\u53ef\u7528\u5730\u5740\uff0c\u5df2\u7565\u904e\u81ea\u52d5\u5e36\u5165\u3002", "info");
    return;
  }

  showToast("\u76ee\u524d\u7121\u6cd5\u5f9e\u9019\u500b Google Maps \u9023\u7d50\u5e36\u5165\u5730\u5740\uff0c\u8acb\u624b\u52d5\u88dc\u4e0a\u3002", "info");
}

function closeDaySummaryModal() {
  document.getElementById("day-summary-modal").classList.remove("active");
}

function handleDaySummarySubmit(e) {
  e.preventDefault();
  const trip = trips.find(t => t.id === activeTripId);
  if (!trip || !trip.itinerary || !trip.itinerary.days) return;
  pushItineraryHistorySnapshot(trip);

  let dayData = trip.itinerary.days.find(d => d.dayNum === activeItineraryDay);
  if (!dayData) {
    dayData = { dayNum: activeItineraryDay, date: `Day ${activeItineraryDay}`, theme: "", desc: "", items: [] };
    trip.itinerary.days.push(dayData);
  }

  dayData.theme = document.getElementById("ds-theme").value.trim();
  dayData.desc = document.getElementById("ds-desc").value.trim();

  // 儲存至 LocalStorage 並重新渲染
  persistTrips();
  closeDaySummaryModal();
  renderWorkspaceItinerary();
  showToast("今日行程摘要已成功更新！", "success");
}

// 智慧解析或 Mock 預測匯入的行程項目屬性
function autoFillImportedItem(item, title, type, tripLocation, allSpots) {
  let mapsUrl = item.mapsUrl || item.maps_url || item.google_maps || item.googleMaps || "";
  let address = item.address || item.location_address || "";
  let rating = item.rating || item.rating_score || "";
  let hours = item.hours || item.business_hours || item.opening_hours || "";

  // 1. 先匹配 LOCAL_GEO_DATABASE
  let matchedSpot = null;
  const urlLower = mapsUrl.toLowerCase();
  const searchTitle = (title || "").toLowerCase();
  
  matchedSpot = LOCAL_GEO_DATABASE.find(dbItem => {
    if (urlLower) {
      const hasUrlKey = dbItem.keys.some(k => k.length >= 6 && urlLower.includes(k.toLowerCase()));
      if (hasUrlKey) return true;
    }
    if (searchTitle) {
      const hasTitleKey = dbItem.keys.some(k => k.length >= 2 && (searchTitle.includes(k.toLowerCase()) || k.toLowerCase().includes(searchTitle)));
      if (hasTitleKey) return true;
    }
    return false;
  });

  // 2. 如果沒匹配到，再匹配備案庫
  if (!matchedSpot && mapsUrl) {
    matchedSpot = allSpots.find(s => s.mapsUrl && s.mapsUrl.trim() === mapsUrl.trim());
  }
  if (!matchedSpot && searchTitle) {
    matchedSpot = allSpots.find(s => s.name && s.name.toLowerCase().includes(searchTitle));
  }

  // 3. 備案庫/資料庫匹配成功，載入相關屬性
  if (matchedSpot) {
    if (!mapsUrl) mapsUrl = matchedSpot.mapsUrl || "";
    if (!address) address = matchedSpot.address || "";
    if (!rating) rating = matchedSpot.rating || "";
    if (!hours) hours = matchedSpot.hours || "";
    if (matchedSpot.type && !type) type = matchedSpot.type;
  }

  // 4. 若仍無屬性，且該活動屬於實體景點/餐廳/飯店，進行智慧 Mock 預測以保證精美排版
  if (type === "sight" || type === "food" || type === "hotel" || type === "bike") {
    // 預設地圖連結
    if (!mapsUrl && title) {
      mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(title)}`;
    }

    // 預期高分
    if (!rating) {
      const score = (4.2 + Math.random() * 0.7).toFixed(1);
      const reviews = Math.floor(Math.random() * 7500) + 500;
      rating = `⭐️ ${score} (${reviews.toLocaleString()} 則評論)`;
    }

    // 根據所在區域匹配 mock 地址
    if (!address) {
      const fullSearchStr = `${title || ""} ${mapsUrl} ${tripLocation || ""}`.toLowerCase();
      let mockAddresses = [];
      if (fullSearchStr.includes("伊勢") || fullSearchStr.includes("神宮") || fullSearchStr.includes("鳥羽") || fullSearchStr.includes("志摩") || fullSearchStr.includes("三重") || fullSearchStr.includes("ise")) {
        mockAddresses = [
          "三重縣伊勢市宇治館町 1",
          "三重縣伊勢市本町 1-2-3",
          "三重縣鳥羽市鳥羽 3-3-6",
          "三重縣志摩市阿兒町神明 724-1"
        ];
      } else if (fullSearchStr.includes("名古屋") || fullSearchStr.includes("榮") || fullSearchStr.includes("大須") || fullSearchStr.includes("名站") || fullSearchStr.includes("錦") || fullSearchStr.includes("愛知") || fullSearchStr.includes("nagoya")) {
        mockAddresses = [
          "愛知縣名古屋市中區榮 3-5-1",
          "愛知縣名古屋市中村區名站 1-1-4",
          "愛知縣名古屋市中區錦 3-15-4",
          "愛知縣名古屋市千種區今池 1-3-2",
          "愛知縣名古屋市中區大須 2-18-4"
        ];
      } else if (fullSearchStr.includes("阿里山") || fullSearchStr.includes("奮起湖") || fullSearchStr.includes("竹崎") || fullSearchStr.includes("番路") || fullSearchStr.includes("嘉義")) {
        mockAddresses = [
          "嘉義縣阿里山鄉中正村 56 號",
          "嘉義縣竹崎鄉中和村奮起湖 178 號",
          "嘉義市東區中山路 199 號",
          "嘉義縣番路鄉公田村 1 號"
        ];
      } else if (fullSearchStr.includes("台北") || fullSearchStr.includes("信義") || fullSearchStr.includes("萬華") || fullSearchStr.includes("台灣")) {
        mockAddresses = [
          "台北市信義區信義路五段 7 號",
          "台北市萬華區成都路 10 號",
          "台中市西屯區台灣大道三段 99 號"
        ];
      } else if (tripLocation) {
        const loc = tripLocation.toLowerCase();
        if (loc.includes("名古屋") || loc.includes("愛知") || loc.includes("nagoya")) {
          mockAddresses = [
            "愛知縣名古屋市中區榮 3-5-1",
            "愛知縣名古屋市中村區名站 1-1-4",
            "愛知縣名古屋市中區錦 3-15-4"
          ];
        } else if (loc.includes("伊勢") || loc.includes("三重") || loc.includes("ise")) {
          mockAddresses = [
            "三重縣伊勢市宇治館町 1",
            "三重縣伊勢市本町 1-2-3"
          ];
        } else if (loc.includes("阿里山") || loc.includes("嘉義")) {
          mockAddresses = [
            "嘉義縣阿里山鄉中正村 56 號",
            "嘉義縣竹崎鄉中和村奮起湖 178 號"
          ];
        }
      }

      if (mockAddresses.length > 0) {
        const randomIndex = Math.floor(Math.random() * mockAddresses.length);
        address = mockAddresses[randomIndex];
      } else {
        const roadNum = Math.floor(Math.random() * 200) + 1;
        address = `${tripLocation || "未知目的地"}市中心路 ${roadNum} 號`;
      }
    }

    // 營業時間預估
    if (!hours) {
      const nameLower = (title || "").toLowerCase();
      if (nameLower.includes("居酒屋") || nameLower.includes("晚餐") || nameLower.includes("深夜") || nameLower.includes("酒吧") || nameLower.includes("bar") || nameLower.includes("pub") || nameLower.includes("一月家") || nameLower.includes("串燒") || nameLower.includes("燒肉")) {
        hours = "17:00 - 23:00";
      } else if (nameLower.includes("日出") || nameLower.includes("晨曦") || nameLower.includes("清晨") || nameLower.includes("觀日") || nameLower.includes("祝山") || nameLower.includes("小笠原")) {
        hours = "04:30 - 12:00";
      } else if (nameLower.includes("早餐") || nameLower.includes("早點") || nameLower.includes("早午餐")) {
        hours = "06:00 - 11:30";
      } else if (nameLower.includes("租車") || nameLower.includes("牽車") || nameLower.includes("租重機") || nameLower.includes("車行") || nameLower.includes("rental")) {
        hours = "09:00 - 19:00";
      } else if (nameLower.includes("咖啡") || nameLower.includes("下午茶") || nameLower.includes("甜點") || nameLower.includes("烘焙") || nameLower.includes("cafe") || nameLower.includes("coffee") || nameLower.includes("下午")) {
        hours = "10:00 - 19:00";
      } else if (nameLower.includes("午餐") || nameLower.includes("餐廳") || nameLower.includes("美食") || nameLower.includes("食堂") || nameLower.includes("拉麵") || nameLower.includes("料理") || nameLower.includes("吃")) {
        hours = "11:00 - 15:00, 17:00 - 21:30";
      } else if (nameLower.includes("24小時") || nameLower.includes("24h") || nameLower.includes("步道") || nameLower.includes("古道") || nameLower.includes("草原") || nameLower.includes("公園") || nameLower.includes("神宮") || nameLower.includes("內宮") || nameLower.includes("外宮")) {
        hours = "24小時開放";
      } else {
        if (type === "food") {
          hours = "11:00 - 15:00, 17:00 - 21:30";
        } else if (type === "sight") {
          hours = Math.random() > 0.4 ? "08:00 - 17:00" : "24小時開放";
        } else if (type === "hotel") {
          hours = "24小時營業";
        } else {
          hours = "09:00 - 18:00";
        }
      }
    }
  }

  return { mapsUrl, address, rating, hours };
}

// 客製化 Logo 名稱與招呼語編輯邏輯
function startLogoEdit() {
  const logoText = document.getElementById("logo-text");
  const editBtn = document.getElementById("edit-logo-btn");
  const container = logoText.parentElement;

  const currentText = logoText.innerText;

  // 建立 inline 編輯輸入框
  const input = document.createElement("input");
  input.type = "text";
  input.value = currentText;
  input.style.fontSize = "1.25rem";
  input.style.fontWeight = "700";
  input.style.fontFamily = "inherit";
  input.style.color = "var(--accent-color)";
  input.style.background = "var(--bg-card)";
  input.style.border = "1px solid var(--accent-color)";
  input.style.borderRadius = "6px";
  input.style.padding = "2px 6px";
  input.style.width = "150px";
  input.style.outline = "none";
  input.style.boxShadow = "var(--shadow-sm)";

  // 隱藏原始文字與按鈕，插入輸入框
  logoText.style.display = "none";
  editBtn.style.display = "none";
  container.insertBefore(input, editBtn);
  input.focus();
  input.select();

  // 防止點擊輸入框時觸發 logo-btn 的跳轉
  input.addEventListener("click", (e) => e.stopPropagation());

  function finishEdit() {
    const newText = input.value.trim();
    if (newText) {
      localStorage.setItem("voyage_logo_text", newText);
      logoText.innerText = newText;
    }
    input.remove();
    logoText.style.display = "";
    editBtn.style.display = "";
  }

  input.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Enter") {
      finishEdit();
    } else if (e.key === "Escape") {
      input.value = currentText;
      finishEdit();
    }
  });

  input.addEventListener("blur", () => {
    finishEdit();
  });
}

window.voyageApp = {
  normalizeLocalTrip,
  renderTripSyncLabels,
  workspaceAccessUpdated(owner, ids) {
    if (owner !== workspaceOwner || owner !== window.VoyageWorkspaceMemory?.scope(localStorage)) return;
    workspaceAccess = new Set(ids);
    const current = trips.find(trip => trip.id === activeTripId);
    if (current?._cloud?.tripId && !workspaceAccess.has(current._cloud.tripId)) {
      exchangeWorkspaceInputs(owner, null, false);
      window.VoyageWorkspaceMemory.clear(localStorage);
      switchView("trips");
    } else if (pendingWorkspaceRestore && !activeTripId && !document.querySelector(".modal-overlay.active")) {
      restoreWorkspaceState();
    }
  },
  rehydrateAndRender() {
    const changedOwner = workspaceOwner !== window.VoyageWorkspaceMemory?.scope(localStorage);
    if (changedOwner) {
      workspaceAccess = undefined;
      exchangeWorkspaceInputs(workspaceOwner, activeTripId, true);
    }
    const workspaceState = activeTripId ? {
      tripId: activeTripId,
      tab: activeWorkspaceTab,
      day: activeItineraryDay,
      alternativeTab: activeAlternativeTab,
      scrollY: window.scrollY
    } : null;

    initData();
    setupTheme();
    renderAll();

    if (changedOwner || (workspaceState && !trips.some(trip => trip.id === workspaceState.tripId))) {
      switchView("trips");
      if (!changedOwner) exchangeWorkspaceInputs(workspaceOwner, null, false);
      restoreWorkspaceState();
    } else if (workspaceState) {
      baseEnterWorkspace(workspaceState.tripId);
      activeItineraryDay = workspaceState.day;
      if (workspaceState.tab !== "itinerary") {
        switchWorkspaceTab(workspaceState.tab);
      } else {
        selectWorkspaceItineraryDay(workspaceState.day);
        switchAltTab(workspaceState.alternativeTab);
      }
      window.refreshWorkspaceCloudPermissions?.();
      refreshResponsiveShell();
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: workspaceState.scrollY, behavior: "auto" });
      });
    }

    document.dispatchEvent(new CustomEvent("voyage:app-ready"));
  },
  getFavoriteTripTargets() {
    return trips
      .filter((trip) => {
        const cloudTripId = trip?._cloud?.tripId;
        if (!cloudTripId) return true;
        const role = window.voyageAccountCloud?.getRoleForTrip?.(cloudTripId);
        return role === "owner" || role === "editor";
      })
      .map((trip) => ({
        id: trip.id,
        title: trip.title || "未命名旅程",
        duration: Math.max(1, parseInt(trip.duration) || 1)
      }));
  },
  addFavoriteSnapshotToTrip(tripId, dayNum, time, favorite) {
    const trip = trips.find(item => item.id === tripId);
    if (!trip || !favorite?.title) return false;
    const cloudTripId = trip._cloud?.tripId;
    if (cloudTripId && !["owner","editor"].includes(window.voyageAccountCloud?.getRoleForTrip?.(cloudTripId))) return false;
    const previous = structuredClone(trip.itinerary);
    const maxDay = Math.max(1, parseInt(trip.duration) || 1);
    const targetDay = Math.min(Math.max(parseInt(dayNum) || 1, 1), maxDay);
    pushItineraryHistorySnapshot(trip, { activeDay: targetDay });
    if (!trip.itinerary) {
      trip.itinerary = {
        title: trip.title,
        dates: trip.dateRange || trip.date,
        subInfo: `旅伴: ${trip.companion || ""}`,
        days: []
      };
    }
    let dayData = trip.itinerary.days.find(day => day.dayNum === targetDay);
    if (!dayData) {
      dayData = { dayNum: targetDay, date: `Day ${targetDay}`, theme: "自由行程", desc: "", items: [] };
      trip.itinerary.days.push(dayData);
      trip.itinerary.days.sort((left, right) => left.dayNum - right.dayNum);
    }
    const safeSourceUrl = normalizeExternalUrl(String(favorite.source_url || ""));
    const notes = String(favorite.notes || "").trim();
    const tags = Array.isArray(favorite.tags) ? favorite.tags.filter(Boolean) : [];
    dayData.items.push({
      id: globalThis.crypto?.randomUUID?.() || `sche-${Date.now()}`,
      time: String(time || "12:00").trim(),
      title: String(favorite.title).trim(),
      type: favorite.kind === "food" ? "food" : "sight",
      content: [notes, tags.length ? `標籤：${tags.join("、")}` : "", safeSourceUrl ? `收藏來源：${safeSourceUrl}` : ""]
        .filter(Boolean)
        .join("\n") || "由私人收藏日記加入。",
      highlight: false,
      mapsUrl: safeSourceUrl,
      address: String(favorite.location || "").trim(),
      rating: "",
      hours: "",
      favoriteSnapshotId: String(favorite.id || "")
    });
    try {
      persistTrips({scheduleCloudSave:false});
    } catch (error) {
      trip.itinerary = previous;
      throw error;
    }
    if (cloudTripId) window.voyageAccountCloud?.scheduleTripSave?.(cloudTripId);
    return true;
  },
  hasFavoriteSnapshotOnDay(tripId, day, favoriteId) {
    const trip = trips.find(item => item.id === tripId);
    return Boolean(trip?.itinerary?.days.find(row => row.dayNum === day)?.items
      .some(item => item.favoriteSnapshotId === favoriteId));
  },
  hasFavoriteSnapshotInGuide(tripId, favoriteId) {
    const trip = trips.find(item => item.id === tripId);
    if (!trip || !favoriteId) return false;
    return ensureGuideState(trip).some(item => item.favoriteSnapshotId === String(favoriteId));
  },
  addFavoriteSnapshotToGuide(tripId, favorite) {
    const trip = trips.find(item => item.id === tripId);
    if (!trip || !favorite?.title) return "failed";
    const guides = ensureGuideState(trip);
    const favoriteSnapshotId = String(favorite.id || "").trim();
    if (favoriteSnapshotId && guides.some(item => item.favoriteSnapshotId === favoriteSnapshotId)) {
      return "duplicate";
    }
    const sourceUrl = normalizeExternalUrl(String(favorite.source_url || ""));
    const kind = favorite.kind === "video" && sourceUrl
      ? "video"
      : favorite.kind === "article" && sourceUrl
        ? "link"
        : (favorite.kind === "place" || favorite.kind === "food") && sourceUrl
          ? "image"
          : "note";
    const now = new Date().toISOString();
    guides.unshift({
      id: globalThis.crypto?.randomUUID?.() || `guide-${Date.now()}`,
      kind,
      title: String(favorite.title).trim(),
      description: String(favorite.notes || "").trim(),
      url: sourceUrl,
      coverUrl: normalizeExternalUrl(String(favorite.guideCoverUrl || favorite.cover_url || "")),
      region: String(favorite.location || "").trim(),
      tags: Array.isArray(favorite.tags)
        ? favorite.tags.map(tag => String(tag).trim()).filter(Boolean).slice(0, 12)
        : [],
      dayLabel: "",
      favoriteSnapshotId,
      coverStoragePath: String(favorite.guideCoverStoragePath || "").trim(),
      createdAt: now,
      updatedAt: now
    });
    persistTrips();
    return "added";
  },
  setAccessibleCloudTripCount(count) {
    accessibleCloudTripCount = Number.isSafeInteger(Number(count))
      ? Math.max(0, Number(count))
      : 0;
    renderDashboard();
  },
  showToast
};

function startGreetingEdit() {
  const title = document.getElementById("greeting-title");
  const editBtn = document.getElementById("edit-greeting-btn");
  const container = title.parentElement;

  const currentName = localStorage.getItem("voyage_user_name") || "旅人";

  // 建立 inline 編輯輸入框
  const input = document.createElement("input");
  input.type = "text";
  input.value = currentName;
  input.style.fontSize = "1.75rem";
  input.style.fontWeight = "700";
  input.style.fontFamily = "inherit";
  input.style.color = "var(--text-primary)";
  input.style.background = "var(--bg-card)";
  input.style.border = "1px solid var(--accent-color)";
  input.style.borderRadius = "8px";
  input.style.padding = "4px 8px";
  input.style.width = "180px";
  input.style.outline = "none";
  input.style.boxShadow = "var(--shadow-sm)";

  // 隱藏原始標題與按鈕，插入輸入框
  title.style.display = "none";
  editBtn.style.display = "none";
  container.insertBefore(input, title);
  input.focus();
  input.select();

  function finishEdit() {
    const newName = input.value.trim();
    if (newName) {
      localStorage.setItem("voyage_user_name", newName);
    }
    input.remove();
    title.style.display = "";
    editBtn.style.display = "";
    renderDashboard(); // 重新渲染招呼語
  }

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      finishEdit();
    } else if (e.key === "Escape") {
      input.value = currentName;
      finishEdit();
    }
  });

  input.addEventListener("blur", () => {
    finishEdit();
  });
}

// ==================== 💱 即時匯率換算器與連動功能 ====================
const exchangeRateApi = window.VoyageExchangeRates;
let EXCHANGE_RATE_SNAPSHOT = exchangeRateApi?.loadSnapshot(localStorage)
  || exchangeRateApi?.fallbackSnapshot()
  || { rates: { TWD: 1 }, status: "estimate", provider: "unavailable" };
let LIVE_EXCHANGE_RATES = EXCHANGE_RATE_SNAPSHOT.rates;

function getExchangeRate(currency) {
  const rate = Number(LIVE_EXCHANGE_RATES?.[currency]);
  return Number.isFinite(rate) && rate > 0 ? rate : null;
}

function updateExchangeRateStatus() {
  const tag = document.getElementById("modal-rate-time-tag");
  if (!tag) return;
  if (EXCHANGE_RATE_SNAPSHOT.status === "live") {
    const observedAt = new Date(EXCHANGE_RATE_SNAPSHOT.observedAt);
    tag.textContent = `即時匯率 · ${observedAt.toLocaleString("zh-TW")}`;
    tag.title = `資料來源：${EXCHANGE_RATE_SNAPSHOT.provider}`;
    return;
  }
  if (EXCHANGE_RATE_SNAPSHOT.status === "cached") {
    const observedAt = new Date(EXCHANGE_RATE_SNAPSHOT.observedAt);
    tag.textContent = `最近匯率 · ${observedAt.toLocaleString("zh-TW")}`;
    tag.title = `目前離線或更新失敗，沿用 ${EXCHANGE_RATE_SNAPSHOT.provider} 最近成功資料`;
    return;
  }
  tag.textContent = "離線估算（非即時）";
  tag.title = "目前沒有可用的近期匯率，僅供粗略參考";
}

async function fetchLiveExchangeRates() {
  if (!exchangeRateApi) {
    updateExchangeRateStatus();
    return;
  }
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/TWD", {
      cache: "no-store",
      signal: controller.signal
    });
    if (!res.ok) throw new Error(`exchange_rate_http_${res.status}`);
    EXCHANGE_RATE_SNAPSHOT = exchangeRateApi.normalizeApiResponse(
      await res.json(),
      new Date()
    );
    LIVE_EXCHANGE_RATES = EXCHANGE_RATE_SNAPSHOT.rates;
    exchangeRateApi.saveSnapshot(localStorage, EXCHANGE_RATE_SNAPSHOT);
    updateExchangeRateStatus();
    calculateExchangeRateResult();
    onExpenseCurrencyOrAmountChange();
  } catch (err) {
    console.warn("Could not refresh exchange rates; using the labeled local fallback.", err);
    updateExchangeRateStatus();
  } finally {
    window.clearTimeout(timeoutId);
  }
}
fetchLiveExchangeRates();

window.toggleExchangeRateModal = function() {
  const modal = document.getElementById("exchange-rate-modal");
  if (!modal) return;
  const isHidden = getComputedStyle(modal).display === "none";
  modal.style.display = isHidden ? "flex" : "none";
  if (isHidden) {
    updateExchangeRateStatus();
    calculateExchangeRateResult();
  }
};

window.calculateExchangeRateResult = function() {
  const fromCurrSelect = document.getElementById("modal-rate-from-curr");
  const amountInput = document.getElementById("modal-rate-amount-input");
  const listContainer = document.getElementById("modal-rate-multi-list");
  if (!fromCurrSelect || !amountInput || !listContainer) return;

  const fromCurr = fromCurrSelect.value;
  const amount = parseFloat(amountInput.value) || 0;

  const targetCurrencies = [
    { code: "TWD", name: "新台幣 TWD", icon: "🇹🇼", symbol: "NT$" },
    { code: "JPY", name: "日圓 JPY", icon: "💴", symbol: "¥" },
    { code: "USD", name: "美金 USD", icon: "💵", symbol: "$" },
    { code: "EUR", name: "歐元 EUR", icon: "💶", symbol: "€" },
    { code: "KRW", name: "韓元 KRW", icon: "🇰🇷", symbol: "₩" },
    { code: "THB", name: "泰銖 THB", icon: "🇹🇭", symbol: "฿" },
    { code: "NZD", name: "紐幣 NZD", icon: "🇳🇿", symbol: "NZ$" },
    { code: "HKD", name: "港幣 HKD", icon: "🇭🇰", symbol: "HK$" },
    { code: "GBP", name: "英鎊 GBP", icon: "🇬🇧", symbol: "£" }
  ];

  const rateFrom = getExchangeRate(fromCurr);
  if (!rateFrom) {
    listContainer.textContent = "目前沒有這個幣別的有效匯率。";
    return;
  }
  const amountInTWD = amount / rateFrom;

  let html = "";
  targetCurrencies.forEach(curr => {
    if (curr.code === fromCurr) return; // 跳過基準幣別自己

    const rateTo = getExchangeRate(curr.code);
    if (!rateTo) return;
    const targetAmount = amountInTWD * rateTo;
    const unitRate = (1 / rateFrom) * rateTo;

    const formattedAmount = (curr.code === "JPY" || curr.code === "KRW")
      ? Math.round(targetAmount).toLocaleString()
      : targetAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    html += `
      <div class="exchange-row-item">
        <div class="exchange-row-left">
          <div class="exchange-row-name">
            <span style="font-size:1.05rem;">${curr.icon}</span> <span>${curr.name}</span>
          </div>
          <div class="exchange-row-rate">
            1 ${fromCurr} ≈ ${unitRate.toFixed(4)} ${curr.code}
          </div>
        </div>
        <div class="exchange-row-right">
          <div class="exchange-row-val">
            ${curr.symbol} ${formattedAmount}
          </div>
          <button class="exchange-row-btn" onclick="applySpecificExchangeToExpenseModal(${targetAmount.toFixed(2)}, '${curr.code}')" title="帶入此金額記帳">
            ＋ 記帳
          </button>
        </div>
      </div>
    `;
  });

  listContainer.innerHTML = html;
};

window.applySpecificExchangeToExpenseModal = function(amount, currency) {
  if (!activeTripId || !trips.some(trip => trip.id === activeTripId)) {
    showToast("請先選擇或建立旅程，再記帳。", "info");
    return;
  }
  if (!canEditActiveTrip()) {
    showToast("這趟旅程是唯讀，無法記帳。", "info");
    return;
  }
  toggleExchangeRateModal();
  openExpenseModal();
  document.getElementById("expense-modal").dataset.returnToRate = "true";
  
  const currSelect = document.getElementById("exp-currency");
  const amountInput = document.getElementById("exp-price");
  
  if (currSelect) currSelect.value = currency;
  if (amountInput) {
    amountInput.value = amount;
    onExpenseCurrencyOrAmountChange();
  }
};

window.onExpenseCurrencyOrAmountChange = function() {
  const currSelect = document.getElementById("exp-currency");
  const amountInput = document.getElementById("exp-price");
  const hintEl = document.getElementById("exp-price-calc-hint");
  
  if (!currSelect || !amountInput || !hintEl) return;
  
  const curr = currSelect.value;
  const val = parseFloat(amountInput.value) || 0;
  
  if (curr === "TWD" || val <= 0) {
    hintEl.style.display = "none";
    return;
  }
  
  const rate = window.VoyageExchangeRates?.usableExpenseRate(EXCHANGE_RATE_SNAPSHOT, curr) || null;
  if (!rate) {
    hintEl.style.display = "block";
    hintEl.textContent = `目前查不到 72 小時內的可靠匯率。可以照常儲存，這筆會標成「待換算」，不會用估計值算台幣；之後有匯率再換算。`;
    return;
  }
  const twdVal = Math.round(val / rate);
  const unitRate = (1 / rate).toFixed(4);
  const rateLabel = EXCHANGE_RATE_SNAPSHOT.status === "live" ? "即時匯率" : "最近成功匯率";
  const observed = EXCHANGE_RATE_SNAPSHOT.observedAt
    ? new Date(EXCHANGE_RATE_SNAPSHOT.observedAt).toLocaleString("zh-TW") : "時間不明";

  hintEl.style.display = "block";
  hintEl.innerHTML = `💡 外幣 <strong>${val.toLocaleString()} ${escapeHTML(curr)}</strong> 依${rateLabel} (1 ${escapeHTML(curr)} ≈ ${unitRate} TWD) 折合約 <strong>NT$ ${twdVal.toLocaleString()}</strong><br><span style="font-weight:500;">匯率來源：${escapeHTML(EXCHANGE_RATE_SNAPSHOT.provider || "來源不明")}・${escapeHTML(observed)}</span>`;
};

// 📱 手機端懸浮快捷工具膠囊切換
window.switchMobileTab = function(target) {
  if (!activeTripId || !trips.some(trip => trip.id === activeTripId)) {
    showToast("請先選擇或建立旅程，再使用旅程工具。", "info");
    return;
  }
  if (target === "timeline") {
    switchWorkspaceTab("itinerary");
    window.scrollTo({ top: 0, behavior: "smooth" });
  } else if (target === "alt-spots") {
    switchWorkspaceTab("itinerary");
    syncMobileDockSelection("alt-spots");
    setTimeout(() => {
      const altSec = document.getElementById("ws-alt-spots-container") || document.querySelector(".alternatives-column");
      if (altSec) {
        altSec.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 80);
  } else if (target === "expenses") {
    switchWorkspaceTab("budget");
    window.scrollTo({ top: 0, behavior: "smooth" });
  } else if (target === "vouchers") {
    switchWorkspaceTab("vouchers");
    window.scrollTo({ top: 0, behavior: "smooth" });
  } else if (target === "settings") {
    switchWorkspaceTab("checklists");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
};

// ⌨️ 電腦端全域快捷鍵：按 Esc 鍵一秒關閉所有開起的 Modal 彈窗
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (document.querySelector('#expense-modal.active[data-return-to-rate="true"]')) {
      closeExpenseModal();
      return;
    }
    document.querySelectorAll(".modal-overlay.active, .modal-overlay[style*='display: flex']").forEach(modal => {
      modal.classList.remove("active");
      if (modal.id === "exchange-rate-modal") modal.style.display = "none";
    });
  }
});
