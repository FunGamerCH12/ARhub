(() => {
/* Gaya untuk komponen yang dibuat secara dinamis oleh native.js.
   Diletakkan bersama pembuat elemennya agar tidak bergantung pada theme.css. */
const nvStyle = document.createElement("style");
nvStyle.id = "nv-style";
nvStyle.textContent = `.nv-q{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:12px 0 16px}
.nv-q button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:64px;padding:12px 4px;cursor:pointer;border:1px solid var(--border,rgba(255,255,255,.09));border-radius:20px;background:var(--card,#202020);color:var(--text,#f0efed);font:inherit;font-size:12px;font-weight:600}
.nv-q svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.nv-toast{position:fixed;left:16px;right:16px;bottom:calc(154px + env(safe-area-inset-bottom));z-index:130;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px 18px;border:1px solid var(--glass-b,rgba(255,255,255,.14));border-radius:22px;background:var(--glass,rgba(38,38,38,.85));backdrop-filter:blur(22px) saturate(1.8);-webkit-backdrop-filter:blur(22px) saturate(1.8);animation:nvx-in .25s ease}
.nv-toast button{background:none;border:0;color:var(--text,#f0efed);font:inherit;font-weight:700}
.nv-search{position:fixed;inset:0;z-index:98;background:rgb(0 0 0 / .4);display:flex;align-items:flex-end}
.nv-sheet{width:100%;max-height:85%;overflow:auto;background:var(--bg,#191919);border-radius:28px 28px 0 0;padding:16px;animation:nvx-up .34s cubic-bezier(.2,.9,.3,1)}
.nv-bar{display:flex;gap:8px;align-items:center}
.nv-bar input{flex:1;min-width:0;padding:12px 14px;border:1px solid var(--border,rgba(255,255,255,.09));border-radius:14px;background:var(--card,#202020);color:var(--text,#f0efed);font:inherit}
.nv-bar button,.nv-row button{background:none;border:0;color:var(--muted,#9b9a97);font:inherit}
.nv-res button{display:block;width:100%;text-align:left;padding:12px 4px;border:0;border-bottom:1px solid var(--border,rgba(255,255,255,.09));background:none;color:var(--text,#f0efed);font:inherit}
.nv-res small,.nv-note{display:block;color:var(--muted,#9b9a97);font-size:13px}
.nv-row{display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--border,rgba(255,255,255,.09))}
.nv-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.nv-chips button{padding:6px 12px;border:1px solid var(--border,rgba(255,255,255,.09));border-radius:999px;background:var(--card,#202020);color:var(--text,#f0efed);font:inherit;font-size:13px}
.nv-row button{padding-block:11px;margin-block:-11px}
.nv-memory-panel{margin-top:14px;padding:14px;border:1px solid var(--border,rgba(255,255,255,.1));border-radius:18px;background:var(--card,#202020)}
.nv-memory-panel[hidden]{display:none}
.nv-memory-head,.nv-memory-link,.nv-memory-result{display:flex;align-items:center;justify-content:space-between;gap:10px}
.nv-memory-head{margin-bottom:12px}
.nv-memory-head div{display:grid;gap:3px;min-width:0}
.nv-memory-head strong{font-size:14px;overflow-wrap:anywhere}
.nv-memory-head button,.nv-memory-link button,.nv-memory-clean{border:0;background:none;color:var(--muted,#aaa);font:inherit;font-size:12px}
.nv-memory-links{display:grid;gap:8px}
.nv-memory-link{padding:8px 0;border-bottom:1px solid var(--border,rgba(255,255,255,.08));font-size:13px}
.nv-memory-link span{overflow-wrap:anywhere}
.nv-memory-add{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}
.nv-memory-add select{min-width:0;padding:10px;border:1px solid var(--border,rgba(255,255,255,.12));border-radius:12px;background:var(--bg,#191919);color:var(--text,#eee);font:inherit;font-size:12px}
.nv-memory-add select:first-child{grid-column:1/-1}
.nv-memory-add button{grid-column:1/-1;padding:11px;border:1px solid var(--border,rgba(255,255,255,.12));border-radius:12px;background:var(--card,#202020);color:var(--text,#eee);font:inherit}
.nv-memory-clean{margin-top:10px;text-decoration:underline}
.nv-memory-result{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:12px;min-width:0;padding:10px 0;border-bottom:1px solid var(--border,rgba(255,255,255,.08))}
/* Override .nv-res button: search actions must not inherit full-row button sizing. */
.nv-res .nv-memory-result>button{width:100%;min-width:0;max-width:100%;margin:0;border:0;background:none;color:var(--text,#eee);font:inherit}
.nv-res .nv-memory-result>.nv-memory-open{display:grid;grid-template-columns:minmax(0,1fr);grid-auto-flow:row;align-content:center;justify-items:start;gap:4px;min-width:0;padding:10px 4px;text-align:left;overflow:hidden;white-space:normal}
.nv-res .nv-memory-open small{display:block;max-width:100%;min-width:0;color:var(--muted,#aaa);font-size:12px;line-height:1.45;white-space:normal;overflow-wrap:anywhere}
.nv-res .nv-memory-open span{display:block;max-width:100%;min-width:0;color:var(--text,#f0efed);font-size:15px;font-weight:550;line-height:1.35;white-space:normal;overflow-wrap:anywhere}
.nv-res .nv-memory-open small:last-child{margin-top:2px;font-size:13px;line-height:1.45}
.nv-res .nv-memory-result>.nv-memory-manage{display:inline-flex;width:auto;min-width:68px;min-height:44px;align-items:center;justify-content:center;justify-self:end;align-self:center;padding:8px 10px;border:1px solid var(--border,rgba(255,255,255,.14));border-radius:12px;background:var(--card,#202020);color:var(--text,#eee);font-size:12px;font-weight:600;white-space:nowrap}
@media(max-width:360px){.nv-memory-result{gap:8px;grid-template-columns:minmax(0,1fr) 64px}.nv-res .nv-memory-result>.nv-memory-manage{min-width:60px;padding-inline:8px}}
@keyframes nvx-in{from{opacity:0;transform:translateY(8px)}}
@keyframes nvx-up{from{transform:translateY(100%)}}`;
document.head.append(nvStyle);
const $ = s => document.querySelector(s);
const ls = (k, d) => window.OrbitDataCore && k.startsWith("schoolhub.")
  ? (window.OrbitDataCore.read(k, d) ?? d)
  : (() => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } })();
