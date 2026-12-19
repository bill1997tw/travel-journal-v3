// Remembers the last opened trip, workspace tab and itinerary DAY on this device only
// (localStorage; nothing is written to the database).
(function (global) {
  "use strict";

  // Legacy v1 had no owner. Never attribute it to the next signed-in user.
  const KEY = "voyage_workspace_state_v2:guest";
  function scope(storage) {
    try {
      const value = storage.getItem("voyage_local_active_scope_v1") || "guest";
      return value === "guest" || /^account:[0-9a-f-]{20,}$/i.test(value) ? value : null;
    } catch { return null; }
  }
  function storageKey(storage) {
    const owner = scope(storage);
    if (!owner) throw new Error("workspace_scope_unavailable");
    return owner === "guest" ? KEY : "voyage_workspace_state_v2:" + owner;
  }
  const TABS = ["itinerary", "guides", "checklists", "budget", "vouchers", "diary"];

  function save(storage, { tripId, tab, day } = {}) {
    if (!tripId) return;
    try {
      storage.setItem(storageKey(storage), JSON.stringify({ tripId: String(tripId), tab: String(tab || "itinerary"), day: Number(day) || 1 }));
    } catch {
      // Private mode or full storage: navigation still works without memory.
    }
  }

  function clear(storage) {
    try {
      storage.removeItem(storageKey(storage));
    } catch {
      // ignore
    }
  }

  // Returns the saved state only while that trip is still in the user's list
  // (deleted or no-longer-shared trips are dropped).
  function load(storage, trips) {
    let saved;
    try {
      saved = JSON.parse(storage.getItem(storageKey(storage)) || "null");
    } catch {
      return null;
    }
    if (!saved?.tripId) return null;
    const trip = (Array.isArray(trips) ? trips : []).find(candidate => candidate?.id === saved.tripId);
    if (!trip) {
      clear(storage);
      return null;
    }
    const days = Math.max(1, parseInt(trip.duration, 10) || 1);
    return {
      tripId: trip.id,
      tab: TABS.includes(saved.tab) ? saved.tab : "itinerary",
      day: Math.min(Math.max(Math.trunc(Number(saved.day)) || 1, 1), days)
    };
  }

  global.VoyageWorkspaceMemory = Object.freeze({ KEY, TABS, scope, save, load, clear });
})(typeof window === "undefined" ? globalThis : window);
