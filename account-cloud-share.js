const INVALID_SHARE_MESSAGE = "這份旅程邀請已失效，請向旅程建立者索取新連結。";
const TEMPORARY_SHARE_MESSAGE = "目前無法連線讀取旅程，請確認網路後重新整理。";

const PRIVATE_MEDIA_FALLBACK = "私人圖片僅限登入成員查看";

function createClient() {
  return window.getVoyageSupabaseClient?.() || null;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function normalizePublicUrl(value) {
  try {
    const parsed = new URL(String(value || ""));
    return ["http:", "https:"].includes(parsed.protocol) ? parsed.toString() : "";
  } catch {
    return "";
  }
}

function normalizeGuestImageUrl(value) {
  const source = String(value || "").trim();
  if (source.startsWith("/api/guest-share-media?")) return source;
  if (/^data:image\/(?:png|jpe?g|webp|gif);base64,[a-z0-9+/=\s]+$/i.test(source)) {
    return source;
  }
  return normalizePublicUrl(source);
}

function normalizeGuestFileUrl(value) {
  const source = String(value || "").trim();
  if (source.startsWith("/api/guest-share-media?")) return source;
  if (/^data:application\/pdf;base64,[a-z0-9+/=\s]+$/i.test(source)) return source;
  return normalizeGuestImageUrl(source) || normalizePublicUrl(source);
}

function guestMediaUrl(shareToken, mediaId) {
  if (!/^[0-9a-f]{64}$/.test(String(shareToken || "")) || !mediaId) return "";
  const params = new URLSearchParams({ token: shareToken, media: mediaId });
  return `/api/guest-share-media?${params.toString()}`;
}

export function getGuestImagePresentation(value, { shareToken = "", mediaId = "" } = {}) {
  const source = String(value || "").trim();
  if (source.startsWith("storage://")) {
    const authorizedUrl = guestMediaUrl(shareToken, mediaId);
    return { url: authorizedUrl, privateUnavailable: !authorizedUrl };
  }
  return { url: normalizeGuestImageUrl(source), privateUnavailable: false };
}

export function getCompactExternalLinks(value) {
  const source = String(value || "");
  const links = [];
  const text = source.replace(/https?:\/\/[^\s<>"']+/gi, rawUrl => {
    const cleaned = rawUrl.replace(/[),.;!?，。；！？]+$/u, "");
    const trailing = rawUrl.slice(cleaned.length);
    const url = normalizePublicUrl(cleaned);
    if (url && !links.includes(url)) links.push(url);
    return trailing;
  }).replace(/\s{2,}/g, " ").trim();
  return { text, links };
}

function externalLinkLabel(url, fallback = "🔗 開啟連結") {
  try {
    const host = new URL(url).hostname.toLowerCase();
    if (host.includes("google.") || host.includes("goo.gl")) return "🗺️ 開啟地圖";
    if (host.includes("instagram.com")) return "🔗 開啟 Instagram";
  } catch {
    return fallback;
  }
  return fallback;
}

function renderCompactLinks(links, className = "guest-share-actions") {
  if (!links.length) return "";
  return `<div class="${className}">${links.map(url => `
    <a class="guest-share-action" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(externalLinkLabel(url))}</a>
  `).join("")}</div>`;
}

export async function copyGuestText(value, options = {}) {
  const text = String(value || "");
  if (!text) return false;
  const clipboard = options.clipboard || globalThis.navigator?.clipboard;
  try {
    if (!clipboard?.writeText) throw new Error("clipboard_unavailable");
    await clipboard.writeText(text);
    return true;
  } catch {
    const documentRef = options.document || globalThis.document;
    if (!documentRef?.createElement || !documentRef.body) return false;
    const input = documentRef.createElement("textarea");
    input.value = text;
    input.setAttribute("readonly", "");
    input.style.position = "fixed";
    input.style.opacity = "0";
    documentRef.body.appendChild(input);
    input.select();
    const copied = Boolean(documentRef.execCommand?.("copy"));
    input.remove();
    return copied;
  }
}

function renderPrivateMediaFallback(presentation) {
  return presentation.privateUnavailable
    ? `<div class="guest-share-private-media" role="img" aria-label="${PRIVATE_MEDIA_FALLBACK}">${PRIVATE_MEDIA_FALLBACK}</div>`
    : "";
}

function renderGuideCoverFallback() {
  return `
    <div class="guest-share-guide-cover guest-share-guide-cover-placeholder" role="img" aria-label="此攻略尚未設定封面圖片">
      <span aria-hidden="true">🗺️</span>
      <strong>此攻略尚未設定封面圖片</strong>
    </div>`;
}