const h = (t, a = {}, ...c) => { const e = document.createElement(t); Object.assign(e, a); e.append(...c); return e; };
const NS = "http://www.w3.org/2000/svg";
const icon = d => { const s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path"); s.setAttribute("viewBox", "0 0 24 24"); p.setAttribute("d", d); s.append(p); return s; };
const buzz = ms => navigator.vibrate && navigator.vibrate(ms);
const snap = () => {
  try {
    if (window.OrbitDataCore) return window.OrbitDataCore.snapshot();
    const d = {};
    for (const k of Object.keys(localStorage)) if (k.startsWith("schoolhub.")) d[k] = localStorage.getItem(k);
    return d;
  } catch (error) {
    console.warn("Gagal membuat snapshot Orbit:", error);
    return { __snapshotError: true };
  }
};
const today = () => new Date().toLocaleDateString("sv-SE");
const go = id => { const b = $(`[data-go=${id}]`) || $(`[data-page=${id}]`) || $(`[data-tab=${id}]`); b && b.click(); };

/* 1. getar halus pada kontrol utama */
document.addEventListener("click", e => { if (e.target.closest(".tab,.task-check,.timer-main-button,.focus-go,.fin-fab,.task-fab,.notes-fab,.nv-q button")) buzz(8); }, true);

/* 2. hapus langsung, bisa dibatalkan 5 detik */
let toast, tm;
function showToast(msg, undo) {
  if (toast) toast.remove(); clearTimeout(tm);
  toast = h("div", { className: "nv-toast", role: "status" }, h("span", { textContent: msg }));
  if (undo) toast.append(h("button", { textContent: L("Batalkan", "Undo"), onclick: () => { undo(); toast.remove(); } }));
  document.body.append(toast); tm = setTimeout(() => toast.remove(), 5000);
}
const RENDER = ["renderTasks", "renderNotes", "renderFinance", "updateHome", "updateMoreSummary", "updateFinanceSummary", "updateTaskSummary"];
window.confirmDelete = () => {
  const before = snap();
  setTimeout(() => {
    const after = snap();
    const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter(k => before[k] !== after[k]);
    if (!keys.length) return;
    showToast(L("Dihapus", "Deleted"), () => {
      keys.forEach(k => {
        if (window.OrbitDataCore) {
          if (before[k] == null) window.OrbitDataCore.remove(k);
          else { try { window.OrbitDataCore.write(k, JSON.parse(before[k])); } catch {} }
        } else before[k] == null ? localStorage.removeItem(k) : localStorage.setItem(k, before[k]);
      });
      if (keys.some(k => /routine/i.test(k))) return location.reload();
      RENDER.forEach(n => { try { window[n] && window[n](); } catch {} });
    });
  }, 60);
  return Promise.resolve(true);
};

/* 8. pencarian terpadu untuk data pribadi Orbit */
function openSearch() {
  const input = h("input", { type: "search", placeholder: L("Cari di Orbit: tugas, catatan, uang, rutinitas...", "Search Orbit: tasks, notes, money, routines...") });
  const list = h("div", { className: "nv-res" });
  const panel = h("section", { className: "nv-memory-panel", hidden: true });
  const close = () => ov.remove();
  const ov = h("div", { className: "nv-search" }, h("div", { className: "nv-sheet" },
    h("div", { className: "nv-bar" }, input, h("button", { textContent: L("Tutup", "Close"), onclick: close })),
    h("p", { className: "nv-note", textContent: L("Pencarian terpadu dan hubungan antar-data pribadi.", "Unified search and links between your personal records.") }),
    list, panel));
  ov.addEventListener("click", e => { if (e.target === ov) close(); });

  const kindLabels = {
    task: L("Tugas", "Task"), note: L("Catatan", "Note"),
    transaction: L("Transaksi", "Transaction"), routine: L("Rutinitas", "Routine"),
    goal: L("Target", "Goal"), priority: L("Prioritas", "Priority")
  };
  const relationLabels = {
    related: L("Berkaitan", "Related"),
    "depends-on": L("Bergantung pada", "Depends on"),
    supports: L("Mendukung", "Supports"),
    "part-of": L("Bagian dari", "Part of"),
    "follow-up": L("Tindak lanjut", "Follow-up")
  };
  const recordsNow = () => OrbitRecords.project(ls).records;
  const memory = window.OrbitMemory.create({
    read: (key, fallback) => ls(key, fallback),
    write: (key, value) => {
      if (window.OrbitDataCore) return window.OrbitDataCore.write(key, value);
      try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
    }
  });

  function showRelations(record) {
    panel.hidden = false;
    panel.replaceChildren(
      h("div", { className: "nv-memory-head" },
        h("div", {}, h("small", { textContent: kindLabels[record.type] || record.type }),
          h("strong", { textContent: record.title || L("Tanpa judul", "Untitled") })),
        h("button", { type: "button", textContent: L("Tutup", "Close"), onclick: () => { panel.hidden = true; } }))
    );
    const records = recordsNow();
    const inspection = memory.inspect(records);
    const related = inspection.links.filter(link => link.from === record.ref || link.to === record.ref);
    const relationList = h("div", { className: "nv-memory-links" });
    if (!related.length) relationList.append(h("p", { className: "nv-note", textContent: L("Belum ada hubungan untuk data ini.", "No relationships for this record yet.") }));
    related.forEach(link => {
      const outgoing = link.from === record.ref;
      const other = outgoing ? link.toRecord : link.fromRecord;
      const title = other ? (other.title || other.ref) : L("Data sumber sudah tidak tersedia", "Source record no longer exists");
      const direction = outgoing
        ? relationLabels[link.kind] + " → " + title
        : title + " → " + relationLabels[link.kind];
      relationList.append(h("div", { className: "nv-memory-link" },
        h("span", { textContent: direction + (link.dangling ? " · " + L("Rusak", "Orphaned") : "") }),
        h("button", { type: "button", textContent: L("Hapus", "Remove"), onclick: () => {
          const result = memory.remove(link.id);
          if (result.ok) showRelations(record);
          else if (window.showAlert) showAlert(L("Hubungan tidak dapat dihapus.", "Could not remove relationship."));
        } })
      ));
    });
    panel.append(relationList);

    if (record.stable) {
      const targets = records.filter(item => item.stable && item.ref !== record.ref);
      if (targets.length) {
        const target = h("select", { "aria-label": L("Pilih data terkait", "Choose related record") },
          h("option", { value: "", textContent: L("Pilih data...", "Choose a record...") }),
          ...targets.map(item => h("option", { value: item.ref, textContent: (kindLabels[item.type] || item.type) + " · " + (item.title || item.ref) })));
        const relation = h("select", { "aria-label": L("Jenis hubungan", "Relationship type") },
          ...memory.kinds.map(kind => h("option", { value: kind, textContent: relationLabels[kind] })));
        panel.append(h("div", { className: "nv-memory-add" }, target, relation,
          h("button", { type: "button", textContent: L("Hubungkan", "Link"), onclick: () => {
            if (!target.value) return;
            const result = memory.add(record.ref, target.value, relation.value, records);
            if (result.ok) showRelations(record);
            else if (window.showAlert) showAlert(result.reason === "duplicate"
              ? L("Hubungan ini sudah ada.", "This relationship already exists.")
              : L("Hubungan gagal disimpan. Periksa data dan ruang penyimpanan.", "Could not save relationship. Check data and available storage."));
          } })));
      } else {
        panel.append(h("p", { className: "nv-note", textContent: L("Belum ada record stabil lain untuk dihubungkan.", "No other stable records are available to link.") }));
      }
    } else {
      panel.append(h("p", { className: "nv-note", textContent: L("Data lama ini belum memiliki ID stabil, jadi tidak dapat dijadikan target relasi.", "This legacy record has no stable ID and cannot be linked.") }));
    }

    const staleCount = inspection.links.filter(link => link.dangling).length + inspection.issues.length;
    if (staleCount) panel.append(h("button", { type: "button", className: "nv-memory-clean", textContent: L("Bersihkan " + staleCount + " relasi rusak", "Clean " + staleCount + " invalid links"), onclick: () => {
      const result = memory.removeDangling(records);
      if (result.ok) showRelations(record);
      else if (window.showAlert) showAlert(L("Relasi rusak belum dapat dibersihkan.", "Could not clean invalid links."));
    } }));
  }

  input.addEventListener("input", () => {
    const q = input.value.trim().toLowerCase();
    list.replaceChildren();
    panel.hidden = true;
    if (!q) return;
    const hit = (...values) => values.some(value => String(value ?? "").toLowerCase().includes(q));
    const rows = recordsNow().filter(record => hit(record.title, record.text, record.type, record.ref)).slice(0, 50);
    if (!rows.length) {
      list.append(h("p", { className: "nv-note", textContent: L("Tidak ada hasil.", "No results.") }));
      return;
    }
    rows.forEach(record => {
      const row = h("div", { className: "nv-memory-result" },
        h("button", { type: "button", className: "nv-memory-open", onclick: () => { close(); go(({ task: "tasks", note: "notes", transaction: "finance", routine: "routine", goal: "home", priority: "home" })[record.type] || "home"); } },
          h("small", { textContent: kindLabels[record.type] || record.type }),
          h("span", { textContent: record.title || L("Tanpa judul", "Untitled") }),
          h("small", { textContent: record.text.slice(0, 90) || record.ref })),
        h("button", { type: "button", className: "nv-memory-manage", textContent: L("Relasi", "Links"), onclick: () => showRelations(record) }));
      list.append(row);
    });
  });
  document.body.append(ov);
  input.focus();
}

/* 4. aksi cepat di beranda */
const quick = h("div", { className: "nv-q" });
function renderQuick() {
  quick.replaceChildren(...[
    [L("Catat uang", "Add money"), "M4 7h16v10H4zM12 9.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5z", () => { go("finance"); setTimeout(() => window.openFinForm && openFinForm(), 160); }],
    [L("Tambah tugas", "Add task"), "M9 12l2 2 4-4M5 4h14v16H5z", () => { go("tasks"); setTimeout(() => window.openTaskModal && openTaskModal(), 160); }],
    [L("Mulai fokus", "Start focus"), "M12 8v4l3 2M12 3a9 9 0 100 18 9 9 0 000-18z", () => go("focus")],
    [L("Cari", "Search"), "M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4", openSearch]
  ].map(([label, d, fn]) => h("button", { type: "button", onclick: fn }, icon(d), h("span", { textContent: label }))));
}
$("#home .home-header").after(quick);

/* 5. cadangan otomatis harian, 3 hari terakhir */
function autoBackup() {
  const date = today();
  const list = ls("sh_auto", []);
  const safeList = Array.isArray(list) ? list.filter(b => b && /^\d{4}-\d{2}-\d{2}$/.test(b.d)) : [];
  const data = snap();
  if (data.__snapshotError) return;
  const fresh = { d: date, savedAt: new Date().toISOString(), data };
  const updated = [fresh, ...safeList.filter(b => b.d !== date)].slice(0, 3);
  try {
    localStorage.setItem("sh_auto", JSON.stringify(updated));
  } catch (error) {
    console.warn("Gagal menyimpan cadangan otomatis Orbit:", error);
  }
}
const bsec = h("section", { className: "set-sec fin-card" });
$("#settings").append(bsec);
function renderBackups() {
  const list = ls("sh_auto", []);
  bsec.replaceChildren(
    h("span", { className: "section-kicker", textContent: L("CADANGAN OTOMATIS", "AUTO BACKUP") }),
    h("p", { className: "nv-note", textContent: list.length ? L("Salinan harian, 3 hari terakhir. Melindungi dari salah hapus atau salah pulihkan, bukan dari aplikasi yang dihapus.", "Daily copies, last 3 days. Protects against mistakes, not against uninstalling the app.") : L("Belum ada salinan.", "No copies yet.") }),
    ...list.map(b => h("div", { className: "nv-row" }, h("span", { textContent: b.d }), h("button", { textContent: L("Pulihkan", "Restore"), onclick: async () => {
      if (!await showDialog({ title: L("Pulihkan salinan?", "Restore copy?"), message: L("Semua data diganti dengan salinan " + b.d + ".", "All data is replaced with the " + b.d + " copy."), confirmText: L("Pulihkan", "Restore"), danger: true })) return;
      if (typeof window.orbitRestoreSnapshot !== "function" || !window.orbitRestoreSnapshot(b.data)) {
        if (window.showAlert) showAlert(L("Cadangan tidak valid atau gagal dipulihkan. Data saat ini tetap dipertahankan.", "Backup is invalid or could not be restored. Current data is preserved."));
        return;
      }
      location.reload();
    } }))));
}
autoBackup();
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { autoBackup(); renderBackups(); }
});
window.addEventListener("pagehide", autoBackup);
addEventListener("prefs", () => { renderQuick(); renderBackups(); });

