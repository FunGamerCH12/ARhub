const test = require("node:test");
const assert = require("node:assert/strict");
const { create, JOURNAL_KEY } = require("../www/data-core.js");

class MemoryStorage {
  constructor(seed = {}) {
    this.data = new Map(Object.entries(seed));
    this.failSet = null;
    this.failRemove = null;
  }
  get length() { return this.data.size; }
  key(index) { return [...this.data.keys()][index] ?? null; }
  getItem(key) { return this.data.has(key) ? this.data.get(key) : null; }
  setItem(key, value) {
    if (this.failSet && this.failSet(key, value)) throw new Error("simulated quota/write failure");
    this.data.set(String(key), String(value));
  }
  removeItem(key) {
    if (this.failRemove && this.failRemove(key)) throw new Error("simulated remove failure");
    this.data.delete(key);
  }
}

test("read/write only accept Orbit namespace and preserve JSON values", () => {
  const storage = new MemoryStorage();
  const core = create(storage);
  assert.equal(core.write("schoolhub.tasks", [{ id: "t1" }]), true);
  assert.deepEqual(core.read("schoolhub.tasks", []), [{ id: "t1" }]);
  assert.equal(core.write("outside.key", 1), false);
  assert.deepEqual(core.read("outside.key", "fallback"), "fallback");
  assert.equal(core.write("schoolhub.circular", (() => { const x = {}; x.self = x; return x; })()), false);
});

test("snapshot only contains namespaced application data", () => {
  const core = create(new MemoryStorage({
    "schoolhub.tasks": "[]",
    "schoolhub.notes": "[]",
    "sh_auto": "[]",
    "orbit.core.meta": "{}"
  }));
  assert.deepEqual(Object.keys(core.snapshot()).sort(), ["schoolhub.notes", "schoolhub.tasks"]);
});

test("unified memory relationships are included in snapshot and restore", () => {
  const links = [{ id: "rel-1", from: "task:t1", to: "note:n1", kind: "supports", createdAt: "2026-12-09T00:00:00.000Z" }];
  const storage = new MemoryStorage({ "schoolhub.memoryLinks": JSON.stringify(links) });
  const core = create(storage);
  assert.deepEqual(JSON.parse(core.snapshot()["schoolhub.memoryLinks"]), links);
  const result = core.restoreSnapshot({
    "schoolhub.tasks": "[]",
    "schoolhub.memoryLinks": JSON.stringify(links)
  });
  assert.equal(result.ok, true);
  assert.deepEqual(JSON.parse(storage.getItem("schoolhub.memoryLinks")), links);
});

test("restore replaces the complete Orbit namespace", () => {
  const storage = new MemoryStorage({
    "schoolhub.tasks": '[{"id":"old"}]',
    "schoolhub.notes": "[]",
    "unrelated.key": "keep"
  });
  const core = create(storage);
  const result = core.restoreSnapshot({ "schoolhub.tasks": '[{"id":"new"}]' });
  assert.equal(result.ok, true);
  assert.equal(storage.getItem("schoolhub.tasks"), '[{"id":"new"}]');
  assert.equal(storage.getItem("schoolhub.notes"), null);
  assert.equal(storage.getItem("unrelated.key"), "keep");
  assert.equal(storage.getItem(JOURNAL_KEY), null);
});

test("invalid backup never changes current data", () => {
  const storage = new MemoryStorage({ "schoolhub.tasks": "[]" });
  const core = create(storage);
  const result = core.restoreSnapshot({ "schoolhub.tasks": "not-json" });
  assert.equal(result.ok, false);
  assert.equal(storage.getItem("schoolhub.tasks"), "[]");
  assert.equal(storage.getItem(JOURNAL_KEY), null);
});

test("failed restore rolls back the original snapshot", () => {
  const storage = new MemoryStorage({ "schoolhub.tasks": '[{"id":"old"}]' });
  let failOnce = true;
  storage.failSet = key => {
    if (key === "schoolhub.notes" && failOnce) { failOnce = false; return true; }
    return false;
  };
  const core = create(storage);
  const result = core.restoreSnapshot({
    "schoolhub.tasks": '[{"id":"new"}]',
    "schoolhub.notes": "[]"
  });
  assert.equal(result.ok, false);
  assert.equal(storage.getItem("schoolhub.tasks"), '[{"id":"old"}]');
  assert.equal(storage.getItem(JOURNAL_KEY), null);
});

test("startup recovery rolls back an interrupted restore", () => {
  const before = { "schoolhub.tasks": '[{"id":"old"}]' };
  const storage = new MemoryStorage({
    "schoolhub.tasks": '[{"id":"new"}]',
    [JOURNAL_KEY]: JSON.stringify({ version: 1, state: "apply", before })
  });
  const core = create(storage);
  assert.equal(core.recoverPendingRestore(), true);
  assert.equal(storage.getItem("schoolhub.tasks"), before["schoolhub.tasks"]);
  assert.equal(storage.getItem(JOURNAL_KEY), null);
});

test("completed journal is cleaned without rolling back committed data", () => {
  const storage = new MemoryStorage({
    "schoolhub.tasks": '[{"id":"new"}]',
    [JOURNAL_KEY]: JSON.stringify({ version: 1, state: "done", before: { "schoolhub.tasks": "[]" } })
  });
  const core = create(storage);
  assert.equal(core.recoverPendingRestore(), true);
  assert.equal(storage.getItem("schoolhub.tasks"), '[{"id":"new"}]');
  assert.equal(storage.getItem(JOURNAL_KEY), null);
});

test("restore works when the destination device has no existing Orbit data", () => {
  const storage = new MemoryStorage({ "unrelated.key": "keep" });
  const core = create(storage);
  const result = core.restoreSnapshot({ "schoolhub.tasks": "[]" });
  assert.equal(result.ok, true);
  assert.equal(storage.getItem("schoolhub.tasks"), "[]");
  assert.equal(storage.getItem("unrelated.key"), "keep");
});

test("journal cleanup failure does not undo a completed restore", () => {
  const storage = new MemoryStorage({ "schoolhub.tasks": "[]" });
  storage.failRemove = key => key === JOURNAL_KEY;
  const core = create(storage);
  const result = core.restoreSnapshot({ "schoolhub.tasks": '[{"id":"new"}]' });
  assert.equal(result.ok, true);
  assert.equal(storage.getItem("schoolhub.tasks"), '[{"id":"new"}]');
  assert.equal(JSON.parse(storage.getItem(JOURNAL_KEY)).state, "done");
});

test("unrecoverable journal blocks reads and writes instead of exposing partial data", () => {
  const storage = new MemoryStorage({
    "schoolhub.tasks": '[{"id":"partial"}]',
    [JOURNAL_KEY]: JSON.stringify({ version: 999, state: "unknown", before: {} })
  });
  const core = create(storage);
  assert.equal(core.recoverPendingRestore(), false);
  assert.equal(core.isReady(), false);
  assert.deepEqual(core.read("schoolhub.tasks", []), []);
  assert.equal(core.write("schoolhub.tasks", []), false);
  assert.equal(core.restoreSnapshot({ "schoolhub.tasks": "[]" }).ok, false);
  assert.notEqual(storage.getItem(JOURNAL_KEY), null);
});
