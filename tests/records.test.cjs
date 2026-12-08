const test = require("node:test");
const assert = require("node:assert/strict");
const { project, projectSnapshot, migratePriorities, nextPriorityId, SPECS } = require("../www/records.js");

// Fixtures follow the shapes written by www/app.js, www/routine.js and www/daily.js.
const fixture = () => ({
  "schoolhub.tasks": [{ id: "task-1-abc", title: "Latihan soal", subject: "Kimia", dueDate: "2026-12-10", priority: "high", completed: false, createdAt: "2026-12-01T03:00:00.000Z" }],
  "schoolhub.notes": [{ id: "note-1-abc", title: "Ide", content: "Isi catatan", color: "violet", pinned: false, createdAt: 1764547200000, updatedAt: 1764550800000 }],
  "schoolhub.transactions": [{ id: "fin-1-abc", type: "expense", amount: 15000, category: "food", date: "2026-12-02", note: "Makan siang", createdAt: 1764633600000 }],
  "schoolhub.routines": [{ id: "r1abc", nid: 1, name: "Olahraga", time: "06:00", cat: "health", days: [1, 3, 5], remind: true, created: "2026-12-01" }],
  "schoolhub.goal": { title: "Lulus ujian", id: "Aku orang yang disiplin", start: "2026-12-01" },
  "schoolhub.top3": { d: "2026-12-05", items: [{ t: "Belajar bab 3", done: false }, { t: "Olahraga", done: true }] }
});
const reader = data => (key, fallback) => (key in data ? data[key] : fallback);

test("semua tipe data saat ini diproyeksikan ke satu bentuk record", () => {
  const { records, issues } = project(reader(fixture()));
  assert.deepEqual(issues, []);
  assert.deepEqual(records.map(r => r.ref), [
    "task:task-1-abc", "note:note-1-abc", "transaction:fin-1-abc", "routine:r1abc",
    "goal:current", "priority:2026-12-05#0", "priority:2026-12-05#1"
  ]);
  const task = records[0];
  assert.deepEqual(task, { ref: "task:task-1-abc", type: "task", id: "task-1-abc", stable: true, title: "Latihan soal", text: "Kimia · 2026-12-10", createdAt: "2026-12-01T03:00:00.000Z", updatedAt: null, sourceKey: "schoolhub.tasks" });
  assert.equal(records[1].createdAt, "2025-12-01T00:00:00.000Z");
  assert.equal(records[1].updatedAt, "2025-12-01T01:00:00.000Z");
});

test("waktu tanggal-saja tidak bergantung zona waktu dan ID prioritas ditandai tidak stabil", () => {
  const { records } = project(reader(fixture()));
  const byType = Object.fromEntries(records.map(r => [r.type, r]));
  assert.equal(byType.routine.createdAt, "2026-12-01");
  assert.equal(byType.goal.createdAt, "2026-12-01");
  assert.equal(byType.priority.stable, false);
  assert.equal(byType.priority.createdAt, "2026-12-05");
});

test("field id pada target adalah teks identitas, bukan ID record", () => {
  const goal = project(reader(fixture())).records.find(r => r.type === "goal");
  assert.equal(goal.id, "current");
  assert.equal(goal.text, "Aku orang yang disiplin");
});

test("proyeksi tidak mengubah data masukan", () => {
  const data = fixture();
  const before = JSON.stringify(data);
  const deepFreeze = o => { Object.values(o).forEach(v => v && typeof v === "object" && deepFreeze(v)); return Object.freeze(o); };
  project(reader(deepFreeze(data)));
  assert.equal(JSON.stringify(data), before);
});

test("ID hilang dan ID ganda tetap diproyeksikan, ditandai tidak stabil, dan dilaporkan", () => {
  const data = { "schoolhub.tasks": [{ id: "t1", title: "A" }, { title: "Tanpa ID" }, { id: "t1", title: "Ganda" }, { id: 7, title: "Angka" }] };
  const { records, issues } = project(reader(data));
  assert.equal(records.length, 4, "tidak ada record yang dibuang");
  assert.deepEqual(records.map(r => r.ref), ["task:t1", "task:legacy:1", "task:t1#dup1", "task:7"]);
  assert.deepEqual(records.map(r => r.stable), [true, false, false, true]);
  assert.equal(new Set(records.map(r => r.ref)).size, 4, "ref harus unik");
  assert.deepEqual(issues.map(i => [i.code, i.index]), [["missing-id", 1], ["duplicate-id", 2]]);
});

test("data cacat dilaporkan tanpa melempar kesalahan", () => {
  const data = {
    "schoolhub.tasks": { bukan: "daftar" },
    "schoolhub.notes": [null, "teks", { id: "n1", title: "ok", createdAt: "bukan tanggal" }],
    "schoolhub.transactions": [{ id: "x", amount: 1, createdAt: NaN }],
    "schoolhub.goal": [],
    "schoolhub.top3": { d: "2026-02-31", items: [{ t: "salah tanggal" }] }
  };
  const { records, issues } = project(reader(data));
  const codes = issues.map(i => `${i.key.split(".")[1]}:${i.code}`).sort();
  assert.deepEqual(codes, [
    "goal:not-object", "notes:invalid-record", "notes:invalid-record", "notes:invalid-timestamp",
    "tasks:not-array", "top3:invalid-timestamp", "transactions:invalid-timestamp"
  ]);
  assert.equal(records.find(r => r.id === "n1").createdAt, null);
  assert.equal(records.find(r => r.type === "priority").id, "unknown#0");
});

