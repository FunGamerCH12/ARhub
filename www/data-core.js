/* Orbit Data Core
 * Stable synchronous storage contract over the existing localStorage keys.
 * The public API is deliberately small so the physical storage engine can
 * change later without changing feature modules.
 */
(function (root, factory) {
  const exported = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = exported;
  } else {
    try {
      if (root && root.localStorage) {
        const core = exported.create(root.localStorage);
        core.recoverPendingRestore();
        core.metadata();
        root.OrbitDataCore = core;
      }
    } catch (error) {
      console.error("Orbit Data Core tidak dapat diinisialisasi.", error);
    }
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const PREFIX = "schoolhub.";
  const JOURNAL_KEY = "orbit.core.restoreJournal";
  const META_KEY = "orbit.core.meta";
  const FORMAT_VERSION = 1;
  const SCHEMA_VERSION = 1;
  const MAX_KEYS = 100;
  const MAX_VALUE_CHARS = 2 * 1024 * 1024;
  const MAX_TOTAL_BYTES = 5 * 1024 * 1024;

  function create(storage) {
    if (!storage) throw new Error("Orbit Data Core membutuhkan storage adapter.");
    let ready = true;

    function listKeys() {
      const keys = [];
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        if (typeof key === "string" && key.startsWith(PREFIX)) keys.push(key);
      }
      return keys;
    }

    function snapshot() {
      if (!ready) throw new Error("Orbit Data Core menahan akses karena pemulihan belum selesai.");
      const data = Object.create(null);
      for (const key of listKeys()) data[key] = storage.getItem(key);
      return data;
    }

    function validate(data, allowEmpty = false) {
      if (!data || typeof data !== "object" || Array.isArray(data)) return null;
      const keys = Object.keys(data);
      if ((!keys.length && !allowEmpty) || keys.length > MAX_KEYS) return null;

      const entries = [];
      let totalBytes = 0;
      for (const key of keys) {
        const value = data[key];
        if (!/^schoolhub\.[a-zA-Z0-9._-]{1,100}$/.test(key)) return null;
        if (typeof value !== "string" || value.length > MAX_VALUE_CHARS) return null;
        try { JSON.parse(value); } catch { return null; }
        totalBytes += (key.length + value.length) * 2;
        if (totalBytes > MAX_TOTAL_BYTES) return null;
        entries.push([key, value]);
      }
      return entries;
    }

    function replace(entries) {
      for (const key of listKeys()) storage.removeItem(key);
      for (const [key, value] of entries) storage.setItem(key, value);
    }

    function recoverPendingRestore() {
      let journal;
      try {
        const raw = storage.getItem(JOURNAL_KEY);
        if (!raw) { ready = true; return true; }
        journal = JSON.parse(raw);
      } catch (error) {
        ready = false;
        console.error("Jurnal pemulihan Orbit tidak dapat dibaca; akses data ditahan.", error);
        return false;
      }

      if (!journal || journal.version !== FORMAT_VERSION || !["apply", "done"].includes(journal.state)) {
        ready = false;
        console.error("Jurnal pemulihan Orbit tidak dikenali; akses data ditahan.");
        return false;
      }
      if (journal.state === "done") {
        try { storage.removeItem(JOURNAL_KEY); ready = true; return true; }
        catch (error) { ready = false; return false; }
      }

      const previous = validate(journal.before, true);
      if (!previous) {
        ready = false;
        console.error("Snapshot pemulihan Orbit tidak valid; akses data ditahan.");
        return false;
      }
      try {
        replace(previous);
        storage.removeItem(JOURNAL_KEY);
        ready = true;
        return true;
      } catch (error) {
        ready = false;
        console.error("Pemulihan otomatis Orbit belum berhasil; jurnal dipertahankan.", error);
        return false;
      }
    }

    function restoreSnapshot(data) {
      if (!ready) return { ok: false, reason: "recovery-required" };
      const entries = validate(data);
      if (!entries) return { ok: false, reason: "invalid" };

      const before = snapshot();
      const previousEntries = validate(before, true);
      if (!previousEntries) return { ok: false, reason: "current-data-invalid" };

      const journal = { version: FORMAT_VERSION, state: "apply", before };
      const journalText = JSON.stringify(journal);
      if (journalText.length * 2 > MAX_TOTAL_BYTES) return { ok: false, reason: "journal-too-large" };

      try {
        // Persist rollback data before touching any user record.
        storage.setItem(JOURNAL_KEY, journalText);
      } catch (error) {
        return { ok: false, reason: "journal-write-failed", error };
      }

      try {
        replace(entries);
        storage.setItem(JOURNAL_KEY, JSON.stringify({ ...journal, state: "done" }));
        // Cleanup is not part of the commit: a leftover "done" journal is safe
        // and will be removed on the next launch.
        try { storage.removeItem(JOURNAL_KEY); }
        catch (cleanupError) { console.warn("Jurnal selesai belum bisa dibersihkan.", cleanupError); }
        return { ok: true };
      } catch (error) {
        try {
          replace(previousEntries);
          storage.removeItem(JOURNAL_KEY);
        } catch (rollbackError) {
          // Keep the prepared journal so the next app start can retry recovery.
          console.error("Rollback Orbit gagal; jurnal pemulihan tetap disimpan.", rollbackError);
        }
        return { ok: false, reason: "restore-failed", error };
      }
    }

    function read(key, fallback) {
      if (!ready || typeof key !== "string" || !key.startsWith(PREFIX)) return fallback;
      try {
        const raw = storage.getItem(key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch (error) {
        console.warn("Orbit Data Core gagal membaca:", key, error);
        return fallback;
      }
    }

    function write(key, value) {
      if (!ready || typeof key !== "string" || !/^schoolhub\.[a-zA-Z0-9._-]{1,100}$/.test(key)) return false;
      let raw;
      try {
        raw = JSON.stringify(value);
        if (typeof raw !== "string" || raw.length > MAX_VALUE_CHARS) return false;
        JSON.parse(raw);
        storage.setItem(key, raw);
        return true;
      } catch (error) {
        console.warn("Orbit Data Core gagal menyimpan:", key, error);
        return false;
      }
    }

    function remove(key) {
      if (!ready || typeof key !== "string" || !/^schoolhub\.[a-zA-Z0-9._-]{1,100}$/.test(key)) return false;
      try { storage.removeItem(key); return true; }
      catch (error) {
        console.warn("Orbit Data Core gagal menghapus:", key, error);
        return false;
      }
    }

    function isReady() { return ready; }

    function metadata() {
      if (!ready) return { formatVersion: FORMAT_VERSION, schemaVersion: SCHEMA_VERSION, unavailable: true };
      try {
        const current = JSON.parse(storage.getItem(META_KEY) || "null");
        if (current && current.formatVersion === FORMAT_VERSION && current.schemaVersion === SCHEMA_VERSION) return current;
        const next = {
          formatVersion: FORMAT_VERSION,
          schemaVersion: SCHEMA_VERSION,
          createdAt: current && current.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        storage.setItem(META_KEY, JSON.stringify(next));
        return next;
      } catch (error) {
        // Metadata is advisory; never block access to existing user data.
        return { formatVersion: FORMAT_VERSION, schemaVersion: SCHEMA_VERSION, unavailable: true };
      }
    }

    return Object.freeze({
      formatVersion: FORMAT_VERSION,
      schemaVersion: SCHEMA_VERSION,
      read,
      write,
      remove,
      snapshot,
      validate,
      restoreSnapshot,
      recoverPendingRestore,
      metadata,
      isReady
    });
  }

  return { create, PREFIX, JOURNAL_KEY, META_KEY, FORMAT_VERSION, SCHEMA_VERSION };
});
