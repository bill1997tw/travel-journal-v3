// 外觀跨裝置同步：登入帳號的配色/旅行風格/深色模式存在帳號（Supabase Auth
// user_metadata.voyage_appearance），換裝置自動套用；訪客維持本機設定。
// - 只在使用者「主動」改外觀時上傳（防抖），載入時絕不把本機值推上雲端。
// - 雲端沒有值或值不合法時什麼都不改。
// - 登入前的訪客外觀先暫存，登出時還原，不會被帳號外觀蓋掉。
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.VoyageAppearanceSync = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  const PALETTES = Object.freeze(["classic", "minimal", "mint", "japan"]);
  const STYLES = Object.freeze(["classic", "pixel", "journal", "europe"]);
  const THEMES = Object.freeze(["light", "dark"]);
  const GUEST_STASH_KEY = "voyage_guest_appearance_v1";
  const METADATA_KEY = "voyage_appearance";
  const DEFAULTS = Object.freeze({ palette: "classic", style: "classic", theme: "light" });

  function normalizeAppearance(value) {
    if (!value || typeof value !== "object") return null;
    const { palette, style, theme } = value;
    if (!PALETTES.includes(palette) || !STYLES.includes(style) || !THEMES.includes(theme)) return null;
    return { palette, style, theme };
  }

  function sameAppearance(a, b) {
    return Boolean(a && b && a.palette === b.palette && a.style === b.style && a.theme === b.theme);
  }

  // options: storage, readLocal() -> appearance, applyLocal(appearance),
  // saveRemote(appearance) -> Promise, setTimer/clearTimer, debounceMs
  function createAppearanceSync(options) {
    const storage = options.storage;
    const setTimer = options.setTimer || ((fn, ms) => setTimeout(fn, ms));
    const clearTimer = options.clearTimer || (id => clearTimeout(id));
    const debounceMs = options.debounceMs ?? 800;
    let userId = null;
    let lastRemote = null;
    let pendingTimer = null;
    let pending = null;

    function readStash() {
      try { return normalizeAppearance(JSON.parse(storage.getItem(GUEST_STASH_KEY) || "null")); } catch { return null; }
    }

    function stashGuestAppearance() {
      if (readStash()) return;
      const current = normalizeAppearance(options.readLocal()) || { ...DEFAULTS };
      try { storage.setItem(GUEST_STASH_KEY, JSON.stringify(current)); } catch {}
    }

    function cancelPending() {
      if (pendingTimer !== null) clearTimer(pendingTimer);
      pendingTimer = null;
      pending = null;
    }

    // Called whenever the signed-in user (or its metadata) is known or refreshed.
    function signedIn(user) {
      const id = user?.id ? String(user.id) : null;
      if (!id) return "ignored";
      const switched = id !== userId;
      if (switched) cancelPending();
      userId = id;
      stashGuestAppearance();
      const remote = normalizeAppearance(user.user_metadata?.[METADATA_KEY]);
      if (pending) return "pending_local_change";
      if (remote) {
        lastRemote = remote;
        if (!sameAppearance(remote, normalizeAppearance(options.readLocal()))) {
          options.applyLocal(remote);
          return "applied";
        }
        return "unchanged";
      }
      lastRemote = null;
      if (switched) {
        // This account has nothing saved yet: show the guest's own look, not a
        // previous account's.
        const guest = readStash();
        if (guest && !sameAppearance(guest, normalizeAppearance(options.readLocal()))) options.applyLocal(guest);
      }
      return "no_remote_value";
    }

    function signedOut() {
      cancelPending();
      userId = null;
      lastRemote = null;
      const guest = readStash();
      try { storage.removeItem(GUEST_STASH_KEY); } catch {}
      if (guest && !sameAppearance(guest, normalizeAppearance(options.readLocal()))) {
        options.applyLocal(guest);
        return "restored_guest";
      }
      return "unchanged";
    }

    // Called only after the user explicitly changes the appearance.
    function localChanged() {
      if (!userId) return "guest_local_only";
      const current = normalizeAppearance(options.readLocal());
      if (!current) return "invalid";
      if (pendingTimer !== null) clearTimer(pendingTimer);
      pending = current;
      const forUser = userId;
      pendingTimer = setTimer(async () => {
        pendingTimer = null;
        const value = pending;
        if (forUser !== userId || !value) return;
        try {
          if (!sameAppearance(value, lastRemote)) {
            await options.saveRemote({ ...value, updatedAt: new Date().toISOString() });
            if (forUser === userId) lastRemote = value;
          }
        } catch {
          // Keep the local look; the next change retries.
        } finally {
          if (pending === value) pending = null;
        }
      }, debounceMs);
      return "scheduled";
    }

    return { signedIn, signedOut, localChanged, get userId() { return userId; } };
  }

  return { PALETTES, STYLES, THEMES, DEFAULTS, GUEST_STASH_KEY, METADATA_KEY, normalizeAppearance, createAppearanceSync };
});