test("snapshot Data Core dibaca dan JSON rusak dilaporkan", () => {
  const snap = Object.fromEntries(Object.entries(fixture()).map(([k, v]) => [k, JSON.stringify(v)]));
  snap["schoolhub.notes"] = "{rusak";
  const { records, issues } = projectSnapshot(snap);
  assert.equal(records.some(r => r.type === "note"), false);
  assert.equal(records.filter(r => r.type === "task").length, 1);
  assert.deepEqual(issues.map(i => [i.code, i.key]), [["invalid-json", "schoolhub.notes"]]);
});

test("hasil proyeksi deterministik dan kunci yang tidak dikenal diabaikan tanpa error", () => {
  const data = { ...fixture(), "schoolhub.masa-depan": { entah: true } };
  assert.deepEqual(project(reader(data)), project(reader(data)));
  assert.deepEqual(SPECS.map(s => s.type), ["task", "note", "transaction", "routine", "goal", "priority"]);
});

test("teks transaksi memuat kategori agar tetap bisa dicari saat catatan terisi", () => {
  const tx = project(reader(fixture())).records.find(r => r.type === "transaction");
  assert.equal(tx.title, "Makan siang");
  assert.equal(tx.text, "food · expense · 15000 · 2026-12-02");
});


const priorityFixture = () => ({ d: "2026-12-05", note: "tetap", items: [{ t: "A", done: false }, { t: "B", done: true, extra: "simpan" }] });

test("migrasi prioritas menambah ID dan penghitung tanpa mengubah field lama", () => {
  const input = priorityFixture();
  const before = JSON.stringify(input);
  const result = migratePriorities(input);
  assert.equal(result.changed, true);
  assert.equal(JSON.stringify(input), before, "masukan tidak boleh berubah");
  assert.deepEqual(result.value, {
    d: "2026-12-05", note: "tetap", nextId: 2,
    items: [
      { t: "A", done: false, id: "pri-2026-12-05-0" },
      { t: "B", done: true, extra: "simpan", id: "pri-2026-12-05-1" }
    ]
  });
});

test("migrasi idempoten dan tidak menulis ulang data yang sudah lengkap", () => {
  const once = migratePriorities(priorityFixture()).value;
  const twice = migratePriorities(once);
  assert.equal(twice.changed, false);
  assert.equal(twice.value, once);
});

test("migrasi menjaga ID lama, duplikat, nilai angka, entri non-objek, dan field tambahan", () => {
  const input = {
    d: "2026-12-05",
    items: [
      { id: "pri-2026-12-05-0", t: "ada" },
      { t: "baru" },
      { id: "pri-2026-12-05-0", t: "ganda" },
      { id: 9, t: "angka" },
      null,
      "teks"
    ]
  };
  const result = migratePriorities(input).value;
  assert.deepEqual(result.items.map(x => x && typeof x === "object" ? x.id : x),
    ["pri-2026-12-05-0", "pri-2026-12-05-1", "pri-2026-12-05-0", 9, null, "teks"]);
  assert.equal(result.nextId, 2);
});

test("migrasi dilewati untuk struktur atau tanggal yang tidak dikenal", () => {
  for (const bad of [null, [], { d: "2026-12-05" }, { d: "2026-02-31", items: [{ t: "x" }] }, { d: "kemarin", items: [{ t: "x" }] }, { items: [{ t: "x" }] }]) {
    const result = migratePriorities(bad);
    assert.equal(result.changed, false);
    assert.equal(result.value, bad);
  }
});

test("penghitung monotonik mencegah ID dipakai ulang setelah penghapusan maupun pergantian hari", () => {
  const day = "2026-12-05";
  assert.equal(nextPriorityId(day, [], 3), "pri-2026-12-05-3");
  assert.equal(nextPriorityId(day, [{ id: "pri-2026-12-05-8" }], 3), "pri-2026-12-05-9");
  const afterDelete = { d: day, items: [], nextId: 9 };
  assert.equal(nextPriorityId(day, afterDelete.items, afterDelete.nextId), "pri-2026-12-05-9");
  assert.equal(nextPriorityId("2026-12-06", [], 10), "pri-2026-12-06-10");
});

test("migrasi memulai penghitung setelah ID tertinggi yang masih tersimpan", () => {
  const input = { d: "2026-12-05", items: [{ id: "pri-2026-12-05-0" }, { id: "pri-2026-12-05-4" }, { t: "baru" }] };
  const result = migratePriorities(input).value;
  assert.equal(result.items[2].id, "pri-2026-12-05-5");
  assert.equal(result.nextId, 6);
});

test("penulisan gagal tidak mengubah nilai tersimpan; percobaan ulang migrasi aman", () => {
  let stored = JSON.stringify(priorityFixture());
  let failNext = true;
  const run = () => {
    const migration = migratePriorities(JSON.parse(stored));
    if (!migration.changed) return "tidak-ada-perubahan";
    if (failNext) { failNext = false; return "gagal"; }
    stored = JSON.stringify(migration.value);
    return "tertulis";
  };
  const original = stored;
  assert.equal(run(), "gagal");
  assert.equal(stored, original);
  assert.equal(run(), "tertulis");
  const migrated = stored;
  assert.equal(run(), "tidak-ada-perubahan");
  assert.equal(stored, migrated);
});

test("proyeksi memakai ID prioritas tersimpan dan menandainya stabil", () => {
  const migrated = migratePriorities(priorityFixture()).value;
  const { records, issues } = project(reader({ "schoolhub.top3": migrated }));
  assert.deepEqual(issues, []);
  assert.deepEqual(records.map(record => [record.ref, record.stable]), [
    ["priority:pri-2026-12-05-0", true],
    ["priority:pri-2026-12-05-1", true]
  ]);
});
