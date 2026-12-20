(function () {
  "use strict";

  const KIND_META = Object.freeze({
    place: { icon: "map-pin", label: "景點", tone: "mint" },
    food: { icon: "utensils", label: "美食", tone: "peach" },
    video: { icon: "clapperboard", label: "短影片", tone: "sky" },
    article: { icon: "book-open", label: "攻略文章", tone: "lilac" },
    note: { icon: "notebook", label: "備忘", tone: "lemon" }
  });
  // Lucide icon paths (ISC licence), drawn at 1.75 stroke.
  const ICONS = Object.freeze({
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    more: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
    "book-open": '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
    "external-link": '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    pencil: '<path d="M21.17 6.81a1 1 0 0 0-3.99-3.99L3.84 16.17a2 2 0 0 0-.5.83l-1.32 4.35a.5.5 0 0 0 .62.62l4.35-1.32a2 2 0 0 0 .83-.5z"/><path d="m15 5 4 4"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    "map-pin": '<path d="M20 10c0 4.99-5.54 10.19-7.4 11.8a1 1 0 0 1-1.2 0C9.54 20.19 4 14.99 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
    utensils: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
    clapperboard: '<path d="M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3Z"/><path d="m6.2 5.3 3.1 3.9"/><path d="m12.4 3.4 3.1 4"/><path d="M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
    notebook: '<path d="M2 6h4"/><path d="M2 10h4"/><path d="M2 14h4"/><path d="M2 18h4"/><rect width="16" height="20" x="4" y="2" rx="2"/>'
  });
  const UNDO_MS = 5000;
  const PENDING_DELETE_KEY = "voyage-favorite-pending-delete";
  let pendingDelete = null;
  let sheetState = null;

  function svgIcon(name, size = 20) {
    return `<svg class="fav-icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[name] || ""}</svg>`;
  }

  const TICKET_ART = `<svg class="favorites-empty-art" width="132" height="84" viewBox="0 0 132 84" aria-hidden="true" focusable="false">
      <path d="M10 6h112a4 4 0 0 1 4 4v20a12 12 0 0 0 0 24v20a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4V54a12 12 0 0 0 0-24V10a4 4 0 0 1 4-4z" fill="var(--fav-card)" stroke="var(--fav-mint-line)" stroke-width="2"/>
      <path d="M92 10v64" stroke="var(--fav-mint-line)" stroke-width="2" stroke-dasharray="6 4"/>
      <rect x="20" y="22" width="56" height="8" rx="4" fill="var(--fav-stub)"/><rect x="20" y="38" width="40" height="8" rx="4" fill="var(--fav-stub)"/>
      <rect x="20" y="54" width="48" height="8" rx="4" fill="var(--fav-stub)"/><circle cx="109" cy="42" r="9" fill="var(--fav-mint-deco)" opacity=".7"/>
    </svg>`;

  function shortTitle(title) {
    const chars = [...String(title || "")];
    return chars.length > 12 ? `${chars.slice(0, 12).join("")}…` : chars.join("");
  }
  const STORAGE_BUCKET = window.VOYAGE_SUPABASE_CONFIG?.storageBucket || "travel-assets";
  const GUIDE_SNAPSHOT_BUCKET = "travel-guide-assets";
  const MAX_TAGS = 12;
  const MAX_COVER_BYTES = 10 * 1024 * 1024;
  const state = {
    client: null,
    user: null,
    collections: [],
    items: [],
    selectedCollectionId: "all",
    query: "",
    view: "gallery",
    mounted: false,
    loading: false,
    editingTags: [],
    pendingCoverFile: null,
    pendingCoverPreviewUrl: "",
    originalCoverValue: "",
    removeOriginalCover: false
  };
  let ui = null;

  function escapeHtml(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function safeWebUrl(value) {
    const trimmed = String(value || "").trim();
    if (!trimmed) return "";
    const candidate = /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    try {
      const url = new URL(candidate);
      return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : "";
    } catch (error) {
      return "";
    }
  }

  function normalizeStoredTags(tags) {
    return [...new Set((Array.isArray(tags) ? tags : [])
      .flatMap(tag => String(tag || "").split(/[，,\s]+/))
      .map(tag => tag.trim())
      .filter(Boolean))]
      .slice(0, MAX_TAGS);
  }

  function tagHtml(tag, removable = false) {
    return window.VoyageTagChips?.render([tag], { removable })
      || `<span class="favorite-tag">${escapeHtml(tag)}</span>`;
  }

  function favoriteNotesHtml(notes) {
    const value = String(notes || "").trim();
    if (!value) return "";
    const safeNotes = escapeHtml(value);
    if (value.length <= 28) {
      return `<p class="favorite-card-notes-static">${safeNotes}</p>`;
    }
    return `
      <details class="favorite-card-notes">
        <summary>
          <span class="favorite-card-notes-preview">${safeNotes}</span>
          <span class="favorite-card-notes-toggle">
            <span class="favorite-card-notes-expand">展開</span>
            <span class="favorite-card-notes-collapse">收合</span>
          </span>
        </summary>
        <p class="favorite-card-notes-full">${safeNotes}</p>
      </details>`;
  }

  function storagePath(value) {
    const match = String(value || "").match(/^storage:\/\/(.+)$/);
    return match ? match[1] : "";
  }

  function clearPendingCoverPreview() {
    if (state.pendingCoverPreviewUrl) URL.revokeObjectURL(state.pendingCoverPreviewUrl);
    state.pendingCoverPreviewUrl = "";
  }

  function setCoverPreview(source = "", isError = false) {
    if (!ui?.coverPreview || !ui?.coverPlaceholder) return;
    const safeSource = source && (source.startsWith("blob:") || safeWebUrl(source)) ? source : "";
    ui.coverPreview.hidden = !safeSource || isError;
    ui.coverPreview.src = safeSource && !isError ? safeSource : "";
    ui.coverPlaceholder.hidden = Boolean(safeSource) && !isError;
    ui.coverPlaceholder.classList.toggle("is-error", isError);
    ui.coverPlaceholder.querySelector("strong").textContent = isError
      ? "這個網址無法直接顯示圖片"
      : "拖曳圖片到這裡，或點一下選擇圖片";
    ui.coverPlaceholder.querySelector("span").textContent = isError
      ? "請確認網址是圖片檔，或改用圖片上傳。"
      : "支援 JPG、PNG、WebP，會自動壓縮後存入私人雲端空間。";
    ui.coverRemove.hidden = !safeSource && (!state.originalCoverValue || state.removeOriginalCover);
  }

  function renderTagEditor() {
    if (!ui?.tagList) return;
    ui.tags.value = state.editingTags.join(",");
    ui.tagList.innerHTML = state.editingTags.length
      ? state.editingTags.map(tag => tagHtml(tag, true)).join("")
      : `<span class="favorite-tag-empty">尚未加入標籤</span>`;
  }

  function addPendingTags(rawValue) {
    const additions = String(rawValue || "")
      .split(/[，,\s]+/)
      .map(tag => tag.trim())
      .filter(Boolean);
    if (!additions.length) return;
    state.editingTags = [...new Set([...state.editingTags, ...additions])].slice(0, MAX_TAGS);
    ui.tagInput.value = "";
    renderTagEditor();
    if (state.editingTags.length >= MAX_TAGS && additions.some(tag => !state.editingTags.includes(tag))) {
      showToast(`標籤最多 ${MAX_TAGS} 個。`, "info");
    }
  }

  function setStatus(message = "", isError = false, retry = false) {
    if (!ui?.status) return;
    ui.status.textContent = message;
    ui.status.dataset.error = String(Boolean(isError));
    if (retry) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "favorite-retry";
      button.textContent = "重試";
      button.addEventListener("click", () => loadData());
      ui.status.append(" ", button);
    }
  }

  function showToast(message, type = "info") {
    window.voyageApp?.showToast?.(message, type);
  }

  function getClient() {
    return typeof window.getVoyageSupabaseClient === "function"
      ? window.getVoyageSupabaseClient()
      : null;
  }

  function closeModal(modal) {
    modal?.classList.remove("active");
  }

  function openModal(modal) {
    modal?.classList.add("active");
  }

  function getCollectionName(collectionId) {
    return state.collections.find(collection => collection.id === collectionId)?.name || "未分類";
  }

  function filteredItems() {
    const query = state.query.toLocaleLowerCase("zh-Hant");
    return state.items.filter(item => {
      if (state.selectedCollectionId === "unfiled" && item.collection_id) return false;
      if (state.selectedCollectionId !== "all" && state.selectedCollectionId !== "unfiled"
        && item.collection_id !== state.selectedCollectionId) return false;
      if (!query) return true;
      return [item.title, item.location, item.notes, ...(item.tags || [])]
        .join(" ")
        .toLocaleLowerCase("zh-Hant")
        .includes(query);
    });
  }

  function renderCollections() {
    if (!ui) return;
    const countFor = collectionId => state.items.filter(item => item.collection_id === collectionId).length;
    const buttons = [
      { id: "all", label: "全部收藏", count: state.items.length },
      ...state.collections.map(collection => ({
        id: collection.id,
        label: collection.name,
        count: countFor(collection.id)
      })),
      { id: "unfiled", label: "未分類", count: state.items.filter(item => !item.collection_id).length }
    ];
    ui.collectionList.innerHTML = buttons.map(item => `
      <button type="button" class="favorite-collection-button${state.selectedCollectionId === item.id ? " is-active" : ""}" data-favorite-collection="${escapeHtml(item.id)}" aria-pressed="${state.selectedCollectionId === item.id}">
        <span>${escapeHtml(item.label)}</span>
        <small>${item.count}</small>
      </button>`).join("");
    ui.collectionList.querySelectorAll("[data-favorite-collection]").forEach(button => {
      button.addEventListener("click", () => {
        state.selectedCollectionId = button.dataset.favoriteCollection;
        render();
      });
    });
  }

  function renderCards() {
    const items = filteredItems();
    ui.grid.classList.toggle("is-list", state.view === "list");
    ui.count.textContent = `${items.length} 則收藏`;
    if (state.selectedCollectionId === "all") {
      ui.currentSubtitle.textContent = "所有收藏";
      ui.currentTitle.textContent = "旅行靈感牆";
    } else if (state.selectedCollectionId === "unfiled") {
      ui.currentSubtitle.textContent = "尚未整理";
      ui.currentTitle.textContent = "未分類收藏";
    } else {
      ui.currentSubtitle.textContent = "整理分頁";
      ui.currentTitle.textContent = getCollectionName(state.selectedCollectionId);
    }

    if (!state.user) {
      ui.grid.innerHTML = `<div class="favorites-empty"><strong>登入後即可使用私人收藏日記</strong><span>收藏只會保存在您的帳號，不會公開給旅伴。</span></div>`;
      return;
    }
    if (state.loading) {
      ui.grid.innerHTML = `<span class="sr-only">正在整理收藏日記…</span>${'<div class="favorite-skeleton" aria-hidden="true"><span></span><span></span><span></span></div>'.repeat(3)}`;
      return;
    }
    if (!items.length) {
      ui.grid.innerHTML = state.query
        ? `<div class="favorites-empty"><strong>沒有符合的收藏</strong><span>換個關鍵字試試看。</span></div>`
        : `<div class="favorites-empty">${TICKET_ART}<strong>${state.selectedCollectionId === "all" ? "還沒有收藏" : "這個分頁還沒有收藏"}</strong><span>把路上遇見的好地方先收好，排旅程時再一鍵放進 DAY 行程。</span><button type="button" class="favorite-empty-add" data-favorite-empty-add>${svgIcon("plus")} 新增第一個收藏</button></div>`;
      ui.grid.querySelector("[data-favorite-empty-add]")?.addEventListener("click", () => openFavoriteModal());
      return;
    }

    const ordinal = new Map([...state.items]
      .sort((a, b) => String(a.created_at || "").localeCompare(String(b.created_at || "")))
      .map((item, index) => [item.id, String(index + 1).padStart(3, "0")]));
    ui.grid.innerHTML = items.map(item => {
      const meta = KIND_META[item.kind] || KIND_META.note;
      const coverUrl = safeWebUrl(item._resolved_cover_url || item.cover_url);
      const hasConfiguredCover = Boolean(item.cover_url);
      const id = escapeHtml(item.id);
      const rating = Number.isInteger(item.personal_rating) && item.personal_rating >= 1 && item.personal_rating <= 5
        ? `<p class="favorite-rating">個人評分 ${"★".repeat(item.personal_rating)}${"☆".repeat(5 - item.personal_rating)} ${item.personal_rating}/5</p>`
        : "";
      return `
        <article class="favorite-card" data-favorite-id="${id}">
          <div class="favorite-card-cover${coverUrl ? " has-cover" : ""}${hasConfiguredCover && !coverUrl ? " is-broken" : ""}">
            ${coverUrl ? `<img src="${escapeHtml(coverUrl)}" alt="${escapeHtml(item.title)}" loading="lazy">` : `<span class="ticket-cover-icon" aria-hidden="true">${svgIcon(meta.icon, 32)}</span>`}
            ${hasConfiguredCover ? `<span class="favorite-cover-error">圖片暫時無法顯示<br><small>可在「更多」裡的「編輯」重新上傳</small></span>` : ""}
            <span class="favorite-card-kind sticker-${meta.tone}">${svgIcon(meta.icon, 16)}${meta.label}</span>
            <span class="ticket-tape" aria-hidden="true"></span>
            <span class="ticket-no" aria-hidden="true">NO.${ordinal.get(item.id) || "000"}</span>
          </div>
          <div class="ticket-perforation" aria-hidden="true"></div>
          <div class="favorite-card-body">
            <div class="favorite-card-meta">
              <p class="favorite-card-location">${item.location ? `${svgIcon("map-pin", 16)}${escapeHtml(item.location)}` : escapeHtml(getCollectionName(item.collection_id))}</p>
              ${rating}
            </div>
            <h3>${escapeHtml(item.title)}</h3>
            ${favoriteNotesHtml(item.notes)}
            ${(item.tags || []).length ? `<div class="favorite-tags">${item.tags.map(tag => tagHtml(tag)).join("")}</div>` : ""}
          </div>
          <div class="favorite-card-actions ticket-stub">
            <button type="button" class="favorite-add-trip" data-favorite-add-trip="${id}">${svgIcon("plus")}<span>加入行程</span></button>
            <button type="button" class="favorite-more" data-favorite-more="${id}" aria-haspopup="dialog" aria-label="更多動作：${escapeHtml(item.title)}">${svgIcon("more")}</button>
          </div>
        </article>`;
    }).join("");

    ui.grid.querySelectorAll(".favorite-card-cover img").forEach(image => {
      image.addEventListener("error", () => {
        image.closest(".favorite-card-cover")?.classList.add("is-broken");
        image.hidden = true;
      }, { once: true });
    });
    ui.grid.querySelectorAll("[data-favorite-more]").forEach(button => {
      button.addEventListener("click", () => openSheet(button.dataset.favoriteMore));
    });
    ui.grid.querySelectorAll("[data-favorite-add-trip]").forEach(button => {
      const targets = window.voyageApp?.getFavoriteTripTargets?.() || [];
      if (targets.length === 1) button.title = `加入「${targets[0].title}」DAY 1`;
      button.addEventListener("click", () => quickAddFavorite(button.dataset.favoriteAddTrip));
    });
  }

  function render() {
    if (!ui) return;
    document.getElementById("favorite-connector-open").hidden = !state.user;
    const dashboardCount = document.getElementById("dashboard-favorites-count");
    if (dashboardCount) {
      dashboardCount.textContent = state.user && state.items.length
        ? `${state.items.length} 則靈感 →`
        : "開始收藏 →";
    }
    renderCollections();
    renderCards();
  }

  function fillCollectionSelect(selectedId = "") {
    ui.collectionSelect.innerHTML = [
      `<option value="">未分類</option>`,
      ...state.collections.map(collection => `<option value="${escapeHtml(collection.id)}">${escapeHtml(collection.name)}</option>`)
    ].join("");
    ui.collectionSelect.value = selectedId || "";
  }

  async function resolvePrivateCover(item) {
    const path = storagePath(item.cover_url);
    if (!path || !state.client) return { ...item, tags: normalizeStoredTags(item.tags) };
    const { data, error } = await state.client.storage
      .from(STORAGE_BUCKET)
      .createSignedUrl(path, 60 * 60);
    return {
      ...item,
      tags: normalizeStoredTags(item.tags),
      _resolved_cover_url: error ? "" : data?.signedUrl || ""
    };
  }

  function resetCoverEditor(item = null) {
    clearPendingCoverPreview();
    state.pendingCoverFile = null;
    state.originalCoverValue = item?.cover_url || "";
    state.removeOriginalCover = false;
    ui.coverFile.value = "";
    const originalIsStorage = Boolean(storagePath(state.originalCoverValue));
    ui.coverUrl.value = originalIsStorage ? "" : state.originalCoverValue;
    setCoverPreview(item?._resolved_cover_url || (!originalIsStorage ? state.originalCoverValue : ""));
  }

  async function compressCoverImage(file) {
    if (window.VoyageMedia?.prepareImageBlob) {
      const prepared = await window.VoyageMedia.prepareImageBlob(file, {
        maxBytes: MAX_COVER_BYTES,
        maxDimension: 1800,
        quality: 0.84
      });
      return prepared.blob;
    }
    if (!file?.type?.startsWith("image/")) throw new Error("請選擇 JPG、PNG 或 WebP 圖片。");
    if (file.size > MAX_COVER_BYTES) throw new Error("圖片不可超過 10MB。");
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("圖片讀取失敗。"));
      reader.readAsDataURL(file);
    });
    const image = await new Promise((resolve, reject) => {
      const candidate = new Image();
      candidate.onload = () => resolve(candidate);
      candidate.onerror = () => reject(new Error("圖片格式無法讀取。"));
      candidate.src = dataUrl;
    });
    const maxDimension = 1800;
    const ratio = Math.min(1, maxDimension / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * ratio));
    canvas.height = Math.max(1, Math.round(image.height * ratio));
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    return new Promise((resolve, reject) => {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("圖片壓縮失敗。")), "image/jpeg", 0.84);
    });
  }

  async function selectCoverFile(file) {
    try {
      const blob = await compressCoverImage(file);
      clearPendingCoverPreview();
      state.pendingCoverFile = blob;
      state.pendingCoverPreviewUrl = URL.createObjectURL(blob);
      state.removeOriginalCover = true;
      ui.coverUrl.value = "";
      setCoverPreview(state.pendingCoverPreviewUrl);
      showToast("圖片已準備完成，儲存收藏後會上傳。", "success");
    } catch (error) {
      showToast(error.message || "圖片處理失敗。", "error");
    }
  }

  async function importFavoriteCoverUrl(value) {
    const normalized = safeWebUrl(value);
    if (!normalized) {
      if (String(value || "").trim()) setCoverPreview("", true);
      return;
    }
    try {
      const { data } = await state.client.auth.getSession();
      const blob = await window.VoyageMedia.fetchImageUrlBlob(normalized, {
        accessToken: data.session?.access_token || "",
        maxBytes: MAX_COVER_BYTES
      });
      await selectCoverFile(blob);
      ui.coverUrl.value = "";
      showToast("網址圖片已匯入並將儲存到您的雲端空間。", "success");
    } catch (error) {
      setCoverPreview("", true);
      showToast(error?.message || "圖片網址匯入失敗。", "error");
    }
  }

  function removeCoverSelection() {
    clearPendingCoverPreview();
    state.pendingCoverFile = null;
    state.removeOriginalCover = true;
    ui.coverFile.value = "";
    ui.coverUrl.value = "";
    setCoverPreview("");
  }

  async function uploadPendingCover() {
    if (!state.pendingCoverFile) return "";
    const objectId = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const path = `${state.user.id}/favorites/${objectId}.jpg`;
    const { error } = await state.client.storage
      .from(STORAGE_BUCKET)
      .upload(path, state.pendingCoverFile, { contentType: "image/jpeg", cacheControl: "3600", upsert: false });
    if (error) throw error;
    return path;
  }

  async function removeStoredCover(value) {
    const path = storagePath(value);
    if (!path || !state.client) return;
    await state.client.storage.from(STORAGE_BUCKET).remove([path]);
  }

  function openFavoriteModal(itemId = "") {
    if (!state.user) {
      showToast("請先登入帳號再使用私人收藏。", "error");
      return;
    }
    const item = state.items.find(candidate => candidate.id === itemId);
    ui.form.reset();
    ui.favoriteId.value = item?.id || "";
    ui.title.value = item?.title || "";
    ui.kind.value = item?.kind || "place";
    fillCollectionSelect(item?.collection_id || (state.selectedCollectionId !== "all" && state.selectedCollectionId !== "unfiled" ? state.selectedCollectionId : ""));
    ui.location.value = item?.location || "";
    ui.sourceUrl.value = item?.source_url || "";
    resetCoverEditor(item);
    state.editingTags = [...(item?.tags || [])].slice(0, MAX_TAGS);
    renderTagEditor();
    ui.notes.value = item?.notes || "";
    ui.rating.value = item?.personal_rating ?? "";
    ui.rating.disabled = !state.ratingAvailable;
    ui.ratingUnavailable.hidden = Boolean(state.ratingAvailable);
    ui.modalTitle.textContent = item ? "編輯收藏" : "新增收藏";
    openModal(ui.modal);
  }

  async function saveFavorite(event) {
    event.preventDefault();
    const rating = state.ratingAvailable ? ui.rating.value : "";
    if (rating !== "" && !/^[1-5]$/.test(rating)) {
      setStatus("個人評分必須介於 1 到 5 星。", true);
      return;
    }
    if (!state.client || !state.user) return;
    addPendingTags(ui.tagInput.value);
    const rawSource = ui.sourceUrl.value.trim();
    const rawCover = ui.coverUrl.value.trim();
    const sourceUrl = safeWebUrl(rawSource);
    const externalCoverUrl = safeWebUrl(rawCover);
    if (rawSource && !sourceUrl) {
      showToast("來源網址格式不正確，請使用 http 或 https 連結。", "error");
      return;
    }
    if (rawCover && !externalCoverUrl) {
      showToast("封面網址格式不正確，請使用 http 或 https 連結。", "error");
      return;
    }
    setStatus(state.pendingCoverFile ? "正在上傳並儲存收藏…" : "正在儲存收藏…");
    let uploadedPath = "";
    try {
      uploadedPath = await uploadPendingCover();
    } catch (error) {
      setStatus(error.message || "封面圖片上傳失敗。", true);
      showToast("封面圖片上傳失敗，請稍後再試。", "error");
      return;
    }
    const coverUrl = uploadedPath
      ? `storage://${uploadedPath}`
      : externalCoverUrl || (state.removeOriginalCover ? "" : state.originalCoverValue);
    const payload = {
      user_id: state.user.id,
      collection_id: ui.collectionSelect.value || null,
      title: ui.title.value.trim(),
      kind: ui.kind.value,
      source_url: sourceUrl,
      cover_url: coverUrl,
      location: ui.location.value.trim(),
      tags: [...state.editingTags],
      notes: ui.notes.value.trim(),
      updated_at: new Date().toISOString()
    };
    if (!payload.title) return;
    if (state.ratingAvailable) payload.personal_rating = rating === "" ? null : Number(rating);
    const id = ui.favoriteId.value;
    const query = id
      ? state.client.from("favorite_items").update(payload).eq("id", id).eq("user_id", state.user.id)
      : state.client.from("favorite_items").insert(payload);
    const { error } = await query;
    if (error) {
      if (uploadedPath) await state.client.storage.from(STORAGE_BUCKET).remove([uploadedPath]);
      setStatus(error.message || "收藏儲存失敗。", true);
      showToast("收藏儲存失敗，請稍後再試。", "error");
      return;
    }
    if (state.originalCoverValue && state.originalCoverValue !== coverUrl) {
      await removeStoredCover(state.originalCoverValue);
    }
    clearPendingCoverPreview();
    closeModal(ui.modal);
    await loadData();
    showToast(id ? "收藏已更新" : "收藏已新增", "success");
  }

  function readPendingRecord() {
    try {
      return JSON.parse(window.localStorage.getItem(PENDING_DELETE_KEY) || "null");
    } catch {
      return null;
    }
  }

  function clearPendingRecord(itemId) {
    if (readPendingRecord()?.id === itemId) window.localStorage.removeItem(PENDING_DELETE_KEY);
  }

  function showUndo(item) {
    ui.undoText.textContent = `已刪除「${shortTitle(item.title)}」`;
    ui.undo.hidden = false;
  }

  function hideUndo() {
    const hadFocus = document.activeElement === ui.undoButton;
    ui.undo.hidden = true;
    if (hadFocus) (ui.grid.querySelector("[data-favorite-more]") || document.getElementById("favorite-fab"))?.focus();
  }

  // Delete first, undo within 5 s (owner decision 2026-12-18). The row is only removed
  // from the database when the window ends, the page is left, or another delete starts.
  function requestDelete(itemId) {
    if (!state.client || !state.user) return;
    const index = state.items.findIndex(candidate => candidate.id === itemId);
    if (index < 0) return;
    if (pendingDelete) commitPendingDelete();
    const [item] = state.items.splice(index, 1);
    pendingDelete = {
      item,
      index,
      client: state.client,
      userId: state.user.id,
      timer: window.setTimeout(() => commitPendingDelete(), UNDO_MS)
    };
    window.localStorage.setItem(PENDING_DELETE_KEY, JSON.stringify({ id: item.id, userId: state.user.id }));
    render();
    showUndo(item);
    ui.undoButton.focus();
  }

  function undoDelete() {
    const entry = pendingDelete;
    if (!entry) return;
    pendingDelete = null;
    window.clearTimeout(entry.timer);
    clearPendingRecord(entry.item.id);
    if (state.user?.id === entry.userId && !state.items.some(candidate => candidate.id === entry.item.id)) {
      state.items.splice(Math.min(entry.index, state.items.length), 0, entry.item);
    }
    render();
    hideUndo();
    ui.grid.querySelector(`[data-favorite-more="${CSS.escape(entry.item.id)}"]`)?.focus();
  }

  async function commitPendingDelete() {
    const entry = pendingDelete;
    if (!entry) return;
    pendingDelete = null;
    window.clearTimeout(entry.timer);
    hideUndo();
    const { error } = await entry.client
      .from("favorite_items")
      .delete()
      .eq("id", entry.item.id)
      .eq("user_id", entry.userId);
    clearPendingRecord(entry.item.id);
    if (error) {
      if (state.user?.id === entry.userId && !state.items.some(candidate => candidate.id === entry.item.id)) {
        state.items.splice(Math.min(entry.index, state.items.length), 0, entry.item);
        render();
      }
      showToast(`刪除失敗，已把「${shortTitle(entry.item.title)}」放回原處。`, "error");
      return;
    }
    await removeStoredCover(entry.item.cover_url);
  }

  // A tab closed during the undo window may not have finished its request: finish it now.
  async function finishStoredDelete(items) {
    const stored = readPendingRecord();
    if (!stored?.id || stored.userId !== state.user?.id || pendingDelete?.item.id === stored.id) return items;
    const { error } = await state.client
      .from("favorite_items")
      .delete()
      .eq("id", stored.id)
      .eq("user_id", state.user.id);
    if (error) return items;
    clearPendingRecord(stored.id);
    const item = items.find(candidate => candidate.id === stored.id);
    if (item) await removeStoredCover(item.cover_url);
    return items.filter(candidate => candidate.id !== stored.id);
  }

  function sheetFocusables() {
    return [...ui.sheet.querySelectorAll("[data-sheet-action]")];
  }

  function openSheet(itemId) {
    const item = state.items.find(candidate => candidate.id === itemId);
    if (!item) return;
    const sourceUrl = safeWebUrl(item.source_url);
    const id = escapeHtml(item.id);
    ui.sheetTitle.textContent = item.title;
    ui.sheetList.innerHTML = [
      `<button type="button" data-sheet-action="guide" data-favorite-add-guide="${id}">${svgIcon("book-open")}<span>加入攻略庫</span></button>`,
      sourceUrl ? `<a class="favorite-source-link" data-sheet-action="source" href="${escapeHtml(sourceUrl)}" target="_blank" rel="noopener noreferrer">${svgIcon("external-link")}<span>查看來源</span></a>` : "",
      `<button type="button" data-sheet-action="edit">${svgIcon("pencil")}<span>編輯</span></button>`,
      '<hr class="favorite-sheet-divider">',
      `<button type="button" class="favorite-delete" data-sheet-action="delete">${svgIcon("trash")}<span>刪除</span></button>`
    ].join("");
    sheetState = { itemId };
    ui.sheet.hidden = false;
    sheetFocusables()[0]?.focus();
  }

  function closeSheet(restoreFocus = true) {
    if (!sheetState) return;
    const { itemId } = sheetState;
    sheetState = null;
    ui.sheet.hidden = true;
    if (restoreFocus) ui.grid.querySelector(`[data-favorite-more="${CSS.escape(itemId)}"]`)?.focus();
  }

  function handleSheetAction(event) {
    const target = event.target.closest("[data-sheet-action]");
    if (!target || !sheetState) return;
    const { itemId } = sheetState;
    const action = target.dataset.sheetAction;
    closeSheet(false);
    if (action === "guide") openTripModal(itemId, "guide");
    else if (action === "edit") openFavoriteModal(itemId);
    else if (action === "delete") requestDelete(itemId);
  }

  // Keep the collection chips below the app's sticky header (its height changes with the viewport).
  function trackStickyHeader() {
    const header = document.querySelector("#main-app-container > header");
    if (!header || typeof ResizeObserver !== "function") return;
    const update = () => {
      const sticky = ["sticky", "fixed"].includes(getComputedStyle(header).position);
      document.body.style.setProperty("--fav-sticky-top", sticky ? `${Math.ceil(header.getBoundingClientRect().height)}px` : "0px");
    };
    new ResizeObserver(update).observe(header);
    update();
  }

  function buildChrome() {
    const fab = document.getElementById("favorite-fab");
    if (fab) document.body.append(fab);
    const sheet = document.createElement("div");
    sheet.id = "favorite-more-sheet";
    sheet.className = "favorite-sheet";
    sheet.hidden = true;
    sheet.innerHTML = `<div class="favorite-sheet-backdrop" data-sheet-close></div>
      <div class="favorite-sheet-panel" role="dialog" aria-modal="true" aria-labelledby="favorite-sheet-title">
        <p class="favorite-sheet-title" id="favorite-sheet-title"></p>
        <div class="favorite-sheet-list"></div>
      </div>`;
    const undo = document.createElement("div");
    undo.id = "favorite-undo";
    undo.className = "favorite-undo";
    undo.setAttribute("role", "status");
    undo.setAttribute("aria-live", "polite");
    undo.hidden = true;
    undo.innerHTML = '<span class="favorite-undo-text"></span><button type="button" data-favorite-undo>復原</button>';
    document.body.append(sheet, undo);
    Object.assign(ui, {
      sheet,
      sheetTitle: sheet.querySelector(".favorite-sheet-title"),
      sheetList: sheet.querySelector(".favorite-sheet-list"),
      undo,
      undoText: undo.querySelector(".favorite-undo-text"),
      undoButton: undo.querySelector("[data-favorite-undo]")
    });
  }

  async function createCollection(event) {
    event.preventDefault();
    if (!state.client || !state.user) return;
    const name = ui.collectionName.value.trim();
    if (!name) return;
    const { error } = await state.client.from("favorite_collections").insert({
      user_id: state.user.id,
      name,
      sort_order: state.collections.length
    });
    if (error) {
      showToast(error.code === "23505" ? "這個分頁名稱已經存在。" : "分頁建立失敗。", "error");
      return;
    }
    closeModal(ui.collectionModal);
    ui.collectionForm.reset();
    await loadData();
    showToast("整理分頁已建立", "success");
  }

  function updateTripDays() {
    const targets = window.voyageApp?.getFavoriteTripTargets?.() || [];
    const trip = targets.find(item => item.id === ui.tripSelect.value);
    const duration = trip?.duration || 1;
    ui.tripDay.innerHTML = Array.from({ length: duration }, (_, index) => `<option value="${index + 1}">DAY ${index + 1}</option>`).join("");
  }

  function quickAddFavorite(itemId) {
    const targets = window.voyageApp?.getFavoriteTripTargets?.() || [];
    if (targets.length !== 1) return openTripModal(itemId, "itinerary");
    const [trip] = targets;
    const item = state.items.find(candidate => candidate.id === itemId);
    if (!item) return;
    if (window.voyageApp?.hasFavoriteSnapshotOnDay?.(trip.id, 1, item.id)) {
      showToast(`已經在「${trip.title}」DAY 1。`, "info");
      return;
    }
    // Quick add only copies the place details that the user can see on the card.
    const snapshot = {id:item.id,title:item.title,kind:item.kind,location:item.location};
    try {
      if (window.voyageApp?.addFavoriteSnapshotToTrip?.(trip.id, 1, "12:00", snapshot)) {
        showToast(`已加入「${trip.title}」DAY 1。`, "success");
      } else showToast("無法加入行程，請確認旅程的編輯權限。", "error");
    } catch {
      showToast("這台裝置暫時無法寫入行程，請確認儲存空間。", "error");
    }
  }

  function openTripModal(itemId, mode = "itinerary") {
    const targets = window.voyageApp?.getFavoriteTripTargets?.() || [];
    if (!targets.length) {
      showToast("目前沒有可編輯的旅程，請先建立旅程或確認 Editor 權限。", "error");
      return;
    }
    ui.tripItemId.value = itemId;
    ui.tripMode.value = mode;
    ui.tripSelect.innerHTML = targets.map(trip => `<option value="${escapeHtml(trip.id)}">${escapeHtml(trip.title)}</option>`).join("");
    updateTripDays();
    const isGuide = mode === "guide";
    ui.tripModalTitle.textContent = isGuide ? "加入旅行攻略庫" : "加入旅程";
    ui.tripSchedule.hidden = isGuide;
    ui.tripHint.textContent = isGuide
      ? "會複製成這趟旅程的攻略快照；封面也可能顯示於旅程分享頁，原始私人收藏仍不會公開。"
      : "會複製目前收藏內容；日後修改私人收藏，不會更動已排入的旅程。";
    ui.tripSubmit.textContent = isGuide ? "加入攻略庫" : "確認加入";
    openModal(ui.tripModal);
  }

  function coverExtension(blob, sourcePath) {
    const byType = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
    return byType[blob?.type] || String(sourcePath || "").split(".").pop()?.toLowerCase() || "jpg";
  }

  async function prepareGuideSnapshotCover(item, tripId) {
    const directCover = safeWebUrl(item?.cover_url);
    if (directCover) return { url: directCover, path: "" };
    const sourcePath = storagePath(item?.cover_url);
    if (!sourcePath || !state.client || !state.user) return { url: "", path: "" };
    const download = await state.client.storage.from(STORAGE_BUCKET).download(sourcePath);
    if (download.error || !download.data) throw download.error || new Error("Unable to download favorite cover");
    const extension = coverExtension(download.data, sourcePath);
    const snapshotId = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const targetPath = `${state.user.id}/guide-snapshots/${tripId}/${snapshotId}.${extension}`;
    const upload = await state.client.storage.from(GUIDE_SNAPSHOT_BUCKET).upload(targetPath, download.data, {
      contentType: download.data.type || `image/${extension === "jpg" ? "jpeg" : extension}`,
      cacheControl: "31536000",
      upsert: false
    });
    if (upload.error) throw upload.error;
    const publicResult = state.client.storage.from(GUIDE_SNAPSHOT_BUCKET).getPublicUrl(targetPath);
    const publicUrl = safeWebUrl(publicResult.data?.publicUrl);
    if (!publicUrl) throw new Error("Unable to create guide cover URL");
    return { url: publicUrl, path: targetPath };
  }

  async function removeGuideSnapshotCover(path) {
    if (!path || !state.client || !state.user || !String(path).startsWith(`${state.user.id}/guide-snapshots/`)) return false;
    const { error } = await state.client.storage.from(GUIDE_SNAPSHOT_BUCKET).remove([path]);
    if (error) console.warn("Guide snapshot cover cleanup failed", error);
    return !error;
  }

  async function addToTrip(event) {
    event.preventDefault();
    const item = state.items.find(candidate => candidate.id === ui.tripItemId.value);
    if (!item || ui.tripSubmit.disabled) return;
    const mode = ui.tripMode.value;
    ui.tripSubmit.disabled = true;
    const originalLabel = ui.tripSubmit.textContent;
    ui.tripSubmit.textContent = "處理中…";
    if (mode === "guide") {
      if (window.voyageApp?.hasFavoriteSnapshotInGuide?.(ui.tripSelect.value, item.id)) {
        ui.tripSubmit.disabled = false;
        ui.tripSubmit.textContent = originalLabel;
        closeModal(ui.tripModal);
        showToast("這筆收藏已經加入該旅程的攻略庫。", "info");
        return;
      }
      let cover = { url: "", path: "" };
      let coverCopyFailed = false;
      try {
        cover = await prepareGuideSnapshotCover(item, ui.tripSelect.value);
      } catch (error) {
        console.warn("Favorite guide cover snapshot failed", error);
        coverCopyFailed = true;
      }
      const result = window.voyageApp?.addFavoriteSnapshotToGuide?.(ui.tripSelect.value, {
        ...item,
        guideCoverUrl: cover.url,
        guideCoverStoragePath: cover.path
      });
      ui.tripSubmit.disabled = false;
      ui.tripSubmit.textContent = originalLabel;
      if (result === "duplicate") {
        await removeGuideSnapshotCover(cover.path);
        closeModal(ui.tripModal);
        showToast("這筆收藏已經加入該旅程的攻略庫。", "info");
        return;
      }
      if (result !== "added") {
        await removeGuideSnapshotCover(cover.path);
        showToast("無法加入攻略庫，請稍後再試。", "error");
        return;
      }
      closeModal(ui.tripModal);
      showToast(coverCopyFailed
        ? `已將「${item.title}」加入攻略庫，但圖片複製失敗。`
        : `已將「${item.title}」加入旅行攻略庫。`, coverCopyFailed ? "info" : "success");
      return;
    }
    const added = window.voyageApp?.addFavoriteSnapshotToTrip?.(
      ui.tripSelect.value,
      ui.tripDay.value,
      ui.tripTime.value,
      item
    );
    ui.tripSubmit.disabled = false;
    ui.tripSubmit.textContent = originalLabel;
    if (!added) {
      showToast("無法加入旅程，請重新整理後再試。", "error");
      return;
    }
    closeModal(ui.tripModal);
    showToast(`已把「${item.title}」加入 DAY ${ui.tripDay.value}`, "success");
  }

  function friendlyLoadError(error) {
    if (error?.code === "42P01" || /favorite_(items|collections)/i.test(error?.message || "")) {
      return "收藏日記的雲端資料表尚未啟用；完成本次資料庫更新後即可使用。";
    }
    return error?.message || "目前無法讀取收藏日記。";
  }

  async function loadData() {
    if (!state.client || !state.user || state.loading) {
      render();
      return;
    }
    state.loading = true;
    setStatus("正在從私人雲端載入收藏…");
    render();
    const itemColumns = "id,user_id,collection_id,title,kind,source_url,cover_url,location,tags,notes,created_at,updated_at";
    const loadItems = (columns) => state.client.from("favorite_items")
      .select(columns).order("created_at", { ascending: false });
    const [collectionsResult, ratingResult] = await Promise.all([
      state.client.from("favorite_collections").select("id,user_id,name,sort_order,created_at,updated_at").order("sort_order").order("created_at"),
      loadItems(`${itemColumns},personal_rating`)
    ]);
    const missingRating = ["42703", "PGRST204"].includes(ratingResult.error?.code)
      && /personal_rating/.test(ratingResult.error.message || "");
    const itemsResult = missingRating ? await loadItems(itemColumns) : ratingResult;
    state.ratingAvailable = !ratingResult.error;
    state.loading = false;
    const error = collectionsResult.error || itemsResult.error;
    if (error) {
      state.collections = [];
      state.items = [];
      setStatus(friendlyLoadError(error), true, true);
      render();
      return;
    }
    state.collections = collectionsResult.data || [];
    const loadedItems = (await finishStoredDelete(itemsResult.data || []))
      .filter(item => item.id !== pendingDelete?.item.id);
    state.items = await Promise.all(loadedItems.map(resolvePrivateCover));
    setStatus("私人收藏只對目前登入帳號可見。", false);
    render();
  }

  async function refreshSession() {
    state.client = getClient();
    if (!state.client) {
      setStatus("雲端帳號服務尚未連線。", true);
      render();
      return;
    }
    const { data, error } = await state.client.auth.getSession();
    if (error) {
      setStatus("無法確認登入狀態。", true);
      return;
    }
    state.user = data.session?.user || null;
    if (!state.user) {
      state.collections = [];
      state.items = [];
      setStatus("登入後即可使用私人收藏日記。", false);
      render();
      return;
    }
    await loadData();
  }

  function cacheUi() {
    ui = {
      status: document.getElementById("favorite-status"),
      grid: document.getElementById("favorite-card-grid"),
      count: document.getElementById("favorite-count"),
      currentTitle: document.getElementById("favorite-current-title"),
      currentSubtitle: document.getElementById("favorite-current-subtitle"),
      collectionList: document.getElementById("favorite-collection-list"),
      modal: document.getElementById("favorite-modal"),
      modalTitle: document.getElementById("favorite-modal-title"),
      form: document.getElementById("favorite-form"),
      favoriteId: document.getElementById("favorite-id"),
      title: document.getElementById("favorite-title"),
      kind: document.getElementById("favorite-kind"),
      collectionSelect: document.getElementById("favorite-collection"),
      location: document.getElementById("favorite-location"),
      sourceUrl: document.getElementById("favorite-source-url"),
      coverUrl: document.getElementById("favorite-cover-url"),
      coverUpload: document.getElementById("favorite-cover-upload"),
      coverFile: document.getElementById("favorite-cover-file"),
      coverPreview: document.getElementById("favorite-cover-preview"),
      coverPlaceholder: document.getElementById("favorite-cover-placeholder"),
      coverRemove: document.getElementById("favorite-cover-remove"),
      tags: document.getElementById("favorite-tags"),
      tagInput: document.getElementById("favorite-tag-input"),
      tagList: document.getElementById("favorite-tag-list"),
      tagAdd: document.getElementById("favorite-tag-add"),
      notes: document.getElementById("favorite-notes"),
      rating: document.getElementById("favorite-personal-rating"),
      ratingUnavailable: document.getElementById("favorite-rating-unavailable"),
      collectionModal: document.getElementById("favorite-collection-modal"),
      collectionForm: document.getElementById("favorite-collection-form"),
      collectionName: document.getElementById("favorite-collection-name"),
      tripModal: document.getElementById("favorite-trip-modal"),
      tripForm: document.getElementById("favorite-trip-form"),
      tripItemId: document.getElementById("favorite-trip-item-id"),
      tripMode: document.getElementById("favorite-trip-mode"),
      tripModalTitle: document.getElementById("favorite-trip-modal-title"),
      tripSelect: document.getElementById("favorite-trip-select"),
      tripDay: document.getElementById("favorite-trip-day"),
      tripTime: document.getElementById("favorite-trip-time"),
      tripSchedule: document.getElementById("favorite-trip-schedule"),
      tripHint: document.getElementById("favorite-trip-hint"),
      tripSubmit: document.getElementById("favorite-trip-submit")
    };
  }

  function bindEvents() {
    document.getElementById("favorite-add-btn")?.addEventListener("click", () => openFavoriteModal());
    document.getElementById("favorite-fab")?.addEventListener("click", () => openFavoriteModal());
    ui.sheetList.addEventListener("click", handleSheetAction);
    ui.sheet.querySelector("[data-sheet-close]").addEventListener("click", () => closeSheet());
    ui.undoButton.addEventListener("click", undoDelete);
    document.addEventListener("keydown", event => {
      if (!sheetState) return;
      if (event.key === "Escape") {
        event.preventDefault();
        closeSheet();
        return;
      }
      if (event.key !== "Tab") return;
      const items = sheetFocusables();
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
    window.addEventListener("pagehide", () => commitPendingDelete());
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") commitPendingDelete();
    });
    document.getElementById("favorite-collection-add")?.addEventListener("click", () => {
      if (!state.user) {
        showToast("請先登入帳號。", "error");
        return;
      }
      openModal(ui.collectionModal);
      ui.collectionName.focus();
    });
    document.getElementById("favorite-search")?.addEventListener("input", event => {
      state.query = event.target.value.trim();
      renderCards();
    });
    document.querySelectorAll("[data-favorite-view]").forEach(button => {
      button.addEventListener("click", () => {
        state.view = button.dataset.favoriteView;
        document.querySelectorAll("[data-favorite-view]").forEach(candidate => candidate.classList.toggle("is-active", candidate === button));
        renderCards();
      });
    });
    ui.form.addEventListener("submit", saveFavorite);
    ui.tagAdd.addEventListener("click", () => addPendingTags(ui.tagInput.value));
    ui.tagInput.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== "," && event.key !== "，") return;
      event.preventDefault();
      addPendingTags(ui.tagInput.value);
    });
    ui.tagList.addEventListener("click", event => {
      const button = event.target.closest("[data-favorite-tag-remove]");
      if (!button) return;
      state.editingTags = state.editingTags.filter(tag => tag !== button.dataset.favoriteTagRemove);
      renderTagEditor();
    });
    ui.coverUpload.addEventListener("click", event => {
      if (event.target.closest("#favorite-cover-remove")) return;
      ui.coverFile.click();
    });
    ui.coverUpload.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      ui.coverFile.click();
    });
    ui.coverUpload.addEventListener("dragover", event => {
      event.preventDefault();
      ui.coverUpload.classList.add("dragover");
    });
    ui.coverUpload.addEventListener("dragleave", () => ui.coverUpload.classList.remove("dragover"));
    ui.coverUpload.addEventListener("drop", event => {
      event.preventDefault();
      ui.coverUpload.classList.remove("dragover");
      const file = event.dataTransfer?.files?.[0];
      if (file) selectCoverFile(file);
    });
    ui.coverFile.addEventListener("change", event => {
      const file = event.target.files?.[0];
      if (file) selectCoverFile(file);
    });
    ui.coverRemove.addEventListener("click", event => {
      event.stopPropagation();
      removeCoverSelection();
    });
    ui.coverUrl.addEventListener("change", () => importFavoriteCoverUrl(ui.coverUrl.value));
    window.VoyageMedia?.bindMediaInput?.({
      zone: ui.coverUpload,
      fileInput: ui.coverFile,
      dragDrop: false,
      urlImport: false,
      onFile: file => selectCoverFile(file)
    });
    ui.coverPreview.addEventListener("error", () => setCoverPreview("", true));
    ui.collectionForm.addEventListener("submit", createCollection);
    ui.tripForm.addEventListener("submit", addToTrip);
    ui.tripSelect.addEventListener("change", updateTripDays);
    ["favorite-modal-close", "favorite-modal-cancel"].forEach(id => document.getElementById(id)?.addEventListener("click", () => closeModal(ui.modal)));
    ["favorite-collection-close", "favorite-collection-cancel"].forEach(id => document.getElementById(id)?.addEventListener("click", () => closeModal(ui.collectionModal)));
    ["favorite-trip-close", "favorite-trip-cancel"].forEach(id => document.getElementById(id)?.addEventListener("click", () => closeModal(ui.tripModal)));
  }

  async function mount() {
    if (state.mounted || !document.getElementById("view-favorites")) return;
    state.mounted = true;
    cacheUi();
    buildChrome();
    trackStickyHeader();
    bindEvents();
    render();
    await refreshSession();
    state.client?.auth.onAuthStateChange((_event, session) => {
      const nextUserId = session?.user?.id || null;
      if (nextUserId === state.user?.id) return;
      state.user = session?.user || null;
      if (pendingDelete) commitPendingDelete();
      closeSheet(false);
      state.collections = [];
      state.items = [];
      window.setTimeout(() => refreshSession(), 0);
    });
  }

  window.voyageFavorites = { render, reload: loadData, removeGuideSnapshotCover };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount, { once: true });
  } else {
    mount();
  }
})();
