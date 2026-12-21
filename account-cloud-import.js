(function (root, factory) {
  const identityApi = typeof module === "object" && module.exports
    ? require("./trip-identity.js")
    : root?.VoyageTripIdentity;
  const api = factory(identityApi);
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.VoyageCloudImport = Object.freeze(api);
  }
})(typeof window !== "undefined" ? window : globalThis, function (identityApi) {
  "use strict";
  const LATEST_BACKUP_KEY = "voyage_cloud_latest_backup_key";

  function requireIdentityApi() {
    if (!identityApi) throw new Error("trip_identity_api_unavailable");
    return identityApi;
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function stableSerialize(value) {
    if (Array.isArray(value)) {
      return `[${value.map(stableSerialize).join(",")}]`;
    }
    if (isObject(value)) {
      return `{${Object.keys(value)
        .sort()
        .map((key) => `${JSON.stringify(key)}:${stableSerialize(value[key])}`)
        .join(",")}}`;
    }
    return JSON.stringify(value);
  }

  function fingerprintTrip(trip) {
    if (!isObject(trip)) throw new TypeError("trip_fingerprint_object_required");
    const snapshot = clone(trip);
    delete snapshot._cloud;
    // Durable identity metadata is not user-authored trip content. Adding it
    // to a legacy cache must not manufacture an unsaved-content conflict.
    delete snapshot.clientTripUuid;
    const serialized = stableSerialize(snapshot);
    let hash = 2166136261;
    for (let index = 0; index < serialized.length; index += 1) {
      hash ^= serialized.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return `fnv1a32:${(hash >>> 0).toString(16).padStart(8, "0")}`;
  }

  function getCloudTripState(localTrip, queuedDraft = null) {
    if (!isObject(localTrip)) return "cloud_only";
    if (!localTrip._cloud?.tripId) return "local_only";
    if (queuedDraft) {
      if (queuedDraft.status === "conflict") return "conflict";
      if (queuedDraft.status === "failed") return "failed";
      return "queued";
    }
    const savedFingerprint = localTrip._cloud.savedFingerprint;
    if (!savedFingerprint) return "unsaved";
    return fingerprintTrip(localTrip) === savedFingerprint ? "current" : "unsaved";
  }

  function classifyRemoteUpdate(localTrip, queuedDraft, remoteRevision) {
    if (!isObject(localTrip) || !localTrip._cloud?.tripId) return "ignore";
    const nextRevision = Number(remoteRevision);
    const localRevision = Number(localTrip._cloud.revision);
    if (!Number.isSafeInteger(nextRevision) || nextRevision <= localRevision) return "ignore";
    return getCloudTripState(localTrip, queuedDraft) === "current"
      ? "refresh_available"
      : "compare_required";
  }

  function isObject(value) {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value);
  }

  function asArray(value) {
    return Array.isArray(value) ? clone(value) : [];
  }

  function stableSerialize(value) {
    if (Array.isArray(value)) {
      return `[${value.map(stableSerialize).join(",")}]`;
    }
    if (isObject(value)) {
      return `{${Object.keys(value)
        .sort()
        .map((key) => `${JSON.stringify(key)}:${stableSerialize(value[key])}`)
        .join(",")}}`;
    }
    if (value === undefined) return "null";
    return JSON.stringify(value);
  }

  function sectionChanged(localValue, remoteValue) {
    return stableSerialize(localValue) !== stableSerialize(remoteValue);
  }

  function hasEquivalentCloudContent(localTrip, remoteCandidate) {
    if (!isObject(localTrip) || !isObject(remoteCandidate)) return false;
    const localSnapshot = clone(localTrip);
    const remoteSnapshot = clone(remoteCandidate);
    delete localSnapshot.id;
    delete localSnapshot._cloud;
    delete localSnapshot.clientTripUuid;
    delete remoteSnapshot.id;
    delete remoteSnapshot._cloud;
    delete remoteSnapshot.clientTripUuid;
    return stableSerialize(localSnapshot) === stableSerialize(remoteSnapshot);
  }

  function mapSimpleExpenses(expenses) {
    if (!Array.isArray(expenses)) return [];
    return expenses.map((expense, index) => ({
      id: expense.id || `cloud-expense-${index + 1}`,
      name: expense.name || expense.item || "未命名支出",
      day: Number(expense.day) || 1,
      category: expense.category || "其他",
      cost: Number(expense.cost ?? expense.amount) || 0,
      currency: expense.currency || "TWD",
      splitCount: Number(expense.splitCount) || 1,
      notes: expense.notes || "",
      payer: expense.payer || ""
    }));
  }

  function normalizeCandidate(cloudTrip, documentRecord) {
    if (!isObject(cloudTrip) || !cloudTrip.id || !cloudTrip.title) {
      throw new TypeError("cloud_trip_metadata_invalid");
    }
    if (!isObject(documentRecord) || !isObject(documentRecord.state)) {
      throw new TypeError("cloud_trip_document_invalid");
    }

    const state = documentRecord.state;
    const completeTrip = isObject(state.trip) ? clone(state.trip) : null;
    const warnings = [];
    let candidate;
    let sourceFormat;

    if (completeTrip?.title) {
      candidate = completeTrip;
      sourceFormat = "voyage-local-storage-v1";
    } else {
      sourceFormat = "cloud-basic-v1";
      warnings.push("雲端文件不是完整旅遊小本本格式；只會建立基本旅程與可辨識的支出。");
      candidate = {
        title: cloudTrip.title,
        location: cloudTrip.destination || "",
        date: cloudTrip.start_date || "",
        dateRange: "",
        duration: 1,
        companion: "",
        travelers: "",
        luggage: "",
        rental: "",
        continent: "Asia",
        rating: 0,
        image: "",
        itinerary: isObject(state.itinerary) ? clone(state.itinerary) : { days: [] },
        alternativeSpots: isObject(state.alternativeSpots)
          ? clone(state.alternativeSpots)
          : { sights: [], restaurants: [] },
        packingList: asArray(state.packingList),
        todoList: asArray(state.todoList),
        wishlist: asArray(state.wishlist),
        guides: asArray(state.guides),
        ledger: asArray(state.ledger).length
          ? asArray(state.ledger)
          : mapSimpleExpenses(state.expenses),
        advances: asArray(state.advances),
        repayInfo: asArray(state.repayInfo),
        diary: isObject(state.diary) ? clone(state.diary) : {}
      };
    }

    candidate.id = `cloud-${cloudTrip.id}`;
    // Explicit cloud clones must be a new logical trip, even though the clone
    // RPC initially copies the source document state verbatim.  The clone's
    // persisted source key is the durable signal; using its cloud id prevents
    // the copied client UUID from linking the two trips across devices.
    const isExplicitCloudClone = String(cloudTrip.source_client_key || "")
      .startsWith("voyage-clone:");
    candidate.clientTripUuid = String(
      isExplicitCloudClone ? cloudTrip.id : (candidate.clientTripUuid || cloudTrip.id)
    ).trim();
    candidate.title = String(candidate.title || cloudTrip.title).trim();
    candidate.location = String(candidate.location || cloudTrip.destination || "").trim();
    candidate.ledger = asArray(candidate.ledger);
    candidate.advances = asArray(candidate.advances);
    candidate.repayInfo = asArray(candidate.repayInfo);
    candidate.packingList = asArray(candidate.packingList);
    candidate.todoList = asArray(candidate.todoList);
    candidate.wishlist = asArray(candidate.wishlist);
    candidate.guides = asArray(candidate.guides);
    candidate._cloud = {
      tripId: cloudTrip.id,
      revision: Number(documentRecord.revision) || 0,
      schemaVersion: Number(documentRecord.schema_version) || 1,
      importedAt: new Date().toISOString(),
      sourceFormat
    };
    candidate._cloud.savedFingerprint = fingerprintTrip(candidate);

    if (!candidate.title) {
      throw new TypeError("cloud_trip_title_required");
    }

    const itineraryDays = Array.isArray(candidate.itinerary?.days)
      ? candidate.itinerary.days.length
      : 0;

    return {
      candidate,
      warnings,
      summary: {
        title: candidate.title,
        location: candidate.location,
        itineraryDays,
        expenses: candidate.ledger.length,
        advances: candidate.advances.length,
        revision: candidate._cloud.revision,
        sourceFormat
      }
    };
  }

  function parseLocalTrips(rawValue) {
    if (!rawValue) return [];
    const parsed = JSON.parse(rawValue);
    if (!Array.isArray(parsed)) {
      throw new TypeError("local_trips_invalid");
    }
    return parsed;
  }

  function hasImportedTrip(trips, cloudTripId) {
    return trips.some((trip) => trip?._cloud?.tripId === cloudTripId);
  }

  function makeBackupKey(now = new Date()) {
    return `voyage_cloud_backup_${now.toISOString().replace(/[:.]/g, "-")}`;
  }

  function listBackupKeys(storage) {
    const keys = [];
    if (typeof storage.key !== "function" || !Number.isSafeInteger(Number(storage.length))) return keys;
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      if (key?.startsWith("voyage_cloud_backup_")) keys.push(key);
    }
    return keys;
  }

  function removeBackupsExcept(storage, keep) {
    for (const key of listBackupKeys(storage)) {
      if (key !== keep) storage.removeItem(key);
    }
  }

  // The undo backup is optional: it must never block sign-in or an import. When storage is full,
  // older backups are removed first; if there is still no room, this import simply has no backup.
  function writeBackup(storage, backupKey, previousRaw) {
    try {
      storage.setItem(backupKey, previousRaw);
      return backupKey;
    } catch (error) {
      removeBackupsExcept(storage, null);
      if (typeof storage.removeItem === "function") storage.removeItem(LATEST_BACKUP_KEY);
      try {
        storage.setItem(backupKey, previousRaw);
        return backupKey;
      } catch (retryError) {
        storage.removeItem(backupKey);
        return null;
      }
    }
  }

  // Writes the new trip list with an optional undo backup. Only the trip list write may throw.
  function writeTripsWithBackup(storage, previousRaw, nextRaw, now) {
    const previousLatestBackupKey = storage.getItem(LATEST_BACKUP_KEY);
    const backupKey = writeBackup(storage, makeBackupKey(now), previousRaw);
    recordBackup(storage, backupKey);
    try {
      storage.setItem("voyage_trips", nextRaw);
    } catch (error) {
      rollbackBackup(storage, backupKey, previousLatestBackupKey);
      // The trips matter more than the undo copy: retry without the new backup, then without old ones.
      if (backupKey) {
        try {
          storage.setItem("voyage_trips", nextRaw);
          return { backupKey: null, previousLatestBackupKey };
        } catch (retryError) {
          // Continue: free the older backups too.
        }
      }
      if (!listBackupKeys(storage).length) throw error;
      removeBackupsExcept(storage, null);
      const pointer = storage.getItem(LATEST_BACKUP_KEY);
      if (pointer && storage.getItem(pointer) === null) storage.removeItem(LATEST_BACKUP_KEY);
      try {
        storage.setItem("voyage_trips", nextRaw);
      } catch (finalError) {
        throw error;
      }
      return { backupKey: null, previousLatestBackupKey: null };
    }
    if (backupKey) removeBackupsExcept(storage, backupKey);
    return { backupKey, previousLatestBackupKey };
  }

  function recordBackup(storage, backupKey) {
    if (!backupKey) return;
    try {
      storage.setItem(LATEST_BACKUP_KEY, backupKey);
    } catch (error) {
      // The pointer is a convenience; getRecoverableImportBackupReceipt can still find the backup.
    }
  }

  function importCandidate(storage, candidate, now = new Date(), archivedUndo = null) {
    if (!storage || typeof storage.getItem !== "function" || typeof storage.setItem !== "function") {
      throw new TypeError("storage_required");
    }
    if (!isObject(candidate) || !candidate?._cloud?.tripId) {
      throw new TypeError("import_candidate_invalid");
    }

    const previousRaw = storage.getItem("voyage_trips") || "[]";
    const trips = parseLocalTrips(previousRaw);
    const linked = trips.filter(trip => trip?._cloud?.tripId === candidate._cloud.tripId);
    if (linked.length > 1) throw new Error("sync_multiple_linked_trips");
    if (linked.length === 1) {
      const local = linked[0];
      const localRevision = Number(local._cloud.revision ?? 0);
      if (!(Number(candidate._cloud.revision) > localRevision)) {
        const error = new Error("cloud_trip_already_imported");
        error.name = "DuplicateCloudTripError";
        throw error;
      }
      return replaceImportedCandidate(storage, candidate, now, {
        id: local.id, revision: localRevision, fingerprint: fingerprintTrip(local)
      }, archivedUndo);
    }
    if (archivedUndo) throw new Error("sync_comparison_changed");

    const importedCandidate = clone(candidate);
    importedCandidate._cloud.savedFingerprint = fingerprintTrip(importedCandidate);
    const { backupKey, previousLatestBackupKey } = writeTripsWithBackup(
      storage, previousRaw, JSON.stringify([importedCandidate, ...trips]), now
    );

    return {
      backupKey,
      previousLatestBackupKey,
      previousRaw,
      importedTripId: candidate.id,
      cloudTripId: candidate._cloud.tripId
    };
  }

  function rollbackBackup(storage, backupKey, previousLatestBackupKey) {
    if (backupKey) storage.removeItem(backupKey);
    if (previousLatestBackupKey && typeof storage.getItem(previousLatestBackupKey) === "string") {
      try {
        storage.setItem(LATEST_BACKUP_KEY, previousLatestBackupKey);
        return;
      } catch (error) {
        // Fall through and clear a pointer that would be stale.
      }
    }
    storage.removeItem(LATEST_BACKUP_KEY);
  }

  function restoreImport(storage, receipt) {
    // A receipt without a stored backup (storage was full) can still undo from the in-memory copy.
    if (!storage || !receipt || (!receipt.backupKey && typeof receipt.previousRaw !== "string")) {
      throw new TypeError("restore_receipt_invalid");
    }
    const previousRaw = typeof receipt.previousRaw === "string"
      ? receipt.previousRaw
      : storage.getItem(receipt.backupKey);
    if (typeof previousRaw !== "string") {
      throw new TypeError("backup_not_found");
    }
    const saved = JSON.parse(previousRaw);
    if (saved?.type === "trip-replacement") {
      const trips = parseLocalTrips(storage.getItem("voyage_trips") || "[]");
      const index = trips.findIndex(trip => trip.id === saved.trip.id && trip?._cloud?.tripId === saved.trip._cloud.tripId);
      if (index < 0 || Number(trips[index]._cloud.revision) !== saved.appliedRevision ||
          fingerprintTrip(trips[index]) !== saved.appliedFingerprint) throw new Error("sync_undo_changed");
      trips[index] = saved.trip;
      storage.setItem("voyage_trips", JSON.stringify(trips));
    } else {
      storage.setItem("voyage_trips", previousRaw);
    }
    if (receipt.backupKey && storage.getItem(LATEST_BACKUP_KEY) === receipt.backupKey) {
      if (
        receipt.previousLatestBackupKey
        && typeof storage.getItem(receipt.previousLatestBackupKey) === "string"
      ) {
        storage.setItem(LATEST_BACKUP_KEY, receipt.previousLatestBackupKey);
      } else {
        storage.removeItem(LATEST_BACKUP_KEY);
      }
    }
    return true;
  }

  function replaceImportedCandidate(storage, candidate, now = new Date(), comparison = null, archivedUndo = null) {
    if (!storage || typeof storage.getItem !== "function" || typeof storage.setItem !== "function") {
      throw new TypeError("storage_required");
    }
    if (!isObject(candidate) || !candidate?._cloud?.tripId) {
      throw new TypeError("import_candidate_invalid");
    }

    const previousRaw = storage.getItem("voyage_trips") || "[]";
    const trips = parseLocalTrips(previousRaw);
    const index = trips.findIndex((trip) => trip?._cloud?.tripId === candidate._cloud.tripId);
    if (index < 0) throw new TypeError("imported_cloud_trip_not_found");
    if (comparison && trips.filter(trip => trip?._cloud?.tripId === candidate._cloud.tripId).length !== 1) {
      throw new Error("sync_multiple_linked_trips");
    }
    if (comparison && (
      trips[index].id !== comparison.id
      || Number(trips[index]._cloud.revision ?? 0) !== comparison.revision
      || fingerprintTrip(trips[index]) !== comparison.fingerprint
      || Number(candidate._cloud.revision) <= comparison.revision
    )) throw new Error("sync_comparison_changed");

    const original = trips[index];
    const replacement = clone(candidate);
    replacement.id = trips[index].id;
    replacement.clientTripUuid = trips[index].clientTripUuid
      || replacement.clientTripUuid
      || candidate._cloud.tripId;
    replacement._cloud.savedFingerprint = fingerprintTrip(replacement);
    trips[index] = replacement;

    let backupKey, previousLatestBackupKey;
    let undoRaw = previousRaw;
    if (comparison?.clean) {
      if (getCloudTripState(original) !== "current" && !hasEquivalentCloudContent(original, replacement)) {
        throw new Error("sync_comparison_changed");
      }
      storage.setItem("voyage_trips", JSON.stringify(trips));
    } else if (comparison) {
      // An explicit replacement of someone's edits requires a durable undo first.
      previousLatestBackupKey = storage.getItem(LATEST_BACKUP_KEY);
      backupKey = makeBackupKey(now) + "-trip";
      undoRaw = JSON.stringify({type:"trip-replacement",trip:original,
        appliedRevision:Number(replacement._cloud.revision),appliedFingerprint:fingerprintTrip(replacement)});
      if (archivedUndo) {
        if (archivedUndo !== undoRaw) throw new Error("sync_comparison_changed");
        try {
          storage.setItem("voyage_trips", JSON.stringify(trips));
        } catch (error) {
          if (error.name === "QuotaExceededError") error.syncStage = "save";
          throw error;
        }
        return {previousRaw:undoRaw, updatedExisting:true, importedTripId:replacement.id,
          cloudTripId:replacement._cloud.tripId};
      }
      try {
        storage.setItem(backupKey, undoRaw);
      } catch (error) {
        if (error.name !== "QuotaExceededError") throw error;
        removeBackupsExcept(storage, null);
        storage.removeItem(LATEST_BACKUP_KEY);
        try {
          storage.setItem(backupKey, undoRaw);
        } catch (retryError) {
          if (retryError.name === "QuotaExceededError") {
            retryError.syncStage = "backup";
            retryError.undoRaw = undoRaw;
          }
          throw retryError;
        }
      }
      try {
        const nextRaw = JSON.stringify(trips);
        try {
          storage.setItem("voyage_trips", nextRaw);
        } catch (error) {
          if (error.name !== "QuotaExceededError") throw error;
          removeBackupsExcept(storage, backupKey);
          storage.removeItem(LATEST_BACKUP_KEY);
          try {
            storage.setItem("voyage_trips", nextRaw);
          } catch (retryError) {
            if (retryError.name === "QuotaExceededError") {
              retryError.syncStage = "save";
              retryError.undoRaw = undoRaw;
            }
            throw retryError;
          }
        }
        recordBackup(storage, backupKey);
      } catch (error) {
        rollbackBackup(storage, backupKey, previousLatestBackupKey);
        throw error;
      }
    } else {
      ({ backupKey, previousLatestBackupKey } = writeTripsWithBackup(
        storage, previousRaw, JSON.stringify(trips), now
      ));
    }

    return {
      backupKey,
      previousLatestBackupKey,
      previousRaw: undoRaw,
      updatedExisting: Boolean(comparison),
      importedTripId: replacement.id,
      cloudTripId: replacement._cloud.tripId
    };
  }

  function replacementArchive(mode, access) {
    return new Promise((resolve, reject) => {
      const request = globalThis.indexedDB.open("voyage_sync_undo_v1", 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore("drafts", {autoIncrement:true}).createIndex("scope","scope");
      };
      request.onerror = () => reject(request.error);
      request.onblocked = () => reject(new Error("sync_backup_unavailable"));
      request.onsuccess = () => {
        const db = request.result;
        const transaction = db.transaction("drafts", mode);
        const operation = access(transaction.objectStore("drafts"));
        transaction.oncomplete = () => {db.close(); resolve(operation.result);};
        transaction.onabort = () => {db.close(); reject(transaction.error);};
      };
    });
  }

  async function withDurableReplacement(storage, scope, update) {
    const activeScope = () => storage.getItem("voyage_local_active_scope_v1");
    if (!scope || activeScope() !== scope) throw new Error("sync_account_changed");
    try {
      return update(null);
    } catch (error) {
      if (error.name !== "QuotaExceededError" || !error.undoRaw) throw error;
      try {
        await replacementArchive("readwrite", store => store.add({scope, raw:error.undoRaw}));
      } catch (cause) {
        throw new Error("sync_backup_unavailable", {cause});
      }
      if (activeScope() !== scope) throw new Error("sync_account_changed");
      return update(error.undoRaw);
    }
  }

  function matchesReplacement(snapshot, trips) {
    const current = trips.find(trip => trip.id === snapshot.trip.id && trip?._cloud?.tripId === snapshot.trip._cloud.tripId);
    return current && Number(current._cloud.revision) === snapshot.appliedRevision &&
      fingerprintTrip(current) === snapshot.appliedFingerprint;
  }

  async function findArchivedReplacement(storage, scope) {
    if (!scope) return null;
    try {
      const entries = await replacementArchive("readonly", store => store.index("scope").getAll(scope));
      if (storage.getItem("voyage_local_active_scope_v1") !== scope) return null;
      const trips = parseLocalTrips(storage.getItem("voyage_trips") || "[]");
      const entry = entries.reverse().find(entry => matchesReplacement(JSON.parse(entry.raw),trips));
      return entry ? {previousRaw:entry.raw} : null;
    } catch {
      return null;
    }
  }

  function getLatestBackupReceipt(storage) {
    if (!storage || typeof storage.getItem !== "function") return null;
    const backupKey = storage.getItem(LATEST_BACKUP_KEY);
    if (!backupKey || typeof storage.getItem(backupKey) !== "string") return null;
    return { backupKey };
  }

  function getRecoverableImportBackupReceipt(storage) {
    if (
      !storage
      || typeof storage.getItem !== "function"
      || typeof storage.key !== "function"
      || !Number.isSafeInteger(Number(storage.length))
    ) {
      return null;
    }
    let currentTrips;
    try {
      currentTrips = parseLocalTrips(storage.getItem("voyage_trips") || "[]");
    } catch (error) {
      return null;
    }
    const currentCloudIds = new Set(
      currentTrips.map((trip) => trip?._cloud?.tripId).filter(Boolean)
    );
    if (currentCloudIds.size === 0) return null;

    const candidates = [];
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      if (!key?.startsWith("voyage_cloud_backup_")) continue;
      try {
        const saved = JSON.parse(storage.getItem(key));
        if (saved?.type === "trip-replacement") {
          if (matchesReplacement(saved, currentTrips)) candidates.push(key);
          continue;
        }
        const backupTrips = parseLocalTrips(storage.getItem(key));
        const backupCloudIds = new Set(
          backupTrips.map((trip) => trip?._cloud?.tripId).filter(Boolean)
        );
        const isStrictSubset = backupCloudIds.size < currentCloudIds.size
          && [...backupCloudIds].every((id) => currentCloudIds.has(id));
        if (isStrictSubset) candidates.push(key);
      } catch (error) {
        // Ignore malformed or unrelated backup records.
      }
    }
    candidates.sort().reverse();
    return candidates[0] ? { backupKey: candidates[0] } : null;
  }

  function prepareCloudSave(storage, cloudTripId) {
    if (!storage || typeof storage.getItem !== "function") {
      throw new TypeError("storage_required");
    }
    if (!cloudTripId) {
      throw new TypeError("cloud_trip_id_required");
    }
    const trips = parseLocalTrips(storage.getItem("voyage_trips") || "[]");
    const localTrip = trips.find((trip) => trip?._cloud?.tripId === cloudTripId);
    if (!localTrip) {
      throw new TypeError("imported_cloud_trip_not_found");
    }
    const expectedRevision = Number(localTrip._cloud.revision);
    if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0) {
      throw new TypeError("cloud_revision_invalid");
    }

    const cloudTrip = clone(localTrip);
    delete cloudTrip._cloud;
    return {
      tripId: cloudTripId,
      expectedRevision,
      schemaVersion: Number(localTrip._cloud.schemaVersion) || 1,
      state: {
        source: "voyage-local-storage-v1",
        savedAt: new Date().toISOString(),
        trip: cloudTrip
      }
    };
  }

  function prepareLocalTripPromotion(storage, localTripId) {
    if (!storage || typeof storage.getItem !== "function") {
      throw new TypeError("storage_required");
    }
    if (!localTripId) {
      throw new TypeError("local_trip_id_required");
    }
    const trips = parseLocalTrips(storage.getItem("voyage_trips") || "[]");
    const localTrip = trips.find((trip) => trip?.id === localTripId);
    if (!localTrip) {
      throw new TypeError("local_trip_not_found");
    }
    if (localTrip._cloud?.tripId) {
      throw new TypeError("local_trip_already_promoted");
    }
    if (localTrip.sample === true || String(localTrip.id || "").startsWith("sample-")) {
      throw new TypeError("sample_trip_not_promotable");
    }
    if (!String(localTrip.title || "").trim()) {
      throw new TypeError("local_trip_title_required");
    }
    const hadClientTripUuid = Boolean(requireIdentityApi().getClientTripUuid(localTrip));
    const clientTripUuid = requireIdentityApi().ensureClientTripUuid(localTrip);
    if (!hadClientTripUuid) {
      storage.setItem("voyage_trips", JSON.stringify(trips));
    }
    const cloudTrip = clone(localTrip);
    delete cloudTrip._cloud;
    const isoDate = (value) =>
      typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/u.test(value.trim())
        ? value.trim()
        : null;
    return {
      sourceKey: requireIdentityApi().promotionSourceKey(localTrip),
      clientTripUuid,
      title: String(localTrip.title).trim(),
      destination: String(localTrip.location || "").trim() || null,
      startDate: isoDate(localTrip.date),
      endDate: isoDate(localTrip.endDate),
      baseCurrency: "TWD",
      schemaVersion: 1,
      state: {
        source: "voyage-local-storage-v1",
        promotedAt: new Date().toISOString(),
        trip: cloudTrip
      }
    };
  }

  function commitLocalTripPromotion(
    storage,
    localTripId,
    cloudTripId,
    revision,
    schemaVersion = 1,
    now = new Date()
  ) {
    if (!storage || typeof storage.getItem !== "function" || typeof storage.setItem !== "function") {
      throw new TypeError("storage_required");
    }
    if (!localTripId || !cloudTripId) {
      throw new TypeError("promotion_ids_required");
    }
    if (!Number.isSafeInteger(Number(revision)) || Number(revision) < 0) {
      throw new TypeError("promotion_revision_invalid");
    }
    const previousRaw = storage.getItem("voyage_trips") || "[]";
    const trips = parseLocalTrips(previousRaw);
    const index = trips.findIndex((trip) => trip?.id === localTripId);
    if (index < 0) {
      throw new TypeError("local_trip_not_found");
    }
    if (trips[index]._cloud?.tripId && trips[index]._cloud.tripId !== cloudTripId) {
      throw new TypeError("local_trip_cloud_conflict");
    }

    const promotedTrip = clone(trips[index]);
    requireIdentityApi().ensureClientTripUuid(promotedTrip);
    promotedTrip._cloud = {
      tripId: cloudTripId,
      revision: Number(revision),
      schemaVersion: Number(schemaVersion) || 1,
      importedAt: now.toISOString(),
      lastSavedAt: now.toISOString(),
      sourceFormat: "voyage-local-storage-v1"
    };
    promotedTrip._cloud.savedFingerprint = fingerprintTrip(promotedTrip);
    trips[index] = promotedTrip;

    const { backupKey } = writeTripsWithBackup(storage, previousRaw, JSON.stringify(trips), now);
    return {
      backupKey,
      localTripId,
      cloudTripId,
      promotedTrip: clone(promotedTrip)
    };
  }

  function commitSavedRevision(storage, cloudTripId, revision, savedAt = new Date()) {
    if (!storage || typeof storage.getItem !== "function" || typeof storage.setItem !== "function") {
      throw new TypeError("storage_required");
    }
    if (!Number.isSafeInteger(Number(revision)) || Number(revision) < 0) {
      throw new TypeError("saved_revision_invalid");
    }

    const trips = parseLocalTrips(storage.getItem("voyage_trips") || "[]");
    const index = trips.findIndex((trip) => trip?._cloud?.tripId === cloudTripId);
    if (index < 0) {
      throw new TypeError("imported_cloud_trip_not_found");
    }
    trips[index] = clone(trips[index]);
    trips[index]._cloud.revision = Number(revision);
    trips[index]._cloud.lastSavedAt = savedAt.toISOString();
    trips[index]._cloud.savedFingerprint = fingerprintTrip(trips[index]);
    storage.setItem("voyage_trips", JSON.stringify(trips));
    return clone(trips[index]);
  }

  function assertStorageWritable(storage) {
    const key = "voyage_cloud_write_probe";
    storage.setItem(key, "1");
    storage.removeItem(key);
    return true;
  }

  function compareTripStates(localTrip, remoteCandidate) {
    if (!isObject(localTrip) || !isObject(remoteCandidate)) {
      throw new TypeError("trip_objects_required_for_comparison");
    }

    const localRev = Number(localTrip._cloud?.revision) || 0;
    const remoteRev = Number(remoteCandidate._cloud?.revision) || 0;

    const localItineraryCount = Array.isArray(localTrip.itinerary?.days)
      ? localTrip.itinerary.days.reduce((acc, d) => acc + (d.items?.length || 0), 0)
      : 0;
    const remoteItineraryCount = Array.isArray(remoteCandidate.itinerary?.days)
      ? remoteCandidate.itinerary.days.reduce((acc, d) => acc + (d.items?.length || 0), 0)
      : 0;

    const localLedger = asArray(localTrip.ledger);
    const remoteLedger = asArray(remoteCandidate.ledger);
    const localLedgerCount = localLedger.length;
    const remoteLedgerCount = remoteLedger.length;

    const localLedgerTotal = localLedger.reduce((sum, i) => sum + (Number(i.cost) || 0), 0);
    const remoteLedgerTotal = remoteLedger.reduce((sum, i) => sum + (Number(i.cost) || 0), 0);

    const localAdvances = asArray(localTrip.advances);
    const remoteAdvances = asArray(remoteCandidate.advances);
    const localAdvancesCount = localAdvances.length;
    const remoteAdvancesCount = remoteAdvances.length;

    const localRepayments = asArray(localTrip.repayInfo);
    const remoteRepayments = asArray(remoteCandidate.repayInfo);
    const localRepaymentsCount = localRepayments.length;
    const remoteRepaymentsCount = remoteRepayments.length;

    const localPacking = {
      packingList: asArray(localTrip.packingList),
      todoList: asArray(localTrip.todoList)
    };
    const remotePacking = {
      packingList: asArray(remoteCandidate.packingList),
      todoList: asArray(remoteCandidate.todoList)
    };
    const localPackingCount = localPacking.packingList.length + localPacking.todoList.length;
    const remotePackingCount = remotePacking.packingList.length + remotePacking.todoList.length;

    const localHasDiary = Boolean(localTrip.diary?.content || localTrip.diary?.cost);
    const remoteHasDiary = Boolean(remoteCandidate.diary?.content || remoteCandidate.diary?.cost);
    const localGuides = asArray(localTrip.guides);
    const remoteGuides = asArray(remoteCandidate.guides);
    const localBasicInfo = {
      title: localTrip.title,
      location: localTrip.location,
      date: localTrip.date,
      dateRange: localTrip.dateRange,
      duration: localTrip.duration,
      companion: localTrip.companion,
      travelers: localTrip.travelers,
      luggage: localTrip.luggage,
      rental: localTrip.rental,
      hotel: localTrip.hotel,
      continent: localTrip.continent
    };
    const remoteBasicInfo = {
      title: remoteCandidate.title,
      location: remoteCandidate.location,
      date: remoteCandidate.date,
      dateRange: remoteCandidate.dateRange,
      duration: remoteCandidate.duration,
      companion: remoteCandidate.companion,
      travelers: remoteCandidate.travelers,
      luggage: remoteCandidate.luggage,
      rental: remoteCandidate.rental,
      hotel: remoteCandidate.hotel,
      continent: remoteCandidate.continent
    };
    const localNotes = {
      notes: localTrip.notes,
      quickNotes: localTrip.quickNotes,
      wishlist: asArray(localTrip.wishlist),
      alternativeSpots: localTrip.alternativeSpots || {}
    };
    const remoteNotes = {
      notes: remoteCandidate.notes,
      quickNotes: remoteCandidate.quickNotes,
      wishlist: asArray(remoteCandidate.wishlist),
      alternativeSpots: remoteCandidate.alternativeSpots || {}
    };

    return {
      revisions: {
        local: localRev,
        remote: remoteRev
      },
      sections: [
        {
          key: "basicInfo",
          label: "基本資料",
          local: `${localTrip.title || "未命名"} (${localTrip.location || "未設定地點"})`,
          remote: `${remoteCandidate.title || "未命名"} (${remoteCandidate.location || "未設定地點"})`,
          hasDiff: sectionChanged(localBasicInfo, remoteBasicInfo)
        },
        {
          key: "itinerary",
          label: "詳細行程",
          local: `${localTrip.itinerary?.days?.length || 0} 天 (${localItineraryCount} 個項目)`,
          remote: `${remoteCandidate.itinerary?.days?.length || 0} 天 (${remoteItineraryCount} 個項目)`,
          hasDiff: sectionChanged(localTrip.itinerary || {}, remoteCandidate.itinerary || {})
        },
        {
          key: "ledger",
          label: "帳單費用",
          local: `${localLedgerCount} 筆 (總額 NT$ ${localLedgerTotal.toLocaleString()})`,
          remote: `${remoteLedgerCount} 筆 (總額 NT$ ${remoteLedgerTotal.toLocaleString()})`,
          hasDiff: sectionChanged(localLedger, remoteLedger)
        },
        {
          key: "advances",
          label: "代墊款項",
          local: `${localAdvancesCount} 筆代墊`,
          remote: `${remoteAdvancesCount} 筆代墊`,
          hasDiff: sectionChanged(localAdvances, remoteAdvances)
        },
        {
          key: "repayments",
          label: "還款資訊",
          local: `${localRepaymentsCount} 筆還款`,
          remote: `${remoteRepaymentsCount} 筆還款`,
          hasDiff: sectionChanged(localRepayments, remoteRepayments)
        },
        {
          key: "packing",
          label: "打包與待辦",
          local: `${localPackingCount} 個項目`,
          remote: `${remotePackingCount} 個項目`,
          hasDiff: sectionChanged(localPacking, remotePacking)
        },
        {
          key: "notes",
          label: "備註與收藏",
          local: `${localNotes.wishlist.length} 個願望項目`,
          remote: `${remoteNotes.wishlist.length} 個願望項目`,
          hasDiff: sectionChanged(localNotes, remoteNotes)
        },
        {
          key: "guides",
          label: "旅行攻略庫",
          local: `${localGuides.length} 則攻略`,
          remote: `${remoteGuides.length} 則攻略`,
          hasDiff: sectionChanged(localGuides, remoteGuides)
        },
        {
          key: "diary",
          label: "筆記與日記",
          local: localHasDiary ? "已撰寫內容" : "無內容",
          remote: remoteHasDiary ? "已撰寫內容" : "無內容",
          hasDiff: sectionChanged(localTrip.diary || {}, remoteCandidate.diary || {})
        }
      ]
    };
  }

  function importRemoteAsCopy(storage, remoteCandidate, now = new Date()) {
    if (!storage || typeof storage.getItem !== "function" || typeof storage.setItem !== "function") {
      throw new TypeError("storage_required");
    }
    if (!isObject(remoteCandidate) || !remoteCandidate._cloud?.tripId) {
      throw new TypeError("import_candidate_invalid");
    }
    const copyCandidate = clone(remoteCandidate);
    copyCandidate.id = `local-copy-${now.getTime()}`;
    copyCandidate.clientTripUuid = requireIdentityApi().createClientTripUuid();
    copyCandidate.title = `${copyCandidate.title} (雲端 rev ${copyCandidate._cloud.revision} 副本)`;
    delete copyCandidate._cloud;

    const previousRaw = storage.getItem("voyage_trips") || "[]";
    const trips = parseLocalTrips(previousRaw);

    const { backupKey } = writeTripsWithBackup(
      storage, previousRaw, JSON.stringify([copyCandidate, ...trips]), now
    );

    return {
      backupKey,
      copyTripId: copyCandidate.id,
      copyTitle: copyCandidate.title
    };
  }

  function hydrateCloudCandidates(storage, remoteCandidates, queuedDrafts = [], now = new Date()) {
    if (!storage || typeof storage.getItem !== "function" || typeof storage.setItem !== "function") {
      throw new TypeError("storage_required");
    }
    const candidates = Array.isArray(remoteCandidates) ? remoteCandidates : [];
    const drafts = Array.isArray(queuedDrafts) ? queuedDrafts : [];
    const previousRaw = storage.getItem("voyage_trips") || "[]";
    const trips = parseLocalTrips(previousRaw);
    const cloudRevisions = Object.fromEntries(
      candidates
        .filter(candidate => candidate?._cloud?.tripId)
        .map(candidate => [candidate._cloud.tripId, Number(candidate._cloud.revision) || 0])
    );
    const diagnostics = requireIdentityApi().diagnoseDuplicateCloudTrips(trips, {
      cloudRevisions,
      queuedDrafts: drafts,
      fingerprint: fingerprintTrip
    });
    const duplicateIds = new Set(diagnostics.map(item => item.cloudTripId));
    const queuedIds = new Set(drafts.map(draft => draft?.tripId).filter(Boolean));
    const results = [];
    const additions = [];
    let changed = false;

    for (const remoteCandidate of candidates) {
      const cloudTripId = remoteCandidate?._cloud?.tripId;
      if (!cloudTripId) continue;
      if (duplicateIds.has(cloudTripId)) {
        results.push({ cloudTripId, action: "duplicate_conflict" });
        continue;
      }

      const localIndex = trips.findIndex(
        trip => requireIdentityApi().getCloudTripId(trip) === cloudTripId
      );
      if (localIndex < 0) {
        const addition = clone(remoteCandidate);
        requireIdentityApi().ensureClientTripUuid(addition);
        additions.push(addition);
        changed = true;
        results.push({ cloudTripId, action: "hydrated" });
        continue;
      }

      const localTrip = trips[localIndex];
      if (!requireIdentityApi().getClientTripUuid(localTrip)) {
        requireIdentityApi().ensureClientTripUuid(localTrip);
        changed = true;
      }
      if (queuedIds.has(cloudTripId)) {
        results.push({ cloudTripId, action: "draft_blocked" });
        continue;
      }

      const localRevision = Number(localTrip?._cloud?.revision) || 0;
      const remoteRevision = Number(remoteCandidate?._cloud?.revision) || 0;
      const equivalent = hasEquivalentCloudContent(localTrip, remoteCandidate);
      if (remoteRevision >= localRevision && equivalent) {
        const currentFingerprint = fingerprintTrip(localTrip);
        if (localRevision !== remoteRevision || localTrip._cloud.savedFingerprint !== currentFingerprint) {
          localTrip._cloud.revision = remoteRevision;
          localTrip._cloud.savedFingerprint = currentFingerprint;
          changed = true;
        }
        results.push({ cloudTripId, action: "reused" });
        continue;
      }

      if (remoteRevision > localRevision && getCloudTripState(localTrip) === "current") {
        const replacement = clone(remoteCandidate);
        replacement.id = localTrip.id;
        replacement.clientTripUuid = localTrip.clientTripUuid
          || replacement.clientTripUuid
          || cloudTripId;
        replacement._cloud.savedFingerprint = fingerprintTrip(replacement);
        trips[localIndex] = replacement;
        changed = true;
        results.push({ cloudTripId, action: "refreshed" });
        continue;
      }

      results.push({ cloudTripId, action: "conflict" });
    }

    if (!changed) {
      return { changed: false, diagnostics, results, receipt: null };
    }

    const { backupKey, previousLatestBackupKey } = writeTripsWithBackup(
      storage, previousRaw, JSON.stringify([...additions, ...trips]), now
    );

    return {
      changed: true,
      diagnostics,
      results,
      receipt: {
        backupKey,
        previousLatestBackupKey,
        previousRaw,
        cloudTripIds: results
          .filter(result => result.action === "hydrated" || result.action === "refreshed")
          .map(result => result.cloudTripId)
      }
    };
  }

  return {
    normalizeCandidate,
    parseLocalTrips,
    fingerprintTrip,
    getCloudTripState,
    classifyRemoteUpdate,
    hasEquivalentCloudContent,
    hasImportedTrip,
    makeBackupKey,
    importCandidate,
    restoreImport,
    replaceImportedCandidate,
    withDurableReplacement,
    findArchivedReplacement,
    getLatestBackupReceipt,
    getRecoverableImportBackupReceipt,
    prepareCloudSave,
    prepareLocalTripPromotion,
    commitLocalTripPromotion,
    commitSavedRevision,
    assertStorageWritable,
    compareTripStates,
    importRemoteAsCopy,
    hydrateCloudCandidates
  };
});
