/* Target 90 hari + 3 prioritas harian (Home) dan pilihan tema/bahasa (Pengaturan). */
(() => {
const $ = s => document.querySelector(s);
const ls = (k, d) => window.OrbitDataCore ? (window.OrbitDataCore.read("schoolhub." + k, d) ?? d) : (() => { try { return JSON.parse(localStorage.getItem("schoolhub." + k)) ?? d } catch { return d } })();
const sv = (k, v) => {
  if (window.OrbitDataCore) {
    const ok = window.OrbitDataCore.write("schoolhub." + k, v);
    if (!ok) saveError();
    return ok;
  }
  try {
    localStorage.setItem("schoolhub." + k, JSON.stringify(v));
    return true;
  } catch (error) {
    console.warn("Gagal menyimpan data harian:", k, error);
    saveError();
    return false;
  }
};
const saveError = () => {
  if (typeof window.showAlert === "function") window.showAlert(L("Data tidak tersimpan. Periksa ruang penyimpanan perangkat.", "Data was not saved. Check available device storage."));
};
const removeSafe = key => {
  if (window.OrbitDataCore) {
    const ok = window.OrbitDataCore.remove(key);
    if (!ok) saveError();
    return ok;
  }
  try { localStorage.removeItem(key); return true; }
  catch (error) { console.warn("Gagal menghapus data harian:", key, error); saveError(); return false; }
};
const K = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const h = (t, a = {}, ...c) => { const e = document.createElement(t); Object.assign(e, a); e.append(...c); return e };
const icon = d => { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.innerHTML = d; return s };
const I = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16v4Z"/>',
  check: '<path d="m5 12 4 4L19 6"/>'
};

const card = h("section", { className: "dl" });
$("#home .home-header").after(card);
const sec = h("section", { className: "set-sec fin-card" });
$("#settings .fin-header").after(sec);

let editing = false;

function goalForm(g) {
  const title = h("input", { value: g ? g.title : "", maxLength: 80, placeholder: L("Satu target utama untuk 90 hari", "One main goal for 90 days") });
  const ident = h("input", { value: g ? g.id : "", maxLength: 80, placeholder: L("Aku orang yang...", "I am someone who...") });
  const save = () => {
    const t = title.value.trim();
    if (!t) { title.focus(); return; }
    const today = K(new Date());
    if (!sv("goal", g ? { ...g, title: t, id: ident.value.trim() } : { title: t, start: today, id: ident.value.trim() })) { saveError(); return; }
    editing = false; render();
  };
  title.addEventListener("keydown", e => { if (e.key === "Enter") save(); });
  const actions = h("div", { className: "dl-form-actions" });
  if (g) {
    actions.append(
      h("button", { type: "button", className: "dl-btn danger", textContent: L("Hapus", "Delete"), onclick: () => {
        if (confirm(L("Hapus target ini?", "Delete this goal?")) && removeSafe("schoolhub.goal")) { editing = false; render(); }
      } }),
      h("button", { type: "button", className: "dl-btn", textContent: L("Batal", "Cancel"), onclick: () => { editing = false; render(); } })
    );
  }
  actions.append(h("button", { type: "button", className: "dl-btn primary", textContent: g ? L("Simpan", "Save") : L("Mulai 90 hari", "Start 90 days"), onclick: save }));
  return h("div", { className: "dl-form" },
    h("span", { className: "section-kicker", textContent: L("TARGET 90 HARI", "90-DAY GOAL") }),
    title, ident, actions);
}

function goalRow(g, today) {
  const n = Math.max(1, Math.min(90, Math.floor((new Date(today + "T00:00") - new Date(g.start + "T00:00")) / 864e5) + 1));
  const note = n >= 90 ? L("Target 90 hari selesai!", "90-day goal complete!") : (g.id || L("Hari ke-" + n + " dari 90", "Day " + n + " of 90"));
  const edit = h("button", { type: "button", className: "dl-icon", title: L("Ubah target", "Edit goal"), onclick: () => { editing = true; render(); } });
  edit.setAttribute("aria-label", L("Ubah target", "Edit goal"));
  edit.append(icon(I.edit));
  return h("div", {},
    h("div", { className: "dl-top" },
      h("div", { className: "dl-n" }, h("b", { textContent: n }), h("span", { textContent: "/90" })),
      h("div", { className: "dl-goal" }, h("strong", { textContent: g.title }), h("small", { textContent: note })),
      edit),
    h("i", { className: "dl-bar" }, h("u", { style: "width:" + (n / .9) + "%" })),
    n >= 90 ? h("button", { type: "button", className: "dl-btn primary", textContent: L("Mulai target baru", "Start a new goal"), onclick: () => { if (removeSafe("schoolhub.goal")) render(); } }) : "");
}

/* Migrate before the first render. One Data Core write stores IDs and counter together. */
(function migratePriorityIds() {
  if (!window.OrbitRecords) return;
  const migration = OrbitRecords.migratePriorities(ls("top3", null));
  if (migration.changed) sv("top3", migration.value);
})();

function priorities(items, today, initialNextId, previousValue) {
  let nextId = Number.isSafeInteger(initialNextId) && initialNextId >= 0 ? initialNextId : 0;
  const previous = previousValue && typeof previousValue === "object" && !Array.isArray(previousValue) ? previousValue : {};
  const save = refocus => {
    if (!sv("top3", { ...previous, d: today, items, nextId })) return;
    render();
    if (refocus) setTimeout(() => { const i = card.querySelector(".dl-add input"); if (i) i.focus(); }, 30);
  };
  const doneN = items.filter(x => x.done).length;
  const list = h("ul", { className: "dl-l" }, ...items.map((x, j) => {
    const box = h("input", { type: "checkbox", checked: x.done, onchange: e => { x.done = e.target.checked; save(false); } });
    box.setAttribute("aria-label", x.t);
    const del = h("button", { type: "button", className: "dl-icon", onclick: () => { items.splice(j, 1); save(false); } });
    del.setAttribute("aria-label", L("Hapus", "Delete"));
    del.append(icon(I.close));
    return h("li", { className: x.done ? "on" : "" },
      h("label", { className: "dl-check" }, box, h("i", {}, icon(I.check))),
      h("span", { textContent: x.t }), del);
  }));
  const wrap = h("div", { className: "dl-pri" },
    h("div", { className: "dl-sub" },
      h("span", { textContent: L("Prioritas hari ini", "Today's priorities") }),
      h("span", { textContent: items.length ? doneN + "/" + items.length : "" })),
    list);
  if (items.length < 3) {
    const add = () => {
      const v = inp.value.trim();
      if (!v) return;
      const id = window.OrbitRecords ? OrbitRecords.nextPriorityId(today, items, nextId) : null;
      if (!id) { saveError(); return; }
      const number = Number(id.slice(id.lastIndexOf("-") + 1));
      items.push({ id, t: v, done: false });
      nextId = number + 1;
      save(true);
    };
    const inp = h("input", { maxLength: 80, placeholder: L("Tambah prioritas", "Add a priority"), onkeydown: e => { if (e.key === "Enter") add(); } });
    const btn = h("button", { type: "button", className: "dl-icon dl-plus", onclick: add });
    btn.setAttribute("aria-label", L("Tambah", "Add"));
    btn.append(icon(I.plus));
    wrap.append(h("div", { className: "dl-add" }, inp, btn));
  }
  return wrap;
}

function render() {
  const g = ls("goal", null), t3 = ls("top3", {}), today = K(new Date());
  const items = t3.d === today && Array.isArray(t3.items) ? t3.items : [];
  card.replaceChildren();
  card.append(!g || editing ? goalForm(g) : goalRow(g, today));
  if (g && !editing) card.append(priorities(items, today, t3.nextId, t3));
}

function renderSet() {
  const seg = (k, d, o) => h("div", { className: "seg", role: "group" },
    ...o.map(([v, l]) => h("button", { type: "button", textContent: l, className: (prefs()[k] || d) === v ? "on" : "", onclick: () => setPref(k, v) })));
  sec.replaceChildren(
    h("div", { className: "fin-card-head" }, h("div", {},
      h("span", { className: "section-kicker", textContent: L("TAMPILAN", "APPEARANCE") }),
      h("h2", { textContent: L("Tema dan bahasa", "Theme and language") }))),
    h("span", { className: "dl-set-label", textContent: L("Tema", "Theme") }),
    seg("theme", "auto", [["auto", L("Otomatis", "Auto")], ["light", L("Terang", "Light")], ["dark", L("Gelap", "Dark")]]),
    h("span", { className: "dl-set-label", textContent: L("Bahasa", "Language") }),
    seg("lang", "id", [["id", "Indonesia"], ["en", "English"]]));
}

addEventListener("prefs", () => { render(); renderSet(); });
document.addEventListener("visibilitychange", () => { if (!document.hidden) render(); });
render(); renderSet();
})();