function formatMinorUnits(value, currency = "TWD") {
  const minor = Number(value);
  if (!Number.isSafeInteger(minor)) return "";
  const digits = ["JPY", "KRW"].includes(currency) ? 0 : 2;
  return new Intl.NumberFormat("zh-TW", {
    style: "currency",
    currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  }).format(minor / (digits === 0 ? 1 : 100));
}

function renderSimpleList(items, emptyText) {
  if (!Array.isArray(items) || items.length === 0) {
    return `<p class="guest-share-muted">${escapeHtml(emptyText)}</p>`;
  }
  return `<ul class="guest-share-list">${items.map(item => `
    <li class="${item?.checked ? "is-done" : ""}">
      <span>${item?.checked ? "✓" : "○"}</span>
      <span>${escapeHtml(item?.name || item?.text || item?.title || "")}</span>
    </li>
  `).join("")}</ul>`;
}

function parseExpiry(days) {
  const count = Number(days);
  if (!Number.isFinite(count) || count <= 0) return null;
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + count);
  return expiresAt.toISOString();
}

function formatOwnerShareStatus(status) {
  if (status?.is_active) {
    if (!status.expires_at) {
      return { text: "目前已有有效的免登入連結（無期限）。", tone: "live" };
    }
    const expiresAt = new Date(status.expires_at);
    const formatted = Number.isNaN(expiresAt.getTime())
      ? "已設定期限"
      : expiresAt.toLocaleString("zh-TW");
    return { text: `目前連結有效，到期時間：${formatted}`, tone: "live" };
  }
  if (status?.has_share) {
    return {
      text: "先前的分享連結已過期或停用，可重新建立新連結。",
      tone: "expired"
    };
  }
  return { text: "尚未建立免登入分享連結。", tone: "neutral" };
}

function renderOwnerShareStatus(element, status) {
  if (!element) return;
  const display = formatOwnerShareStatus(status);
  element.textContent = display.text;
  element.dataset.tone = display.tone;
}

function formatRefreshTime(date = new Date()) {
  return new Intl.DateTimeFormat("zh-TW", {
    hour: "2-digit",
    minute: "2-digit"
  }).format(date);
}

export function getGuestTripSignature(result) {
  return JSON.stringify({
    revision: result?.revision ?? null,
    trip: result?.trip ?? null
  });
}

export function createGuestShareManager(client, options = {}) {
  if (!client?.rpc) throw new TypeError("supabase_client_required");
  const fetchImpl = options.fetchImpl || globalThis.fetch;

  async function loadSecureSharedContent(token, result) {
    // Guides are served by the guarded guest endpoint even when the legacy RPC
    // payload has no `guides` field. Always hydrate a valid share so Preview and
    // Production cannot silently fall back to the legacy anonymous renderer.
    if (typeof fetchImpl !== "function") return result;
    try {
      const response = await fetchImpl("/api/guest-share-content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token })
      });
      if (!response.ok) return { ...result, secure_content_unavailable: true };
      const content = await response.json();
      if (Array.isArray(content.guides)) result.trip.guides = content.guides;
      if (result.include_vouchers && Array.isArray(content.vouchers)) {
        result.trip.vouchers = content.vouchers;
      }
      if (content.diaryMedia && result.trip?.diary) {
        result.trip.diary.image = content.diaryMedia.imageUrl || "";
        const images = new Map((content.diaryMedia.memories || []).map(item => [String(item.id), item.imageUrl]));
        (result.trip.diary.memories || []).forEach(memory => {
          memory.image = images.get(String(memory.id)) || "";
        });
      }
      return result;
    } catch {
      return { ...result, secure_content_unavailable: true };
    }
  }

  return Object.freeze({
    async create(tripId, {
      expiresAt = null,
      includeAlternatives = true,
      includeChecklists = false,
      includeBudget = false,
      includeLedger = false,
      includeVouchers = false,
      includeDiary = false
    } = {}) {
      const { data, error } = await client.rpc("create_guest_readonly_share", {
        target_trip_id: tripId,
        share_expires_at: expiresAt,
        share_alternatives: includeAlternatives,
        share_checklists: includeChecklists,
        share_budget: includeBudget,
        share_ledger: includeLedger,
        share_vouchers: includeVouchers,
        share_diary: includeDiary
      });
      if (error) throw error;
      if (!data?.token || !/^[0-9a-f]{64}$/.test(data.token)) {
        throw new Error("share_token_missing");
      }
      return data;
    },

    async status(tripId) {
      const { data, error } = await client.rpc("get_guest_readonly_share_status", {
        target_trip_id: tripId
      });
      if (error) throw error;
      return data;
    },

    async revoke(tripId) {
      const { error } = await client.rpc("revoke_guest_readonly_share", {
        target_trip_id: tripId
      });
      if (error) throw error;
    },

    async read(token) {
      if (!/^[0-9a-f]{64}$/.test(String(token || ""))) {
        return { ok: false, error: "invalid_or_expired" };
      }
      const { data, error } = await client.rpc("get_trip_by_guest_readonly_token", {
        raw_token: token
      });
      if (error) return { ok: false, error: "temporarily_unavailable", retryable: true };
      if (!data?.ok || !data.trip) return data;
      return loadSecureSharedContent(token, data);
    }
  });
}

