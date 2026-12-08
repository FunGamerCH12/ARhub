const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const { webcrypto } = require("node:crypto");
const { TextEncoder } = require("node:util");

const appSource = fs.readFileSync("www/app.js", "utf8");
const routineSource = fs.readFileSync("www/routine.js", "utf8");

function extractFunction(source, name) {
  let start = source.indexOf(`async function ${name}(`);
  if (start < 0) start = source.indexOf(`function ${name}(`);
  assert.notEqual(start, -1, `Function ${name} must exist`);
  const open = source.indexOf("{", start);
  let depth = 0;
  let quote = null;
  let escaped = false;
  let lineComment = false;
  let blockComment = false;
  let template = false;

  for (let i = open; i < source.length; i++) {
    const ch = source[i], next = source[i + 1];
    if (lineComment) { if (ch === "\n") lineComment = false; continue; }
    if (blockComment) { if (ch === "*" && next === "/") { blockComment = false; i++; } continue; }
    if (quote) {
      if (escaped) { escaped = false; continue; }
      if (ch === "\\") { escaped = true; continue; }
      if (ch === quote) quote = null;
      continue;
    }
    if (template) {
      if (escaped) { escaped = false; continue; }
      if (ch === "\\") { escaped = true; continue; }
      if (ch === "`") template = false;
      continue;
    }
    if (ch === "/" && next === "/") { lineComment = true; i++; continue; }
    if (ch === "/" && next === "*") { blockComment = true; i++; continue; }
    if (ch === "'" || ch === '"') { quote = ch; continue; }
    if (ch === "`") { template = true; continue; }
    if (ch === "{") depth++;
    if (ch === "}" && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error(`Could not extract ${name}`);
}

function loadFunctions(functions, globals = {}) {
  const sandbox = { ...globals, module: { exports: {} } };
  vm.runInNewContext(functions.join("\n") + "\nmodule.exports = {" + functions.map(fn => fn.match(/function\s+(\w+)/)[1]).join(",") + "};", sandbox);
  return sandbox.module.exports;
}

const parseLocalDate = loadFunctions([
  extractFunction(appSource, "parseLocalDate")
]).parseLocalDate;

const validateBackupData = loadFunctions([
  extractFunction(appSource, "validateBackupData")
]).validateBackupData;

const validateNativeBackupResult = loadFunctions([
  extractFunction(appSource, "validateNativeBackupResult")
]).validateNativeBackupResult;

test("konfirmasi ekspor native harus berisi URI, nama, dan folder yang tepat", () => {
  const valid = {
    uri: "content://media/external/downloads/123",
    filename: "orbit-backup-2026-12-08.json",
    directory: "Download/Orbit"
  };
  assert.equal(validateNativeBackupResult(valid, valid.filename), true);
  assert.equal(validateNativeBackupResult({ ...valid, uri: "file:///Download/Orbit/a.json" }, valid.filename), false);
  assert.equal(validateNativeBackupResult({ ...valid, filename: "wrong.json" }, valid.filename), false);
  assert.equal(validateNativeBackupResult({ ...valid, directory: "Download" }, valid.filename), false);
  assert.equal(validateNativeBackupResult(null, valid.filename), false);
});


test("tanggal valid diterima termasuk tahun kabisat", () => {
  assert.equal(parseLocalDate("2024-02-29").getDate(), 29);
  assert.equal(parseLocalDate("2026-12-04").getMonth(), 11);
});

test("tanggal kalender mustahil dan format non-ISO ditolak", () => {
  for (const value of ["2026-02-29", "2026-02-31", "2026-13-01", "2026-00-10", "04-12-2026", "2026-2-04", "", " 2026-12-04"]) {
    assert.equal(parseLocalDate(value), null, value);
  }
});

test("backup hanya menerima objek berisi data Orbit JSON yang valid", () => {
  assert.equal(
    JSON.stringify(validateBackupData({ "schoolhub.tasks": "[]", "schoolhub.prefs": "{}" })),
    JSON.stringify([["schoolhub.tasks", "[]"], ["schoolhub.prefs", "{}"]])
  );
  assert.equal(validateBackupData({}), null);
  assert.equal(validateBackupData([]), null);
  assert.equal(validateBackupData({ "other.tasks": "[]" }), null);
  assert.equal(validateBackupData({ "schoolhub.tasks": "not-json" }), null);
  assert.equal(validateBackupData({ "schoolhub.tasks": 123 }), null);
  assert.equal(validateBackupData({ "schoolhub.tasks": "x".repeat(2 * 1024 * 1024 + 1) }), null);
  const tooMany = Object.fromEntries(Array.from({ length: 101 }, (_, i) => [`schoolhub.k${i}`, "null"]));
  assert.equal(validateBackupData(tooMany), null);
});

test("data rutinitas berbahaya atau cacat tidak lolos validasi", () => {
  const raw = [
    { id: "r-valid", nid: 1, name: "Belajar", time: "07:00", cat: "lainnya", days: [1, 3], created: "2026-12-01", remind: true },
    { id: '"><img src=x>', nid: 2, name: "XSS", time: "08:00", cat: "lainnya", days: [1], created: "2026-12-01" },
    { id: "r-time", nid: 3, name: "Waktu salah", time: "25:90", cat: "lainnya", days: [1], created: "2026-12-01" },
    { id: "r-cat", nid: 4, name: "Kategori salah", time: "08:00", cat: "fake", days: [1], created: "2026-12-01" },
    { id: "r-date", nid: 5, name: "Tanggal salah", time: "08:00", cat: "lainnya", days: [1], created: "2026-02-31" }
  ];
  const rtItems = loadFunctions(
    [extractFunction(routineSource, "rtItems")],
    {
      RT_KEYS: { items: "schoolhub.routines" },
      RT_CAT_ORDER: ["makan", "istirahat", "olahraga", "ibadah", "lainnya"],
      readStorage: () => raw,
      parseLocalDate
    }
  ).rtItems;
  assert.deepEqual(Array.from(rtItems(), item => item.id), ["r-valid"]);
});

const backupIntegrity = loadFunctions([
  extractFunction(appSource, "canonicalBackupData"),
  extractFunction(appSource, "backupChecksum")
], { window: { crypto: webcrypto }, TextEncoder });

test("backup SHA-256 checksum is stable and detects changed data", async () => {
  const first = await backupIntegrity.backupChecksum({
    "schoolhub.tasks": "[]",
    "schoolhub.notes": "[]"
  });
  const reordered = await backupIntegrity.backupChecksum({
    "schoolhub.notes": "[]",
    "schoolhub.tasks": "[]"
  });
  const changed = await backupIntegrity.backupChecksum({
    "schoolhub.tasks": '[{"id":"changed"}]',
    "schoolhub.notes": "[]"
  });
  assert.match(first, /^[a-f0-9]{64}$/);
  assert.equal(first, reordered);
  assert.notEqual(first, changed);
});
