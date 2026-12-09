const test = require("node:test");
const assert = require("node:assert/strict");
const { create, KEY, KINDS, MAX_LINKS } = require("../www/memory.js");

function harness(initial = []) {
  let value = structuredClone(initial);
  const api = create({
    read: (key, fallback) => key === KEY ? value : fallback,
    write: (key, next) => { if (key !== KEY) return false; value = structuredClone(next); return true; }
  });
  return { api, get: () => structuredClone(value) };
}
const records = [
  { ref: "task:t1", stable: true, title: "Task one" },
  { ref: "note:n1", stable: true, title: "Note one" },
  { ref: "goal:current", stable: true, title: "Goal" },
  { ref: "task:legacy", stable: false, title: "Legacy" }
];

test("creates typed relationships only between stable, distinct records", () => {
  const h = harness();
  const result = h.api.add("task:t1", "note:n1", "supports", records);
  assert.equal(result.ok, true);
  const stored = h.get();
  assert.equal(stored.length, 1);
  assert.equal(stored[0].from, "task:t1");
  assert.equal(stored[0].to, "note:n1");
  assert.equal(stored[0].kind, "supports");
  assert.ok(Date.parse(stored[0].createdAt));
});

test("rejects invalid kinds, self-links, missing records, and unstable legacy records", () => {
  const h = harness();
  assert.equal(h.api.add("task:t1", "task:t1", "related", records).reason, "invalid");
  assert.equal(h.api.add("task:t1", "note:n1", "invented", records).reason, "invalid");
  assert.equal(h.api.add("task:t1", "missing:x", "related", records).reason, "unstable-or-missing-record");
  assert.equal(h.api.add("task:t1", "task:legacy", "related", records).reason, "unstable-or-missing-record");
  assert.deepEqual(h.get(), []);
});

test("duplicate relationship is rejected without overwriting the first", () => {
  const h = harness();
  assert.equal(h.api.add("task:t1", "note:n1", "related", records).ok, true);
  assert.equal(h.api.add("task:t1", "note:n1", "related", records).reason, "duplicate");
  assert.equal(h.get().length, 1);
});

test("symmetric related links cannot be duplicated in reverse order", () => {
  const h = harness();
  assert.equal(h.api.add("task:t1", "note:n1", "related", records).ok, true);
  assert.equal(h.api.add("note:n1", "task:t1", "related", records).reason, "duplicate");
  assert.equal(h.get().length, 1);
});

test("inspect reports dangling links but preserves them until explicit cleanup", () => {
  const initial = [{ id: "rel-a", from: "task:t1", to: "note:deleted", kind: "related", createdAt: "2026-12-01T00:00:00.000Z" }];
  const h = harness(initial);
  const result = h.api.inspect(records);
  assert.equal(result.links[0].dangling, true);
  assert.equal(h.get().length, 1);
  assert.deepEqual(h.api.removeDangling(records), { ok: true, removed: 1 });
  assert.deepEqual(h.get(), []);
});

test("lists relationships from either endpoint and removes by relationship ID", () => {
  const h = harness();
  const added = h.api.add("task:t1", "note:n1", "supports", records);
  assert.equal(h.api.forRecord("note:n1", records).length, 1);
  assert.equal(h.api.remove(added.id).ok, true);
  assert.equal(h.api.forRecord("task:t1", records).length, 0);
});

test("rejects malformed and duplicate stored relationship IDs during inspection", () => {
  const h = harness([
    { id: "same", from: "task:t1", to: "note:n1", kind: "related", createdAt: "2026-12-01T00:00:00.000Z" },
    { id: "same", from: "task:t1", to: "goal:current", kind: "related", createdAt: "2026-12-01T00:00:00.000Z" },
    { id: "bad", from: "task:t1", to: "goal:current", kind: "bad", createdAt: "nope" }
  ]);
  const result = h.api.inspect(records);
  assert.equal(result.links.length, 1);
  assert.deepEqual(result.issues.map(x => x.code), ["duplicate-link-id", "invalid-link"]);
});

test("reports malformed relationship storage and only clears it on explicit cleanup", () => {
  let stored = { corrupt: true };
  const api = create({ read: () => stored, write: (_key, next) => { stored = next; return true; } });
  assert.deepEqual(api.inspect(records).issues.map(issue => issue.code), ["invalid-store"]);
  assert.equal(api.add("task:t1", "note:n1", "related", records).reason, "invalid-store");
  assert.deepEqual(api.removeDangling(records), { ok: true, removed: 1 });
  assert.deepEqual(stored, []);
});

test("enforces relationship storage cap", () => {
  const initial = Array.from({ length: MAX_LINKS }, (_, i) => ({
    id: "r" + i, from: "task:t1", to: "note:n1", kind: "related", createdAt: "2026-12-01T00:00:00.000Z"
  }));
  const h = harness(initial);
  assert.equal(h.api.add("task:t1", "goal:current", "related", records).reason, "limit");
  assert.equal(h.get().length, MAX_LINKS);
});

test("failed storage write is surfaced and existing relationship data remains unchanged", () => {
  const initial = [{ id: "rel-a", from: "task:t1", to: "note:n1", kind: "related", createdAt: "2026-12-01T00:00:00.000Z" }];
  let stored = structuredClone(initial);
  const api = create({ read: () => stored, write: () => false });
  assert.equal(api.remove("rel-a").reason, "storage");
  assert.deepEqual(stored, initial);
});
