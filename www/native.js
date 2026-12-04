(() => {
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
  const close = () => ov.remove();
  const ov = h("div", { className: "nv-search" }, h("div", { className: "nv-sheet" }, h("div", { className: "nv-bar" }, input, h("button", { textContent: L("Tutup", "Close"), onclick: close })), list));
  ov.addEventListener("click", e => { if (e.target === ov) close(); });
  input.addEventListener("input", () => {
    const q = input.value.trim().toLowerCase(); list.replaceChildren(); if (!q) return;
    const hit = (...v) => v.some(s => String(s ?? "").toLowerCase().includes(q));
    const records = key => { const value = ls(key, []); return Array.isArray(value) ? value : []; };
    const rows = [
      ...records("schoolhub.tasks").filter(t => hit(t.title, t.subject)).map(t => ["tasks", L("Tugas", "Task"), t.title, t.subject]),
      ...records("schoolhub.notes").filter(n => hit(n.title, n.content, n.body, n.text)).map(n => ["notes", L("Catatan", "Note"), n.title || L("Tanpa judul", "Untitled"), String(n.content || n.body || n.text || "").slice(0, 60)]),
      ...records("schoolhub.transactions").filter(x => hit(x.note, x.title, x.category, x.amount)).map(x => ["finance", L("Uang", "Money"), x.note || x.title || x.category || "Transaksi", "Rp " + Number(x.amount).toLocaleString("id-ID")]),
      ...records("schoolhub.routines").filter(x => hit(x.name, x.cat, x.time)).map(x => ["routine", L("Rutinitas", "Routine"), x.name || L("Rutinitas", "Routine"), [x.time, x.cat].filter(Boolean).join(" · ")]),
      ...(() => {
        const goal = ls("schoolhub.goal", null);
        return goal && typeof goal === "object" && hit(goal.title, goal.id)
          ? [["home", L("Target", "Goal"), goal.title, goal.id || L("Target 90 hari", "90-day goal")]]
          : [];
      })(),
      ...(() => {
        const top3 = ls("schoolhub.top3", {});
        return top3 && typeof top3 === "object" && Array.isArray(top3.items)
          ? top3.items.filter(x => hit(x.t)).map(x => ["home", L("Prioritas", "Priority"), x.t, top3.d || ""])
          : [];
      })()
    ].slice(0, 30);
    list.append(...(rows.length ? rows.map(([pg, kind, t, sub]) => h("button", { onclick: () => { close(); go(pg); } }, h("small", { textContent: kind }), h("span", { textContent: t }), h("small", { textContent: sub || "" }))) : [h("p", { className: "nv-note", textContent: L("Tidak ada hasil.", "No results.") })]));
  });
  document.body.append(ov); input.focus();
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