function guestNavigationLinks(item, location) {
  const mapsUrl = normalizePublicUrl(item.mapsUrl);
  if (!mapsUrl && !String(item.address || "").trim()) return "";
  const map = window.VoyageDailyTools?.scheduleNavigation(item, location);
  const link = (url, label) => `<a class="guest-share-action" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  return (map ? link(map.url, map.provider === "NAVER" ? "NAVER 地圖" : "導航") : "")
    + (mapsUrl ? link(mapsUrl, "原地圖連結") : "");
}

export function renderGuestTrip(result, refreshStatus = "", shareToken = "") {
  const trip = result.trip || {};
  const days = Array.isArray(trip.itinerary?.days) ? trip.itinerary.days : [];
  const alternatives = trip.alternativeSpots || {};
  const sights = Array.isArray(alternatives.sights) ? alternatives.sights : [];
  const restaurants = Array.isArray(alternatives.restaurants) ? alternatives.restaurants : [];
  const checklists = trip.checklists || {};
  const budget = Array.isArray(trip.budget) ? trip.budget : [];
  const ledger = trip.ledger || {};
  const ledgerEntries = Array.isArray(ledger.entries) ? ledger.entries : [];
  const settlements = Array.isArray(ledger.settlements) ? ledger.settlements : [];
  const vouchers = Array.isArray(trip.vouchers) ? trip.vouchers : [];
  const guides = Array.isArray(trip.guides) ? trip.guides : [];
  const diary = trip.diary?.status === "published" ? trip.diary : null;

  const dayHtml = days.map((day, index) => {
    const items = Array.isArray(day.items) ? day.items : [];
    const itemHtml = items.map(item => {
      const content = getCompactExternalLinks(item.content);
      const explicitLinks = [item.url, item.link]
        .map(normalizePublicUrl)
        .filter(Boolean);
      const links = [...new Set([...content.links, ...explicitLinks])];
      const address = String(item.address || "").trim();
      const navigation = guestNavigationLinks(item, trip.location);
      return `
        <article class="guest-share-item">
          <div class="guest-share-item-time"><time>${escapeHtml(item.time || "時間未定")}</time></div>
          <div class="guest-share-item-body">
            <h4>${escapeHtml(item.title || "未命名行程")}</h4>
            ${content.text ? `<p class="guest-share-item-description">${escapeHtml(content.text).replaceAll("\n", "<br>")}</p>` : ""}
            ${address || navigation ? `
              <div class="guest-share-address-row">
                <span>${address ? `📍 ${escapeHtml(address)}` : "📍 地圖位置"}</span>
                <div class="guest-share-address-actions">
                  ${address ? `<button type="button" class="guest-share-action" data-copy-address="${escapeHtml(address)}">複製</button>` : ""}
                  ${navigation}
                </div>
                <span class="guest-share-copy-status" role="status" aria-live="polite"></span>
              </div>` : ""}
            ${renderCompactLinks(links)}
          </div>
        </article>`;
    }).join("");
    return `
      <section class="guest-share-day">
        <h2>DAY ${escapeHtml(day.dayNum || index + 1)}　${escapeHtml(day.theme || "")}</h2>
        ${day.date ? `<p class="guest-share-muted">${escapeHtml(day.date)}</p>` : ""}
        ${day.desc ? `<p>${escapeHtml(day.desc)}</p>` : ""}
        <div class="guest-share-timeline">${itemHtml || "<p>這一天尚未安排行程。</p>"}</div>
      </section>
    `;
  }).join("");

  const alternativeHtml = [...sights, ...restaurants].map(item => {
    const navigation = guestNavigationLinks({ ...item, title: item.name }, trip.location);
    return `
    <article class="guest-share-alt">
      <h4>${escapeHtml(item.name || "未命名備案")}</h4>
      <p>${escapeHtml(item.subtype || "")}</p>
      ${item.hours ? `<p>營業時間：${escapeHtml(item.hours)}</p>` : ""}
      ${item.address ? `<p>地址：${escapeHtml(item.address)}</p>` : ""}
      ${navigation ? `<div class="guest-share-actions">${navigation}</div>` : ""}
    </article>
  `;
  }).join("");

  const budgetHtml = budget.map(item => `
    <article class="guest-share-row">
      <div>
        <strong>${escapeHtml(item.name || "未命名支出")}</strong>
        <p class="guest-share-muted">${escapeHtml(item.day || "")} ${escapeHtml(item.category || "")}</p>
      </div>
      <span>NT$ ${Number(item.cost || 0).toLocaleString("zh-TW")}</span>
    </article>
  `).join("");

  const ledgerHtml = ledgerEntries.map(entry => {
    const participant = entry.kind === "borrowing"
      ? `${entry.borrower || ""} 向 ${entry.lender || ""} 借款`
      : entry.kind === "repayment"
        ? `${entry.payer || ""} 還款給 ${entry.receiver || ""}`
        : `${entry.payer || ""} 付款`;
    return `
      <article class="guest-share-row">
        <div>
          <strong>${escapeHtml(entry.title || participant || "帳本紀錄")}</strong>
          <p class="guest-share-muted">${escapeHtml(participant)}</p>
        </div>
        <span>${escapeHtml(formatMinorUnits(Number(entry.amount_minor), entry.currency))}</span>
      </article>
    `;
  }).join("");

  const settlementHtml = settlements.map(item => `
    <article class="guest-share-row">
      <strong>${escapeHtml(item.payer)} → ${escapeHtml(item.receiver)}</strong>
      <span>${escapeHtml(formatMinorUnits(Number(item.amount_minor), item.currency))}</span>
    </article>
  `).join("");

  const voucherHtml = vouchers.map(item => {
    const link = normalizePublicUrl(item.link);
    const fileUrl = normalizeGuestFileUrl(item.fileUrl);
    const qrUrl = normalizeGuestImageUrl(item.qrUrl);
    const fileIsImage = String(item.fileType || "").startsWith("image/")
      || /^data:image\//i.test(fileUrl);
    const fileIsPdf = item.fileType === "application/pdf" || /^data:application\/pdf/i.test(fileUrl);
    const fileHtml = fileUrl && fileIsImage
      ? `<a href="${escapeHtml(fileUrl)}" target="_blank" rel="noopener noreferrer" class="guest-share-ticket-media-link"><img class="guest-share-ticket-image" src="${escapeHtml(fileUrl)}" alt="${escapeHtml(item.title || "票券附件")}" loading="lazy"></a>`
      : fileUrl && fileIsPdf
        ? `<a class="guest-share-action guest-share-ticket-file" href="${escapeHtml(fileUrl)}" target="_blank" rel="noopener noreferrer">📄 開啟 ${escapeHtml(item.fileName || "PDF 憑證")}</a>`
        : fileUrl
          ? `<a class="guest-share-action guest-share-ticket-file" href="${escapeHtml(fileUrl)}" target="_blank" rel="noopener noreferrer">📎 開啟附件</a>`
          : "";
    return `
      <article class="guest-share-alt guest-share-ticket-card">
        <div class="guest-share-ticket-heading">
          <h4>${escapeHtml(item.title || "未命名票券")}</h4>
          ${item.category ? `<span class="guest-share-ticket-category">${escapeHtml(item.category)}</span>` : ""}
        </div>
        ${item.date ? `<p class="guest-share-muted">📅 ${escapeHtml(item.date)}</p>` : ""}
        ${item.notes ? `<p class="guest-share-ticket-notes">${escapeHtml(item.notes).replaceAll("\n", "<br>")}</p>` : ""}
        ${fileHtml}
        ${qrUrl ? `<div class="guest-share-ticket-qr"><img src="${escapeHtml(qrUrl)}" alt="${escapeHtml(item.title || "票券")} QR Code" loading="lazy"><span>QR Code</span></div>` : ""}
        ${link ? `<a class="guest-share-action" href="${escapeHtml(link)}" target="_blank" rel="noopener noreferrer">🔗 開啟票券連結</a>` : ""}
        ${result.secure_content_unavailable ? `<p class="guest-share-muted">部分附件暫時無法顯示，請稍後重新整理。</p>` : ""}
      </article>`;
  }).join("");

  const guideHtml = guides.map(item => {
    const url = normalizePublicUrl(item?.url);
    const description = getCompactExternalLinks(item?.description);
    const guideLinks = [...new Set([url, ...description.links].filter(Boolean))];
    // The guide URL is a destination page (for example an Instagram Reel), not
    // necessarily an image resource. Only a dedicated cover may be rendered in
    // an <img>; otherwise Safari displays a broken white image frame.
    const coverSource = item?.coverUrl || "";
    const coverMedia = getGuestImagePresentation(coverSource, {
      shareToken,
      mediaId: item?.id ? `guide:${item.id}:cover` : ""
    });
    const coverUrl = coverMedia.url;
    const tags = Array.isArray(item?.tags) ? item.tags.slice(0, 12) : [];
    const kindLabels = {
      image: "🖼️ 圖片／地圖",
      video: "🎬 短影片",
      link: "🔗 文章／網站",
      note: "📝 文字備忘"
    };
    return `
      <article class="guest-share-alt">
        ${coverUrl ? `<img class="guest-share-guide-cover" src="${escapeHtml(coverUrl)}" alt="${escapeHtml(item?.title || "攻略封面")}" loading="lazy">` : renderPrivateMediaFallback(coverMedia) || renderGuideCoverFallback()}
        <p class="guest-share-muted">${escapeHtml(kindLabels[item?.kind] || kindLabels.note)}${item?.dayLabel ? ` · ${escapeHtml(item.dayLabel)}` : ""}</p>
        <h4>${escapeHtml(item?.title || "未命名攻略")}</h4>
        ${item?.region ? `<p class="guest-share-muted">📍 ${escapeHtml(item.region)}</p>` : ""}
        ${description.text ? `<p>${escapeHtml(description.text).replaceAll("\n", "<br>")}</p>` : ""}
        ${tags.length ? `<div class="guest-share-guide-tags">${globalThis.VoyageTagChips?.render(tags) || tags.map(tag => `<span class="favorite-tag">${escapeHtml(tag)}</span>`).join("")}</div>` : ""}
        ${renderCompactLinks(guideLinks)}
      </article>`;
  }).join("");

  const diaryMemories = Array.isArray(diary?.memories)
    ? diary.memories.filter(item => item?.includedInStory !== false)
    : [];
  const diaryMedia = getGuestImagePresentation(diary?.image, { shareToken, mediaId: "diary:cover" });
  const diaryImage = diaryMedia.url;
  const diaryHtml = diary ? `
    <section class="guest-share-day guest-share-diary">
      <div class="guest-share-diary-heading">
        <div>
          <span class="guest-share-diary-kicker">TRIP MEMORY</span>
          <h2>${escapeHtml(diary.storyTitle || "旅程回憶")}</h2>
        </div>
        ${diary.rating ? `<span class="guest-share-diary-rating">★ ${escapeHtml(diary.rating)} / 5</span>` : ""}
      </div>
      ${diaryImage ? `<img class="guest-share-diary-cover" src="${escapeHtml(diaryImage)}" alt="${escapeHtml(diary.storyTitle || "旅程回憶封面")}" loading="lazy">` : renderPrivateMediaFallback(diaryMedia)}
      <div class="guest-share-diary-meta">
        ${diary.locationTag ? `<span>📍 ${escapeHtml(diary.locationTag)}</span>` : ""}
        ${diary.weather ? `<span>天氣 ${escapeHtml(diary.weather)}</span>` : ""}
        ${diary.companion ? `<span>旅伴 ${escapeHtml(diary.companion)}</span>` : ""}
        ${Number(diary.cost) > 0 ? `<span>總花費 NT$ ${Number(diary.cost).toLocaleString("zh-TW")}</span>` : ""}
      </div>
      ${diary.content ? `<p class="guest-share-diary-story">${escapeHtml(diary.content).replaceAll("\n", "<br>")}</p>` : ""}
      ${Array.isArray(diary.hashtags) && diary.hashtags.length ? `
        <div class="guest-share-guide-tags">${diary.hashtags.slice(0, 20).map(tag => `<span>#${escapeHtml(tag)}</span>`).join("")}</div>
      ` : ""}
      ${diaryMemories.length ? `
        <div class="guest-share-memory-list">
          ${diaryMemories.map(memory => {
            const media = getGuestImagePresentation(memory?.image, {
              shareToken,
              mediaId: memory?.id ? `memory:${memory.id}:image` : ""
            });
            const image = media.url;
            return `<article class="guest-share-memory-card">
              ${image ? `<img src="${escapeHtml(image)}" alt="記憶片段照片" loading="lazy">` : renderPrivateMediaFallback(media)}
              <div>
                <p class="guest-share-muted">DAY ${escapeHtml(memory?.day || 1)}${memory?.time ? ` · ${escapeHtml(memory.time)}` : ""}</p>
                <h3>${escapeHtml(memory?.scheduleTitle || memory?.location || "旅途片段")}</h3>
                ${memory?.note ? `<p>${escapeHtml(memory.note).replaceAll("\n", "<br>")}</p>` : ""}
              </div>
            </article>`;
          }).join("")}
        </div>
      ` : ""}
    </section>
  ` : "";

  const root = document.getElementById("guest-readonly-root");
  root.innerHTML = `
    <main class="guest-share-page">
      <header class="guest-share-hero">
        <div class="guest-share-hero-toolbar">
          <span class="guest-share-badge">訪客唯讀模式</span>
          <div class="guest-share-refresh">
            <button type="button" class="btn btn-secondary guest-share-refresh-button">重新整理最新行程</button>
            <button type="button" class="btn btn-secondary guest-share-print-button" title="只含行程，可存成 PDF">🖨️ 列印／存成 PDF</button>
            <span class="guest-share-refresh-status" role="status">${escapeHtml(refreshStatus)}</span>
          </div>
        </div>
        <h1>${escapeHtml(trip.title || "旅程")}</h1>
        <p>${escapeHtml(trip.location || "")}</p>
        <p>${escapeHtml(trip.dateRange || trip.date || "")}</p>
        ${trip.companion ? `<p>旅伴：${escapeHtml(trip.companion)}</p>` : ""}
      </header>
      ${dayHtml || '<section class="guest-share-day"><p>目前尚未安排行程。</p></section>'}
      ${guideHtml ? `
        <section class="guest-share-day">
          <h2>旅行攻略庫</h2>
          <div class="guest-share-alt-grid">${guideHtml}</div>
        </section>
      ` : ""}
      ${result.include_diary ? diaryHtml : ""}
      ${result.include_alternatives && alternativeHtml ? `
        <section class="guest-share-day">
          <h2>備案庫</h2>
          <div class="guest-share-alt-grid">${alternativeHtml}</div>
        </section>
      ` : ""}
      ${result.include_checklists ? `
        <section class="guest-share-day">
          <h2>行李與待辦</h2>
          <div class="guest-share-columns">
            <div><h3>行李清單</h3>${renderSimpleList(checklists.packingList, "尚無行李項目")}</div>
            <div><h3>待辦事項</h3>${renderSimpleList(checklists.todoList, "尚無待辦事項")}</div>
            <div><h3>購物願望</h3>${renderSimpleList(checklists.wishlist, "尚無購物願望")}</div>
          </div>
        </section>
      ` : ""}
      ${result.include_budget ? `
        <section class="guest-share-day">
          <h2>旅行預算摘要</h2>
          ${budgetHtml || '<p class="guest-share-muted">尚無預算資料。</p>'}
        </section>
      ` : ""}
      ${result.include_ledger ? `
        <section class="guest-share-day">
          <h2>小二帳本</h2>
          <h3>帳本紀錄</h3>
          ${ledgerHtml || '<p class="guest-share-muted">尚無帳本紀錄。</p>'}
          <h3>目前結算</h3>
          ${settlementHtml || '<p class="guest-share-muted">目前已結清，沒有待還款項。</p>'}
        </section>
      ` : ""}
      ${result.include_vouchers ? `
        <section class="guest-share-day">
          <h2>票券與憑證摘要</h2>
          <div class="guest-share-alt-grid">${voucherHtml || '<p class="guest-share-muted">尚無票券摘要。</p>'}</div>
        </section>
      ` : ""}
      <footer>此頁僅供閱讀，無法新增、修改或刪除旅程。</footer>
    </main>
  `;
  root.hidden = false;
  document.body.classList.add("guest-readonly-active");

  root.querySelectorAll("[data-copy-address]").forEach(button => {
    button.addEventListener("click", async () => {
      const copied = await copyGuestText(button.dataset.copyAddress);
      const status = button.closest(".guest-share-address-row")?.querySelector(".guest-share-copy-status");
      if (status) status.textContent = copied ? "已複製地址" : "請長按地址複製";
    });
  });
}

function showInvalidShare(text = INVALID_SHARE_MESSAGE) {
  const overlay = document.getElementById("guest-invalid-overlay");
  const message = document.getElementById("guest-invalid-msg");
  if (message) message.textContent = text;
  if (overlay) overlay.style.display = "flex";
}

function hideInvalidShare() {
  const overlay = document.getElementById("guest-invalid-overlay");
  if (overlay) overlay.style.display = "none";
}

function selectShareLinkForManualCopy(input) {
  input.focus();
  input.select();
  input.setSelectionRange?.(0, input.value.length);
}

async function copyShareLink(input) {
  const value = input?.value || "";
  if (!value) return false;
  try {
    if (!navigator.clipboard?.writeText) throw new Error("clipboard_unavailable");
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    selectShareLinkForManualCopy(input);
    return false;
  }
}

async function initGuestReader(manager, token) {
  document.body.classList.add("guest-readonly-active", "guest-readonly-loading");
  let currentSignature = null;
  let lastCheckedAt = 0;
  let refreshing = false;
  let shareAvailable = true;

  const updateStatus = (text) => {
    const status = document.querySelector(".guest-share-refresh-status");
    if (status) status.textContent = text;
  };

  const setRefreshDisabled = (disabled) => {
    const button = document.querySelector(".guest-share-refresh-button");
    if (button) button.disabled = disabled;
  };

  let latestTrip = null;
  const attachRefreshButton = () => {
    document.querySelector(".guest-share-refresh-button")
      ?.addEventListener("click", () => refresh(true));
    document.querySelector(".guest-share-print-button")
      ?.addEventListener("click", () => {
        if (latestTrip && window.VoyageItineraryPrint) window.VoyageItineraryPrint.printItinerary(latestTrip);
      });
  };

  const refresh = async (announceUnchanged = false) => {
    if (refreshing || !shareAvailable) return;
    refreshing = true;
    setRefreshDisabled(true);
    updateStatus("更新中…");
    try {
      const result = await manager.read(token);
      lastCheckedAt = Date.now();
      if (!result?.ok || !result.trip) {
        if (result?.retryable) {
          if (currentSignature === null) showInvalidShare(TEMPORARY_SHARE_MESSAGE);
          else updateStatus("暫時無法更新，將保留目前內容。");
          return;
        }
        shareAvailable = false;
        showInvalidShare();
        return;
      }

      hideInvalidShare();
      const nextSignature = getGuestTripSignature(result);
      const changed = currentSignature === null || nextSignature !== currentSignature;
      const checkedAt = formatRefreshTime();
      const statusText = changed && currentSignature !== null
        ? `已取得最新內容・${checkedAt}`
        : announceUnchanged
          ? `目前已是最新・${checkedAt}`
          : `更新於 ${checkedAt}`;

      latestTrip = result.trip;
      if (changed) {
        renderGuestTrip(result, statusText, token);
        currentSignature = nextSignature;
        attachRefreshButton();
      } else {
        updateStatus(statusText);
      }
    } finally {
      refreshing = false;
      setRefreshDisabled(false);
      document.body.classList.remove("guest-readonly-loading");
    }
  };

  await refresh(false);
  if (!shareAvailable) return;

  window.setInterval(() => {
    if (document.visibilityState === "visible" && navigator.onLine !== false) {
      refresh(false);
    }
  }, 60_000);

  document.addEventListener("visibilitychange", () => {
    if (
      document.visibilityState === "visible"
      && Date.now() - lastCheckedAt >= 30_000
    ) {
      refresh(false);
    }
  });

  window.addEventListener("online", () => {
    refresh(false);
  });
}

function initOwnerShare(manager) {
  const modal = document.getElementById("guest-share-modal");
  const shareButton = document.getElementById("ws-share-trip-btn");
  const generateButton = document.getElementById("share-generate-btn");
  const revokeButton = document.getElementById("share-revoke-btn");
  const linkBox = document.getElementById("share-link-result-box");
  const linkInput = document.getElementById("share-link-input");
  const alternativesInput = document.getElementById("share-scope-alternatives");
  const checklistsInput = document.getElementById("share-scope-checklists");
  const budgetInput = document.getElementById("share-scope-budget");
  const ledgerInput = document.getElementById("share-scope-ledger");
  const vouchersInput = document.getElementById("share-scope-tickets");
  const diaryInput = document.getElementById("share-scope-diary");
  const expiryInput = document.getElementById("share-expires-days");
  const statusText = document.getElementById("share-owner-status");
  let hasActiveShare = false;

  if (!modal || !shareButton || shareButton.dataset.shareHandlerBound === "true") {
    return false;
  }
  shareButton.dataset.shareHandlerBound = "true";

  const getTripId = () => window.getActiveCloudTripId?.() || null;
  const close = () => modal?.classList.remove("active");

  document.getElementById("guest-share-modal-close")?.addEventListener("click", close);
  document.getElementById("guest-share-modal-cancel")?.addEventListener("click", close);

  shareButton?.addEventListener("click", async () => {
    const tripId = getTripId();
    if (!tripId) {
      window.showToast?.("請先將這趟旅程儲存到雲端，再建立分享連結。", "error");
      return;
    }
    if (window.voyageAccountCloud?.getRoleForTrip?.(tripId) !== "owner") {
      window.showToast?.("只有這趟旅程的 Owner 可以建立免登入分享連結。", "error");
      return;
    }
    modal?.classList.add("active");
    linkBox.style.display = "none";
    if (statusText) {
      statusText.textContent = "正在確認目前分享狀態…";
      statusText.dataset.tone = "neutral";
    }
    try {
      const status = await manager.status(tripId);
      hasActiveShare = Boolean(status?.is_active);
      renderOwnerShareStatus(statusText, status);
      generateButton.textContent = hasActiveShare
        ? "重新產生分享連結"
        : "產生分享連結";
      revokeButton.style.display = status?.is_active ? "inline-block" : "none";
      alternativesInput.checked = status?.has_share
        ? Boolean(status.include_alternatives)
        : true;
      checklistsInput.checked = Boolean(status?.has_share && status.include_checklists);
      budgetInput.checked = Boolean(status?.has_share && status.include_budget);
      ledgerInput.checked = Boolean(status?.has_share && status.include_ledger);
      vouchersInput.checked = Boolean(status?.has_share && status.include_vouchers);
      diaryInput.checked = Boolean(status?.has_share && status.include_diary);
    } catch {
      close();
      window.showToast?.("目前無法讀取分享設定，請稍後再試。", "error");
    }
  });

  generateButton?.addEventListener("click", async () => {
    const tripId = getTripId();
    if (!tripId) return;
    if (diaryInput.checked && window.getActiveTripDiaryStatus?.() !== "published") {
      window.showToast?.("請先把旅程回憶儲存為「已發布」，再開放給訪客。", "error");
      return;
    }
    if (hasActiveShare) {
      const confirmed = window.confirm(
        "目前已有有效的免登入分享連結。\n\n重新建立後，舊連結會立刻失效；已收到舊網址的旅伴將無法再開啟。確定要繼續嗎？"
      );
      if (!confirmed) return;
    }
    generateButton.disabled = true;
    try {
      const result = await manager.create(tripId, {
        expiresAt: parseExpiry(expiryInput.value),
        includeAlternatives: alternativesInput.checked,
        includeChecklists: checklistsInput.checked,
        includeBudget: budgetInput.checked,
        includeLedger: ledgerInput.checked,
        includeVouchers: vouchersInput.checked,
        includeDiary: diaryInput.checked
      });
      // /s/<token> serves a link preview (title, dates, cover) for LINE, then opens /?share=<token>.
      linkInput.value = `${window.location.origin}/s/${result.token}`;
      linkBox.style.display = "block";
      revokeButton.style.display = "inline-block";
      hasActiveShare = true;
      renderOwnerShareStatus(statusText, {
        has_share: true,
        is_active: true,
        expires_at: result.expires_at || null
      });
      generateButton.textContent = "重新產生分享連結";
      window.showToast?.("唯讀分享連結已建立。舊連結已立即失效。", "success");
    } catch {
      window.showToast?.("建立分享連結失敗，請確認你是旅程擁有者。", "error");
    } finally {
      generateButton.disabled = false;
    }
  });

  document.getElementById("share-copy-btn")?.addEventListener("click", async () => {
    if (!linkInput.value) return;
    const copied = await copyShareLink(linkInput);
    window.showToast?.(
      copied
        ? "已複製分享連結。"
        : "瀏覽器未允許自動複製，網址已選取；請長按複製或按 Ctrl+C。",
      copied ? "success" : "info"
    );
  });

  revokeButton?.addEventListener("click", async () => {
    const tripId = getTripId();
    if (!tripId || !window.confirm("確定要停用這個分享連結嗎？")) return;
    try {
      await manager.revoke(tripId);
      linkInput.value = "";
      linkBox.style.display = "none";
      revokeButton.style.display = "none";
      hasActiveShare = false;
      renderOwnerShareStatus(statusText, { has_share: true, is_active: false });
      generateButton.textContent = "產生分享連結";
      window.showToast?.("分享連結已停用。", "success");
    } catch {
      window.showToast?.("停用失敗，請稍後再試。", "error");
    }
  });

  return true;
}

let guestReaderStarted = false;
let ownerShareStarted = false;

function tryStartOwnerShare() {
  if (ownerShareStarted) return true;
  const client = createClient();
  if (!client) return false;
  ownerShareStarted = initOwnerShare(createGuestShareManager(client));
  return ownerShareStarted;
}

function start() {
  const token = new URLSearchParams(window.location.search).get("share");
  if (token) {
    document.body.classList.add("guest-readonly-active", "guest-readonly-loading");
    if (guestReaderStarted) return;
    const client = createClient();
    if (!client) {
      document.body.classList.remove("guest-readonly-loading");
      showInvalidShare(TEMPORARY_SHARE_MESSAGE);
      return;
    }
    guestReaderStarted = true;
    initGuestReader(createGuestShareManager(client), token);
    return;
  }

  if (!tryStartOwnerShare()) {
    document.addEventListener("voyage:app-ready", tryStartOwnerShare, { once: true });
    document.addEventListener("voyage:entry-ready", tryStartOwnerShare, { once: true });
  }
}

if (typeof window !== "undefined") {
  if (document.readyState === "loading") {
    window.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
}
