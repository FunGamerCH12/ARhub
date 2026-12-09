/* Orbit Unified Memory — local, typed relationships between stable records.
 * This module stores only relationship metadata. Source records remain owned by
 * their feature modules and are never rewritten here.
 */
(function (root, factory) {
  const exported = factory();
  if (typeof module === "object" && module.exports) module.exports = exported;
  else if (root) root.OrbitMemory = exported;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const KEY = "schoolhub.memoryLinks";
  const MAX_LINKS = 2000;
  const KINDS = Object.freeze(["related", "depends-on", "supports", "part-of", "follow-up"]);
  const isObject = value => value !== null && typeof value === "object" && !Array.isArray(value);
  const cleanText = value => typeof value === "string" ? value : "";

  function create(adapter) {
    if (!adapter || typeof adapter.read !== "function" || typeof adapter.write !== "function") {
      throw new TypeError("Orbit Memory membutuhkan adapter baca/tulis.");
    }

    function readRaw() {
      return adapter.read(KEY, []);
    }

    function inspect(records) {
      const available = new Map((Array.isArray(records) ? records : [])
        .filter(record => record && record.stable === true && typeof record.ref === "string")
        .map(record => [record.ref, record]));
      const seen = new Set();
      const links = [];
      const issues = [];
      const stored = readRaw();
      if (!Array.isArray(stored)) return { links, issues: [{ index: null, code: "invalid-store" }] };
      for (let index = 0; index < stored.length; index += 1) {
        const item = stored[index];
        if (!isObject(item) || typeof item.id !== "string" || !item.id ||
            typeof item.from !== "string" || typeof item.to !== "string" ||
            item.from === item.to || !KINDS.includes(item.kind) ||
            typeof item.createdAt !== "string" || Number.isNaN(Date.parse(item.createdAt))) {
          issues.push({ index, code: "invalid-link" });
          continue;
        }
        if (seen.has(item.id)) { issues.push({ index, code: "duplicate-link-id" }); continue; }
        seen.add(item.id);
        const from = available.get(item.from), to = available.get(item.to);
        links.push({
          id: item.id, from: item.from, to: item.to, kind: item.kind,
          createdAt: item.createdAt,
          updatedAt: typeof item.updatedAt === "string" ? item.updatedAt : null,
          fromRecord: from || null, toRecord: to || null,
          dangling: !from || !to
        });
      }
      return { links, issues };
    }

    function persist(links) {
      if (links.length > MAX_LINKS) return { ok: false, reason: "limit" };
      return adapter.write(KEY, links) ? { ok: true } : { ok: false, reason: "storage" };
    }

    function add(from, to, kind, records) {
      if (typeof from !== "string" || typeof to !== "string" || from === to || !KINDS.includes(kind)) {
        return { ok: false, reason: "invalid" };
      }
      const stable = new Set((Array.isArray(records) ? records : [])
        .filter(record => record && record.stable === true).map(record => record.ref));
      if (!stable.has(from) || !stable.has(to)) return { ok: false, reason: "unstable-or-missing-record" };
      const current = readRaw();
      if (!Array.isArray(current)) return { ok: false, reason: "invalid-store" };
      if (current.length >= MAX_LINKS) return { ok: false, reason: "limit" };
      // "related" is symmetric; canonical ordering prevents duplicate inverse edges.
      const endpoints = kind === "related" && from.localeCompare(to) > 0 ? [to, from] : [from, to];
      const [storedFrom, storedTo] = endpoints;
      if (current.some(link => link && link.from === storedFrom && link.to === storedTo && link.kind === kind)) {
        return { ok: false, reason: "duplicate" };
      }
      const id = "rel-" + (Date.now().toString(36)) + "-" +
        (rootCryptoId() || Math.random().toString(36).slice(2, 12));
      const next = current.concat({ id, from: storedFrom, to: storedTo, kind, createdAt: new Date().toISOString(), updatedAt: null });
      const result = persist(next);
      return result.ok ? { ok: true, id } : result;
    }

    function remove(id) {
      if (typeof id !== "string" || !id) return { ok: false, reason: "invalid" };
      const current = readRaw();
      if (!Array.isArray(current)) return { ok: false, reason: "invalid-store" };
      const next = current.filter(link => !link || link.id !== id);
      if (next.length === current.length) return { ok: false, reason: "not-found" };
      return persist(next);
    }

    function forRecord(ref, records) {
      const result = inspect(records);
      return result.links.filter(link => link.from === ref || link.to === ref);
    }

    function removeDangling(records) {
      const stored = readRaw();
      if (!Array.isArray(stored)) {
        const saved = persist([]);
        return saved.ok ? { ok: true, removed: 1 } : saved;
      }
      const result = inspect(records);
      const kept = result.links.filter(link => !link.dangling).map(link => ({
        id: link.id, from: link.from, to: link.to, kind: link.kind,
        createdAt: link.createdAt, updatedAt: link.updatedAt
      }));
      const removed = stored.length - kept.length;
      if (!removed) return { ok: true, removed: 0 };
      const saved = persist(kept);
      return saved.ok ? { ok: true, removed } : saved;
    }

    return Object.freeze({ key: KEY, kinds: KINDS, maxLinks: MAX_LINKS, inspect, add, remove, forRecord, removeDangling });
  }

  function rootCryptoId() {
    try { return globalThis.crypto && typeof globalThis.crypto.randomUUID === "function" ? globalThis.crypto.randomUUID() : ""; }
    catch { return ""; }
  }

  return { create, KEY, KINDS, MAX_LINKS };
});