/* 3. input ramah jempol: chip tanggal dan kategori terakhir */
function chips() {
  document.querySelectorAll(".nv-chips").forEach(e => e.remove());
  const add = (inputId, opts) => {
    const trig = $(`[data-date-for="${inputId}"]`); if (!trig) return;
    trig.after(h("div", { className: "nv-chips" }, ...opts.map(([label, off]) => h("button", { type: "button", textContent: label, onclick: () => {
      const d = new Date(); d.setDate(d.getDate() + off);
      document.getElementById(inputId).value = dateKey(d); refreshDateTrigger(inputId); buzz(8);
    } }))));
  };
  add("task-date-input", [[L("Hari ini", "Today"), 0], [L("Besok", "Tomorrow"), 1], [L("Minggu depan", "Next week"), 7]]);
  add("fin-date-input", [[L("Hari ini", "Today"), 0], [L("Kemarin", "Yesterday"), -1]]);
}
const rf = window.renderFinCategoryGrid;
window.renderFinCategoryGrid = (type, sel) => rf(type, sel ?? ls("sh_lastcat", {})[type]);
$("#fin-form").addEventListener("submit", () => {
  const type = $('input[name="fin-type"]:checked')?.value, cat = $('input[name="fin-cat"]:checked')?.value;
  if (type && cat) localStorage.setItem("sh_lastcat", JSON.stringify({ ...ls("sh_lastcat", {}), [type]: cat }));
}, true);
addEventListener("prefs", chips);
chips();
renderQuick(); renderBackups();

/* 7. tombol Jeda, Lanjut, Stop di notifikasi: samakan keadaan timer JS dengan keputusan native */
async function applyNative() {
  const t = typeof Notifier !== "undefined" ? Notifier.timer() : null;
  if (!t || !t.takeCommand) return;
  let r; try { r = await t.takeCommand(); } catch { return; }
  if (!r || !r.cmd) return;
  if (r.cmd === "stop") return resetFocusTimer();
  focusRemaining = Math.max(1, Math.ceil((r.remainingMs || 0) / 1000));
  if (focusTick) clearInterval(focusTick);
  focusRunning = r.cmd === "resume";
  focusEndsAt = focusRunning ? r.endsAt : null;
  saveFocusSession(); renderFocusTimer();
  if (focusRunning) startFocusTick();
}
try { const t = Notifier.timer(); t && t.addListener && t.addListener("timerCommand", applyNative); } catch {}
document.addEventListener("visibilitychange", () => { if (!document.hidden) applyNative(); });
applyNative();
})();
