/* Orbit Records
 * Read-only projection of the existing Orbit storage keys into one canonical
 * record envelope. It never writes, migrates or drops stored data: records that
 * break the contract are still projected and reported in `issues`.
 * See docs/RECORD_CONTRACT.md.
 */
(function (root, factory) {
  const exported = factory();
  if (typeof module === "object" && module.exports) module.exports = exported;
  else if (root) root.OrbitRecords = exported;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

  /* Timestamps in storage are not uniform: ISO strings, epoch milliseconds and
   * date-only keys all exist. Date-only values stay date-only so the result does
   * not depend on the device time zone. */
  function stamp(value) {
    if (value === undefined || value === null || value === "") return { value: null };
    if (typeof value === "string" && DATE_ONLY.test(value)) {
      const d = new Date(value + "T00:00:00Z");
      return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value ? { bad: true } : { value };
    }
    const d = typeof value === "number" ? new Date(value) : typeof value === "string" ? new Date(value) : null;
    return d && !Number.isNaN(d.getTime()) ? { value: d.toISOString() } : { bad: true };
  }

  const text = value => (typeof value === "string" ? value : value === undefined || value === null ? "" : String(value));

  /* One entry per storage key. `id` is the stored record ID (null = singleton
   * or positional). Fields are only read; nothing is renamed in storage. */
  const SPECS = [
    { key: "schoolhub.tasks", type: "task", list: true, id: "id", created: "createdAt",
      title: r => r.title, body: r => [r.subject, r.dueDate].filter(Boolean).join(" · ") },
    { key: "schoolhub.notes", type: "note", list: true, id: "id", created: "createdAt", updated: "updatedAt",
      title: r => r.title, body: r => r.content },
    { key: "schoolhub.transactions", type: "transaction", list: true, id: "id", created: "createdAt",
      title: r => r.note || r.category, body: r => [r.category, r.type, r.amount, r.date].filter(v => v !== undefined && v !== "").join(" · ") },
    /* `nid` is a legacy display number; `id` is the canonical identifier. */
    { key: "schoolhub.routines", type: "routine", list: true, id: "id", created: "created",
      title: r => r.name, body: r => [r.cat, r.time].filter(Boolean).join(" · ") },
    /* In the goal object the field named `id` holds the identity statement, not
     * a record ID. The goal is a singleton, so its record ID is fixed. */
    { key: "schoolhub.goal", type: "goal", single: "current", created: "start",
      title: r => r.title, body: r => r.id },
    /* Priority items have no stored ID; they are addressed by day and position. */
    { key: "schoolhub.top3", type: "priority", nested: "items", day: "d",
      title: r => r.t, body: r => (r.done ? "selesai" : "") }
  ];

  const isObject = v => v !== null && typeof v === "object" && !Array.isArray(v);

  function project(read) {
    const records = [];
    const issues = [];
    const issue = (code, key, index, message) => issues.push({ code, key, index: index === undefined ? null : index, message });

    for (const spec of SPECS) {
      const data = read(spec.key, null);
      if (data === null || data === undefined) continue;
      let rows;
      let day = null;

      if (spec.list) {
        if (!Array.isArray(data)) { issue("not-array", spec.key, null, "Data harus berupa daftar."); continue; }
        rows = data;
      } else if (spec.single) {
        if (!isObject(data)) { issue("not-object", spec.key, null, "Data harus berupa objek."); continue; }
        rows = [data];
      } else {
        if (!isObject(data) || !Array.isArray(data[spec.nested])) { issue("not-object", spec.key, null, "Struktur prioritas tidak dikenali."); continue; }
        rows = data[spec.nested];
        const d = stamp(data[spec.day]);
        day = d.value && DATE_ONLY.test(d.value) ? d.value : null;
        if (d.bad || (d.value && !day)) issue("invalid-timestamp", spec.key, null, "Tanggal prioritas tidak valid.");
      }

      const seen = new Map();
      rows.forEach((row, index) => {
        if (!isObject(row)) { issue("invalid-record", spec.key, index, "Entri bukan objek dan tidak dapat diproyeksikan."); return; }

        let id, stable = true;
        if (spec.single) {
          id = spec.single;
        } else if (spec.nested) {
          id = `${day || "unknown"}#${index}`;
          stable = false;
        } else {
          const raw = row[spec.id];
          if (typeof raw === "string" && raw !== "" || typeof raw === "number" && Number.isFinite(raw)) {
            id = String(raw);
          } else {
            id = `legacy:${index}`;
            stable = false;
            issue("missing-id", spec.key, index, "Entri tidak memiliki ID yang stabil.");
          }
        }

        let ref = `${spec.type}:${id}`;
        const count = (seen.get(ref) || 0) + 1;
        seen.set(ref, count);
        if (count > 1) {
          stable = false;
          ref = `${ref}#dup${count - 1}`;
          issue("duplicate-id", spec.key, index, "ID ganda dalam satu daftar.");
        }

        const times = {};
        for (const [name, field] of [["createdAt", spec.created], ["updatedAt", spec.updated]]) {
          const s = field ? stamp(row[field]) : { value: null };
          if (s.bad) issue("invalid-timestamp", spec.key, index, `Kolom ${field} tidak valid.`);
          times[name] = s.bad ? null : s.value;
        }
        if (spec.nested && times.createdAt === null) times.createdAt = day;

        records.push({
          ref, type: spec.type, id, stable,
          title: text(spec.title(row)), text: text(spec.body(row)),
          createdAt: times.createdAt, updatedAt: times.updatedAt, sourceKey: spec.key
        });
      });
    }
    return { records, issues };
  }

  /* Convenience for a Data Core snapshot ({ key: "json string" }). */
  function projectSnapshot(snapshot) {
    const bad = [];
    const result = project((key, fallback) => {
      const raw = snapshot && Object.prototype.hasOwnProperty.call(snapshot, key) ? snapshot[key] : undefined;
      if (typeof raw !== "string") return fallback;
      try { return JSON.parse(raw); } catch { bad.push(key); return fallback; }
    });
    bad.forEach(key => result.issues.push({ code: "invalid-json", key, index: null, message: "Nilai bukan JSON yang valid." }));
    return result;
  }

  return { project, projectSnapshot, SPECS: SPECS.map(s => ({ key: s.key, type: s.type })) };
});
