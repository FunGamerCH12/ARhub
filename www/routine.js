/* =====================================
   RUTINITAS - PROGRAM HARIAN, STREAK, PENGINGAT
   Dimuat sebelum app.js. Semua fungsi baru dipanggil dari app.js
   saat runtime, jadi urutan ini aman.
===================================== */

const RT_KEYS = {
  items: "schoolhub.routines",
  log: "schoolhub.routineLog",
  meta: "schoolhub.routineMeta"
};

const RT_THRESHOLD = 0.8;        // hari dianggap berhasil bila >= 80% selesai
const RT_REST_PER_WEEK = 2;      // jatah hari istirahat per minggu
const RT_MILESTONES = [3, 7, 14, 30, 100];
const RT_STREAK_HOUR = 20;       // pengingat streak terancam, jam 20:00
const RT_ID_BASE = 10000;        // rentang ID notifikasi rutinitas
const RT_STREAK_NOTIF_ID = 9001;
const RT_SNOOZE_BASE = 8000;

const RT_ICON = {
  makan: '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10"/><path d="M17 3c-2 1.5-3 4-3 7h3v11"/>',
  istirahat: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/>',
  olahraga: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
  ibadah: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="M19 17v4M17 19h4"/>',
  lainnya: '<rect x="4" y="4" width="16" height="16" rx="5"/><path d="M9 12h6"/>',
  flame: '<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 .3 1.3 1 2 2 2-1-3-.5-5.5 1-8Z"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0V4Z"/><path d="M8 6H5v1a3 3 0 0 0 3 3M16 6h3v1a3 3 0 0 1-3 3M12 13v4M9 20h6M10 17h4"/>'
};

const RT_CATS = {
  makan: { label: "Makan", color: "#FFB86B" },
  istirahat: { label: "Istirahat", color: "#8B9CFF" },
  olahraga: { label: "Olahraga", color: "#5EE0A0" },
  ibadah: { label: "Ibadah", color: "#B18CFF" },
  lainnya: { label: "Lainnya", color: "#9AA0B4" }
};
const RT_CAT_ORDER = ["makan", "istirahat", "olahraga", "ibadah", "lainnya"];

const RT_DAY_SHORT = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"]; // indeks = getDay()
const RT_WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];                             // Senin ... Minggu

const RT_TEMPLATES = {
  sekolah: {
    label: "Hari sekolah",
    items: [
      { time: "05:00", name: "Ibadah pagi", cat: "ibadah", days: [1, 2, 3, 4, 5] },
      { time: "05:30", name: "Peregangan pagi", cat: "olahraga", days: [1, 2, 3, 4, 5] },
      { time: "06:15", name: "Sarapan", cat: "makan", days: [1, 2, 3, 4, 5] },
      { time: "12:30", name: "Makan siang", cat: "makan", days: [1, 2, 3, 4, 5] },
      { time: "15:30", name: "Istirahat sore 20 menit", cat: "istirahat", days: [1, 2, 3, 4, 5] },
      { time: "16:30", name: "Olahraga sore", cat: "olahraga", days: [2, 4, 6] },
      { time: "18:30", name: "Makan malam", cat: "makan", days: [1, 2, 3, 4, 5] },
      { time: "19:30", name: "Belajar atau PR", cat: "lainnya", days: [1, 2, 3, 4, 5] },
      { time: "21:30", name: "Siap tidur, jauhkan HP", cat: "istirahat", days: [0, 1, 2, 3, 4] },
      { time: "22:00", name: "Tidur", cat: "istirahat", days: [0, 1, 2, 3, 4] }
    ]
  },
  libur: {
    label: "Hari libur",
    items: [
      { time: "07:30", name: "Sarapan", cat: "makan", days: [0, 6] },
      { time: "08:00", name: "Olahraga pagi", cat: "olahraga", days: [0, 6] },
      { time: "12:30", name: "Makan siang", cat: "makan", days: [0, 6] },
      { time: "14:00", name: "Istirahat siang", cat: "istirahat", days: [0, 6] },
      { time: "18:30", name: "Makan malam", cat: "makan", days: [0, 6] },
      { time: "22:30", name: "Tidur", cat: "istirahat", days: [5, 6] }
    ]
  }
};

const RT_BREAK_TIPS = [
  "Minum segelas air putih.",
  "Peregangan leher dan bahu selama satu menit.",
  "Pandangi objek yang jauh selama 20 detik untuk mengistirahatkan mata.",
  "Berdiri dan berjalan sebentar, jauhkan dulu dari layar.",
  "Tarik napas dalam empat kali, pelan-pelan."
];

let rtSelected = null;     // tanggal terpilih di halaman Rutinitas (YYYY-MM-DD)
let rtEditId = null;
let rtSyncTimer = null;

/* ---------- Util ---------- */

function rtEsc(value) {
  return String(value).replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[ch]);
}

function rtSvg(inner, cls = "") {
  return `<svg viewBox="0 0 24 24" class="${cls}" aria-hidden="true">${inner}</svg>`;
}

function rtAddDays(date, n) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
}

function rtWeekOf(date) {
  const monday = rtAddDays(date, -((date.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => rtAddDays(monday, i));
}

function rtMinutes(time) {
  const [h, m] = String(time).split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function rtUid() {
  return "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function rtTodayKey() {
  return dateKey(new Date());
}

/* ---------- Data ---------- */

function rtItems() {
  const raw = readStorage(RT_KEYS.items, []);
  if (!Array.isArray(raw)) return [];

  const seenIds = new Set();
  const seenNids = new Set();
  return raw.slice(0, 500).filter(it => {
    if (!it || typeof it !== "object" || Array.isArray(it)) return false;
    const id = String(it.id ?? "");
    const name = typeof it.name === "string" ? it.name.trim() : "";
    const time = typeof it.time === "string" ? it.time : "";
    const nid = Number(it.nid);
    const valid =
      /^[A-Za-z0-9_-]{1,80}$/.test(id) &&
      name.length > 0 && name.length <= 80 &&
      /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time) &&
      Array.isArray(it.days) && it.days.length > 0 && it.days.length <= 7 &&
      it.days.every(day => Number.isInteger(day) && day >= 0 && day <= 6) &&
      new Set(it.days).size === it.days.length &&
      RT_CAT_ORDER.includes(it.cat) &&
      typeof it.remind === "boolean" &&
      typeof it.created === "string" && Boolean(parseLocalDate(it.created)) &&
      Number.isSafeInteger(nid) && nid > 0 && nid <= 200000000 &&
      !seenIds.has(id) && !seenNids.has(nid);

    if (!valid) return false;
    seenIds.add(id);
    seenNids.add(nid);
    return true;
  });
}

function rtLog() {
  const raw = readStorage(RT_KEYS.log, {});
  return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
}

function rtMeta() {
  const raw = readStorage(RT_KEYS.meta, {});
  const meta = raw && typeof raw === "object" ? raw : {};
  return {
    nextNid: Number(meta.nextNid) > 0 ? Number(meta.nextNid) : 1,
    best: Number(meta.best) || 0,
    badges: meta.badges && typeof meta.badges === "object" ? meta.badges : {}
  };
}

function rtSaveItems(list) {
  if (!writeStorage(RT_KEYS.items, list)) {
    showAlert("Rutinitas belum bisa disimpan. Periksa ruang penyimpanan.");
    return false;
  }
  return true;
}

function rtSaveLog(log) {
  if (!writeStorage(RT_KEYS.log, log)) {
    showAlert("Centang belum bisa disimpan. Periksa ruang penyimpanan.");
    return false;
  }
  return true;
}

/* ---------- Perhitungan hari & streak ---------- */

// state: ok (>=80%), miss, rest (jatah istirahat), none (tidak ada jadwal)
function rtDayInfo(key, date, cat, items, log) {
  const day = log[key] || {};
  const done = day.done || {};
  const skip = day.skip || {};

  const sched = items.filter(it =>
    it.created <= key &&
    it.days.includes(date.getDay()) &&
    (!cat || it.cat === cat)
  ).sort((a, b) => rtMinutes(a.time) - rtMinutes(b.time));

  const eligible = sched.filter(it => !skip[it.id]);
  const doneCount = eligible.filter(it => done[it.id]).length;
  const need = Math.ceil(eligible.length * RT_THRESHOLD - 1e-9);

  let state = "none";
  if (day.rest) state = "rest";
  else if (eligible.length) state = doneCount >= need ? "ok" : "miss";

  return {
    state,
    sched,
    done: doneCount,
    total: eligible.length,
    need,
    ratio: eligible.length ? doneCount / eligible.length : 0
  };
}

function rtStreak(cat, items, log) {
  if (!items.length) return { current: 0, best: 0 };

  const earliest = items.reduce((min, it) => (it.created < min ? it.created : min), "9999-99-99");
  let start = parseLocalDate(earliest);
  if (!start) return { current: 0, best: 0 };

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayKey = dateKey(today);
  const limit = rtAddDays(today, -800);
  if (start < limit) start = limit;

  let run = 0;
  let best = 0;

  for (let d = start; d <= today; d = rtAddDays(d, 1)) {
    const key = dateKey(d);
    const info = rtDayInfo(key, d, cat, items, log);

    if (info.state === "ok") {
      run += 1;
      if (run > best) best = run;
    } else if (info.state === "miss" && key !== todayKey) {
      run = 0; // hari ini yang belum tercapai belum memutus streak
    }
  }

  return { current: run, best };
}

function rtRestUsed(log, date) {
  return rtWeekOf(date).filter(d => (log[dateKey(d)] || {}).rest).length;
}

/* ---------- Lencana ---------- */

function rtCelebrate(days) {
  if (navigator.vibrate) navigator.vibrate([20, 40, 20]);

  const el = document.createElement("div");
  el.className = "rt-celebrate";
  el.innerHTML = `
    <div class="rt-cel-ico">${rtSvg(RT_ICON.flame)}</div>
    <div class="rt-cel-text"><strong>Streak ${days} hari!</strong><span>Lencana baru terbuka. Pertahankan ya.</span></div>
  `;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add("show"));

  const close = () => {
    el.classList.remove("show");
    setTimeout(() => el.remove(), 350);
  };
  el.addEventListener("click", close);
  setTimeout(close, 3600);
}

function rtCheckBadges(current) {
  const meta = rtMeta();
  const fresh = [];
  let changed = false;

  RT_MILESTONES.forEach(m => {
    if (current >= m && !meta.badges[m]) {
      meta.badges[m] = dateKey();
      fresh.push(m);
      changed = true;
    }
  });

  if (current > meta.best) {
    meta.best = current;
    changed = true;
  }

  if (changed) writeStorage(RT_KEYS.meta, meta);
  fresh.forEach((m, i) => setTimeout(() => rtCelebrate(m), i * 3800));
  return meta;
}

/* ---------- Render: halaman Rutinitas ---------- */

function rtSelectedKey() {
  if (!rtSelected) rtSelected = rtTodayKey();
  return rtSelected;
}

function renderRoutine() {
  if (!document.getElementById("rt-timeline")) return;
  rtSelectedKey();
  rtRenderStreakCard();
  rtRenderTimeline();
  rtRenderExtras();
  rtRenderSummary();
  rtRenderHeatmap();
}

// full=true bila daftar kegiatan berubah (jadwal ulang semua pengingat)
function rtRefresh(full = false) {
  if (currentPage === "routine") renderRoutine();
  updateRoutineHome();
  updateRoutineMoreCaption();
  rtScheduleSync(full);
}

function rtRenderStreakCard() {
  const el = document.getElementById("rt-streak-card");
  if (!el) return;

  const items = rtItems();
  const log = rtLog();
  const total = rtStreak(null, items, log);
  const meta = rtCheckBadges(total.current);
  const best = Math.max(meta.best, total.best);

  const todayKey = rtTodayKey();
  const todayInfo = rtDayInfo(todayKey, new Date(), null, items, log);

  let note;
  if (!items.length) {
    note = "Tambahkan kegiatan pertamamu untuk mulai membangun streak.";
  } else if (todayInfo.state === "rest") {
    note = "Hari ini istirahat. Streak tetap aman.";
  } else if (todayInfo.state === "none") {
    note = "Tidak ada jadwal hari ini. Streak tetap aman.";
  } else if (todayInfo.state === "ok") {
    note = "Streak hari ini sudah aman. Mantap!";
  } else {
    const left = todayInfo.need - todayInfo.done;
    note = `Selesaikan ${left} kegiatan lagi hari ini untuk ${total.current > 0 ? "menjaga" : "memulai"} streak.`;
  }
  if (items.length && total.current === 0 && best > 0 && todayInfo.state === "miss") {
    note += ` Kejar rekormu: ${best} hari.`;
  }

  const selected = rtSelectedKey();
  const week = rtWeekOf(new Date()).map(d => {
    const key = dateKey(d);
    const info = rtDayInfo(key, d, null, items, log);
    const future = key > todayKey;
    const pct = info.state === "ok" ? 100 : Math.round(info.ratio * 100);
    const cls = [
      "rt-day",
      info.state,
      future ? "future" : "",
      key === todayKey ? "today" : "",
      key === selected ? "selected" : ""
    ].filter(Boolean).join(" ");
    const inner = info.state === "rest"
      ? rtSvg(RT_ICON.istirahat)
      : info.state === "ok" ? rtSvg(RT_ICON.check) : `<b>${d.getDate()}</b>`;
    return `
      <button type="button" class="${cls}" data-rt-date="${key}" style="--p:${pct}" aria-label="${DAYS[d.getDay()]} ${d.getDate()}">
        <small>${RT_DAY_SHORT[d.getDay()]}</small>
        <span class="rt-ring">${inner}</span>
      </button>`;
  }).join("");

  el.innerHTML = `
    <div class="rt-streak-top">
      <div class="rt-flame ${total.current > 0 ? "lit" : ""}">${rtSvg(RT_ICON.flame)}</div>
      <div class="rt-streak-main">
        <strong>${total.current}</strong>
        <span>hari berturut-turut</span>
      </div>
      <div class="rt-best"><small>REKOR</small><b>${best}</b></div>
    </div>
    <p class="rt-streak-note">${rtEsc(note)}</p>
    <div class="rt-week">${week}</div>
  `;
}

function rtRenderTimeline() {
  const list = document.getElementById("rt-timeline");
  if (!list) return;

  const items = rtItems();
  const log = rtLog();
  const key = rtSelectedKey();
  const date = parseLocalDate(key) || new Date();
  const todayKey = rtTodayKey();
  const isToday = key === todayKey;
  const isFuture = key > todayKey;
  const info = rtDayInfo(key, date, null, items, log);
  const day = log[key] || {};
  const done = day.done || {};
  const skip = day.skip || {};

  const kicker = isToday
    ? "HARI INI"
    : `${DAYS[date.getDay()]}, ${date.getDate()} ${MONTHS[date.getMonth()].slice(0, 3)}`.toUpperCase();
  document.getElementById("rt-day-kicker").textContent = kicker;

  const title = document.getElementById("rt-day-title");
  const bar = document.getElementById("rt-day-bar");
  const barWrap = document.getElementById("rt-day-progress");

  if (day.rest) {
    title.textContent = "Hari istirahat";
  } else if (info.total) {
    title.textContent = `${info.done} dari ${info.total} selesai`;
  } else {
    title.textContent = items.length ? "Tidak ada jadwal" : "Belum ada kegiatan";
  }
  bar.style.width = `${Math.round(info.ratio * 100)}%`;
  barWrap.hidden = !info.total;

  if (!items.length) {
    list.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">${rtSvg(RT_ICON.flame)}</div>
        <strong>Belum ada program harian</strong>
        <p>Mulai dari template, lalu sesuaikan jam dan hari sesuai kebiasaanmu.</p>
        <div class="rt-empty-actions">
          <button type="button" class="small-action" data-rt-template="sekolah">Template hari sekolah</button>
          <button type="button" class="small-action" data-rt-template="libur">Template hari libur</button>
        </div>
      </div>`;
    rtRenderTasksDue(key);
    return;
  }

  if (!info.sched.length) {
    list.innerHTML = `
      <div class="empty-state">
        <strong>Tidak ada kegiatan terjadwal</strong>
        <p>Hari ini bebas. Kamu bisa menambah kegiatan lewat tombol di bawah.</p>
      </div>`;
    rtRenderTasksDue(key);
    return;
  }

  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const nextItem = isToday
    ? info.sched.find(it => !done[it.id] && !skip[it.id] && rtMinutes(it.time) >= nowMin)
    : null;

  list.innerHTML = info.sched.map(it => {
    const cat = RT_CATS[it.cat] || RT_CATS.lainnya;
    const isDone = Boolean(done[it.id]);
    const isSkip = Boolean(skip[it.id]);
    const late = !isDone && !isSkip && (isToday ? rtMinutes(it.time) < nowMin : !isFuture);

    const cls = ["rt-row"];
    if (isDone) cls.push("is-done");
    else if (isSkip) cls.push("is-skipped");
    else if (nextItem && nextItem.id === it.id) cls.push("is-next");
    else if (late) cls.push("is-late");

    const sub = [cat.label];
    if (it.remind) sub.push("pengingat");
    if (isSkip) sub.push("dilewati");
    if (nextItem && nextItem.id === it.id) sub.push("berikutnya");

    let actions = "";
    if (late) {
      actions = `<div class="rt-late-actions">
        ${isToday ? `<button type="button" data-rt-act="snooze" data-id="${rtEsc(it.id)}">Tunda 30 menit</button>` : ""}
        <button type="button" data-rt-act="skip" data-id="${rtEsc(it.id)}">Lewati</button>
      </div>`;
    }

    return `
      <div class="${cls.join(" ")}" style="--c:${cat.color}">
        <div class="rt-time">${rtEsc(it.time)}</div>
        <div class="rt-rail"><span class="rt-node"></span></div>
        <div class="rt-body">
          <div class="rt-card">
            <button type="button" class="rt-card-main" data-rt-edit="${rtEsc(it.id)}" aria-label="Ubah ${rtEsc(it.name)}">
              <i class="rt-ico">${rtSvg(RT_ICON[it.cat] || RT_ICON.lainnya)}</i>
              <span class="rt-text"><strong>${rtEsc(it.name)}</strong><small>${sub.join(" · ")}</small></span>
            </button>
            <button type="button" class="rt-check ${isDone ? "checked" : ""}" data-rt-act="toggle" data-id="${rtEsc(it.id)}"
              aria-pressed="${isDone}" aria-label="${isDone ? "Tandai belum selesai" : "Tandai selesai"}" ${isFuture ? "disabled" : ""}>
              ${isDone ? rtSvg(RT_ICON.check) : ""}
            </button>
          </div>
          ${actions}
        </div>
      </div>`;
  }).join("");

  rtRenderTasksDue(key);
}

function rtRenderTasksDue(key) {
  const box = document.getElementById("rt-tasks-due");
  if (!box) return;

  let tasks = [];
  try {
    const stored = readStorage("schoolhub.tasks", []);
    tasks = (Array.isArray(stored) ? stored : []).filter(t => !t.completed && t.dueDate === key);
  } catch (error) {
    tasks = [];
  }

  if (!tasks.length) {
    box.hidden = true;
    box.innerHTML = "";
    return;
  }

  box.hidden = false;
  box.innerHTML = `
    <span class="rt-due-title">TENGGAT TUGAS</span>
    ${tasks.slice(0, 4).map(t => `
      <button type="button" class="rt-due-item" data-go="tasks">
        ${rtSvg('<path d="M8 4h12v16H4V4h4Z"/><path d="M8 2v4M16 2v4M4 9h16"/>')}
        <span>${rtEsc(t.title || "Tugas")}</span>
      </button>`).join("")}
    ${tasks.length > 4 ? `<small>+${tasks.length - 4} tugas lain</small>` : ""}
  `;
}

function rtRenderExtras() {
  const el = document.getElementById("rt-extras");
  if (!el) return;

  const items = rtItems();
  const log = rtLog();
  const meta = rtMeta();
  const total = rtStreak(null, items, log);
  const key = rtSelectedKey();
  const date = parseLocalDate(key) || new Date();
  const isFuture = key > rtTodayKey();
  const used = rtRestUsed(log, date);
  const isRest = Boolean((log[key] || {}).rest);

  const cats = RT_CAT_ORDER
    .filter(cat => items.some(it => it.cat === cat))
    .map(cat => {
      const s = rtStreak(cat, items, log);
      const c = RT_CATS[cat];
      return `<div class="rt-chip" style="--c:${c.color}">
        <i>${rtSvg(RT_ICON[cat])}</i>
        <span><strong>${s.current}</strong><small>${c.label}</small></span>
      </div>`;
    }).join("");

  const next = RT_MILESTONES.find(m => m > total.current);
  const badges = RT_MILESTONES.map(m => {
    const earned = Boolean(meta.badges[m]);
    return `<div class="rt-badge ${earned ? "earned" : ""}" title="${m} hari">
      ${rtSvg(RT_ICON.trophy)}<b>${m}</b>
    </div>`;
  }).join("");

  const dots = Array.from({ length: RT_REST_PER_WEEK }, (_, i) =>
    `<i class="${i < used ? "used" : ""}"></i>`).join("");
  const dayName = key === rtTodayKey() ? "hari ini" : `${DAYS[date.getDay()]}`;

  el.innerHTML = `
    ${cats ? `
    <div class="rt-block">
      <span class="section-kicker">STREAK PER KATEGORI</span>
      <div class="rt-chips">${cats}</div>
    </div>` : ""}

    <div class="rt-block">
      <span class="section-kicker">LENCANA</span>
      <div class="rt-badges">${badges}</div>
      <p class="fin-hint">${next ? `Berikutnya: ${next} hari (tinggal ${next - total.current} hari lagi).` : "Semua lencana sudah terbuka. Luar biasa!"}</p>
    </div>

    <div class="rt-block">
      <span class="section-kicker">JATAH ISTIRAHAT MINGGU INI</span>
      <div class="rt-rest-row">
        <div class="rt-rest-dots" aria-label="${used} dari ${RT_REST_PER_WEEK} terpakai">${dots}</div>
        <button type="button" class="set-btn" id="rt-rest-btn" ${isFuture ? "disabled" : ""}>
          ${isRest ? `Batalkan istirahat ${dayName}` : `Istirahat untuk ${dayName}`}
        </button>
      </div>
      <p class="fin-hint">Hari istirahat tidak menambah streak, tapi juga tidak memutusnya. Cocok untuk saat sakit atau ada acara.</p>
    </div>
  `;
}

function rtRenderSummary() {
  const el = document.getElementById("rt-summary");
  if (!el) return;

  const items = rtItems();
  const log = rtLog();
  const todayKey = rtTodayKey();
  const week = rtWeekOf(new Date()).filter(d => dateKey(d) <= todayKey);

  const rows = RT_CAT_ORDER.filter(cat => items.some(it => it.cat === cat)).map(cat => {
    let done = 0;
    let total = 0;
    week.forEach(d => {
      const info = rtDayInfo(dateKey(d), d, cat, items, log);
      if (info.state === "rest") return;
      done += info.done;
      total += info.total;
    });
    if (!total) return "";
    const c = RT_CATS[cat];
    const pct = Math.round(done / total * 100);
    return `
      <div class="rt-sum-row" style="--c:${c.color}">
        <i>${rtSvg(RT_ICON[cat])}</i>
        <div class="rt-sum-main">
          <div class="rt-sum-line"><strong>${c.label}</strong><span>${done}/${total}</span></div>
          <div class="rt-sum-track"><i style="width:${pct}%"></i></div>
        </div>
      </div>`;
  }).join("");

  el.innerHTML = rows || '<p class="fin-empty-line">Belum ada data minggu ini.</p>';
}

function rtRenderHeatmap() {
  const el = document.getElementById("rt-heatmap");
  if (!el) return;

  const items = rtItems();
  const log = rtLog();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const start = rtAddDays(today, -89);
  const lead = (start.getDay() + 6) % 7; // kolom pertama dimulai hari Senin

  const cells = [];
  for (let i = 0; i < lead; i++) cells.push('<i class="hm pad"></i>');
  for (let d = start; d <= today; d = rtAddDays(d, 1)) {
    const key = dateKey(d);
    cells.push(`<i class="hm ${rtDayInfo(key, d, null, items, log).state}" title="${key}"></i>`);
  }
  el.innerHTML = cells.join("");
}

/* ---------- Render: Home, Lainnya, Fokus ---------- */

function updateRoutineHome() {
  const body = document.getElementById("rt-home-body");
  if (!body) return;

  const items = rtItems();
  if (!items.length) {
    body.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">${rtSvg(RT_ICON.flame)}</div>
        <strong>Belum ada program harian</strong>
        <p>Atur pola makan, istirahat, dan olahraga, lalu bangun streak-mu.</p>
        <button class="small-action" data-go="routine">Atur rutinitas</button>
      </div>`;
    return;
  }

  const log = rtLog();
  const total = rtStreak(null, items, log);
  rtCheckBadges(total.current);

  const info = rtDayInfo(rtTodayKey(), new Date(), null, items, log);
  const day = log[rtTodayKey()] || {};
  const done = day.done || {};
  const skip = day.skip || {};
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();

  let label = "BERIKUTNYA";
  let name;

  if (info.state === "rest") {
    label = "HARI INI";
    name = "Hari istirahat";
  } else if (!info.sched.length) {
    label = "HARI INI";
    name = "Tidak ada jadwal";
  } else {
    const next = info.sched.find(it => !done[it.id] && !skip[it.id] && rtMinutes(it.time) >= nowMin);
    if (next) {
      name = `${next.time} · ${next.name}`;
    } else if (info.state === "ok") {
      label = "SELESAI";
      name = "Semua beres untuk hari ini";
    } else {
      label = "TERLEWAT";
      name = "Masih bisa dikejar sebelum tidur";
    }
  }

  const pct = Math.round(info.ratio * 100);
  body.innerHTML = `
    <button type="button" class="rt-home-card" data-go="routine">
      <div class="rt-home-streak ${total.current > 0 ? "lit" : ""}">
        ${rtSvg(RT_ICON.flame)}
        <b>${total.current}</b>
        <small>hari</small>
      </div>
      <div class="rt-home-main">
        <span class="rt-home-label">${label}</span>
        <strong>${rtEsc(name)}</strong>
        <div class="rt-progress"><span style="width:${pct}%"></span><i class="rt-tick"></i></div>
        <small>${info.total ? `${info.done}/${info.total} selesai hari ini` : "Streak tetap aman hari ini"}</small>
      </div>
    </button>`;
}

function updateRoutineMoreCaption() {
  const caption = document.getElementById("more-routine-caption");
  if (!caption) return;

  const items = rtItems();
  if (!items.length) {
    caption.textContent = "Atur makan, istirahat, dan olahraga";
    return;
  }

  const log = rtLog();
  const info = rtDayInfo(rtTodayKey(), new Date(), null, items, log);
  const streak = rtStreak(null, items, log).current;
  caption.textContent = info.total
    ? `${info.done}/${info.total} hari ini · streak ${streak}`
    : `Streak ${streak} hari`;
}

// Saran saat Pomodoro masuk fase istirahat
function rtRenderFocusHint() {
  const box = document.getElementById("rt-focus-hint");
  if (!box) return;

  if (typeof focusMode === "undefined" || focusMode === "work") {
    box.hidden = true;
    return;
  }

  const items = rtItems();
  const log = rtLog();
  const todayKey = rtTodayKey();
  const info = rtDayInfo(todayKey, new Date(), null, items, log);
  const day = log[todayKey] || {};
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();

  const soon = info.sched.find(it => {
    const m = rtMinutes(it.time);
    return !(day.done || {})[it.id] && !(day.skip || {})[it.id] && m >= nowMin && m - nowMin <= 90;
  });

  const long = focusMode === "long";
  const tip = long
    ? "Istirahat panjang: berdiri, jalan sebentar, atau peregangan ringan."
    : RT_BREAK_TIPS[(Number(focusCycle) || 0) % RT_BREAK_TIPS.length];

  box.hidden = false;
  box.innerHTML = `
    ${rtSvg(RT_ICON.istirahat)}
    <div>
      <strong>Saran istirahat</strong>
      <p>${rtEsc(tip)}</p>
      ${soon ? `<small>Berikutnya di rutinitas: ${rtEsc(soon.name)} pukul ${rtEsc(soon.time)}</small>` : ""}
    </div>`;
}

/* ---------- Aksi centang, lewati, tunda, istirahat ---------- */

function rtMutateDay(key, mutator) {
  const log = rtLog();
  const day = log[key] && typeof log[key] === "object" ? log[key] : {};
  day.done = day.done || {};
  day.skip = day.skip || {};
  mutator(day);
  if (!Object.keys(day.done).length) delete day.done;
  if (!Object.keys(day.skip).length) delete day.skip;
  if (!day.done && !day.skip && !day.rest) delete log[key];
  else log[key] = day;
  return rtSaveLog(log);
}

function rtToast(text) {
  const el = document.createElement("div");
  el.className = "rt-toast";
  el.textContent = text;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add("show"));
  setTimeout(() => {
    el.classList.remove("show");
    setTimeout(() => el.remove(), 300);
  }, 2200);
}

async function rtSnooze(id) {
  const item = rtItems().find(it => it.id === id);
  if (!item) return;
  if (!item.remind || !rtRemindEnabled()) {
    rtToast("Pengingat untuk kegiatan ini sedang nonaktif");
    return;
  }

  const plugin = Notifier.plugin();
  if (!plugin) {
    rtToast("Tunda hanya aktif di aplikasi APK");
    return;
  }

  const granted = await Notifier.ensurePermission(true);
  if (!granted) {
    rtToast("Izin notifikasi belum diberikan");
    return;
  }

  try {
    await plugin.schedule({
      notifications: [{
        id: RT_SNOOZE_BASE + ((Number(item.nid) || 0) % 900),
        title: `Waktunya: ${item.name}`,
        body: "Pengingat ulang 30 menit setelah ditunda.",
        schedule: { at: new Date(Date.now() + 30 * 60000), allowWhileIdle: true },
        extra: { rt: 1 }
      }]
    });
    rtToast("Diingatkan lagi 30 menit lagi");
  } catch (error) {
    console.warn("Gagal menunda pengingat:", error);
    rtToast("Gagal menjadwalkan pengingat");
  }
}

function rtAction(action, id) {
  const key = rtSelectedKey();
  if (key > rtTodayKey()) return;

  if (action === "snooze") {
    rtSnooze(id);
    return;
  }

  const saved = rtMutateDay(key, day => {
    if (action === "toggle") {
      if (day.done[id]) delete day.done[id];
      else {
        day.done[id] = true;
        delete day.skip[id];
      }
    } else if (action === "skip") {
      day.skip[id] = true;
      delete day.done[id];
    }
  });

  if (!saved) return;
  if (navigator.vibrate) navigator.vibrate(action === "toggle" ? 14 : 8);
  rtRefresh();
}

function rtToggleRest() {
  const key = rtSelectedKey();
  if (key > rtTodayKey()) return;

  const date = parseLocalDate(key) || new Date();
  const log = rtLog();
  const isRest = Boolean((log[key] || {}).rest);

  if (!isRest && rtRestUsed(log, date) >= RT_REST_PER_WEEK) {
    showAlert(`Jatah istirahat minggu ini sudah habis (${RT_REST_PER_WEEK} kali). Jatah baru tersedia setiap Senin.`, "Jatah habis");
    return;
  }

  const saved = rtMutateDay(key, day => {
    if (isRest) delete day.rest;
    else day.rest = true;
  });
  if (saved) rtRefresh();
}

/* ---------- Form tambah / ubah ---------- */

function rtOpenOverlay() {
  const el = document.getElementById("rt-modal");
  el.classList.add("open");
  el.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
}

function rtCloseForm() {
  const el = document.getElementById("rt-modal");
  if (!el) return;
  el.classList.remove("open");
  el.setAttribute("aria-hidden", "true");
  document.body.classList.remove("modal-open");
  rtEditId = null;
}

function rtRenderCatGrid(selected) {
  const grid = document.getElementById("rt-cat-grid");
  grid.innerHTML = RT_CAT_ORDER.map(cat => {
    const c = RT_CATS[cat];
    return `
      <label class="fin-cat-option" style="--c:${c.color}">
        <input type="radio" name="rt-cat" value="${cat}" ${cat === selected ? "checked" : ""}>
        <span><i>${rtSvg(RT_ICON[cat])}</i>${c.label}</span>
      </label>`;
  }).join("");
}

function rtRenderDayChips(selected) {
  const box = document.getElementById("rt-days");
  box.innerHTML = RT_WEEK_ORDER.map(d => `
    <label class="rt-day-chip">
      <input type="checkbox" value="${d}" ${selected.includes(d) ? "checked" : ""}>
      <span>${RT_DAY_SHORT[d]}</span>
    </label>`).join("");
}

function rtSetDays(days) {
  document.querySelectorAll("#rt-days input").forEach(input => {
    input.checked = days.includes(Number(input.value));
  });
}

function rtOpenForm(id = null) {
  rtEditId = id;
  const item = id ? rtItems().find(it => it.id === id) : null;

  document.getElementById("rt-form-title").textContent = item ? "Ubah kegiatan" : "Kegiatan baru";
  document.getElementById("rt-name-input").value = item ? item.name : "";
  document.getElementById("rt-time-input").value = item ? item.time : "07:00";
  document.getElementById("rt-remind-input").checked = item ? Boolean(item.remind) : true;
  document.getElementById("rt-delete-btn").hidden = !item;

  rtRenderCatGrid(item ? item.cat : "makan");
  rtRenderDayChips(item ? item.days : [0, 1, 2, 3, 4, 5, 6]);
  rtOpenOverlay();
}

async function rtSubmitForm(event) {
  event.preventDefault();

  const name = document.getElementById("rt-name-input").value.trim();
  const time = document.getElementById("rt-time-input").value;
  const remind = document.getElementById("rt-remind-input").checked;
  const catInput = document.querySelector('input[name="rt-cat"]:checked');
  const days = Array.from(document.querySelectorAll("#rt-days input:checked")).map(i => Number(i.value));

  if (!name) return showAlert("Isi nama kegiatan dulu.", "Belum lengkap");
  if (!time) return showAlert("Pilih jam kegiatan.", "Belum lengkap");
  if (!days.length) return showAlert("Pilih minimal satu hari.", "Belum lengkap");

  const items = rtItems();
  const meta = rtMeta();
  const cat = catInput ? catInput.value : "lainnya";

  let allocatedNid = null;
  if (rtEditId) {
    const target = items.find(it => it.id === rtEditId);
    if (target) Object.assign(target, { name, time, cat, days, remind });
  } else {
    allocatedNid = Math.max(
      meta.nextNid,
      ...items.map(it => Number(it.nid) + 1).filter(Number.isSafeInteger),
      1
    );
    items.push({
      id: rtUid(),
      nid: allocatedNid,
      name, time, cat, days, remind,
      created: rtTodayKey()
    });
  }

  if (!rtSaveItems(items)) return;
  if (allocatedNid !== null) {
    meta.nextNid = allocatedNid + 1;
    if (!writeStorage(RT_KEYS.meta, meta)) {
      console.warn("Nomor rutinitas akan dipulihkan dari daftar kegiatan pada penambahan berikutnya.");
    }
  }
  rtCloseForm();
  if (remind) await Notifier.ensurePermission(true);
  rtRefresh(true);
}

async function rtDeleteFromForm() {
  const item = rtItems().find(it => it.id === rtEditId);
  if (!item) return;

  const confirmed = await confirmDelete("kegiatan", item.name);
  if (!confirmed) return;

  if (!rtSaveItems(rtItems().filter(it => it.id !== item.id))) return;
  rtCloseForm();
  rtRefresh(true);
}

/* ---------- Template ---------- */

async function rtAddTemplate(key) {
  const tpl = RT_TEMPLATES[key];
  if (!tpl) return;

  const items = rtItems();
  const meta = rtMeta();
  let added = 0;

  let nextNid = Math.max(
    meta.nextNid,
    ...items.map(it => Number(it.nid) + 1).filter(Number.isSafeInteger),
    1
  );
  tpl.items.forEach(t => {
    if (items.some(it => it.name === t.name && it.time === t.time)) return;
    items.push({
      id: rtUid(),
      nid: nextNid++,
      name: t.name,
      time: t.time,
      cat: t.cat,
      days: [...t.days],
      remind: true,
      created: rtTodayKey()
    });
    added += 1;
  });

  if (!added) {
    showAlert(`Semua kegiatan dari template "${tpl.label}" sudah ada.`, "Sudah ada");
    return;
  }

  if (!rtSaveItems(items)) return;
  meta.nextNid = nextNid;
  if (!writeStorage(RT_KEYS.meta, meta)) {
    console.warn("Nomor rutinitas akan dipulihkan dari daftar kegiatan pada penambahan berikutnya.");
  }

  await Notifier.ensurePermission(true);
  rtRefresh(true);
  rtToast(`${added} kegiatan ditambahkan`);
}

/* ---------- Notifikasi ---------- */

function rtRemindEnabled() {
  return loadSettings().routineRemind !== false;
}

function rtStreakRemindEnabled() {
  return loadSettings().streakRemind !== false;
}

function rtScheduleSync(full = true) {
  clearTimeout(rtSyncTimer);
  rtSyncTimer = setTimeout(() => rtSyncNotifications(full), 500);
}

async function rtSyncNotifications(full = true) {
  const plugin = Notifier.plugin();
  if (!plugin) return;

  try {
    const granted = await Notifier.ensurePermission(false);
    const pending = await plugin.getPending();
    const list = (pending && pending.notifications) || [];

    const items = rtItems();
    const activeSnoozeIds = new Set(
      rtRemindEnabled()
        ? items.filter(it => it.remind).map(it => RT_SNOOZE_BASE + ((Number(it.nid) || 0) % 900))
        : []
    );
    const stale = list.filter(n =>
      n.id === RT_STREAK_NOTIF_ID ||
      (full && n.id >= RT_ID_BASE) ||
      (full && n.id >= RT_SNOOZE_BASE && n.id < RT_SNOOZE_BASE + 900 && !activeSnoozeIds.has(n.id))
    );
    if (stale.length) await plugin.cancel({ notifications: stale.map(n => ({ id: n.id })) });

    if (!granted) return;

    const batch = [];

    if (full && rtRemindEnabled()) {
      items.filter(it => it.remind).forEach(it => {
        const cat = RT_CATS[it.cat] || RT_CATS.lainnya;
        const [hour, minute] = it.time.split(":").map(Number);
        it.days.forEach(d => {
          batch.push({
            id: RT_ID_BASE + (Number(it.nid) || 0) * 10 + d,
            title: `Waktunya: ${it.name}`,
            body: `${it.time} · ${cat.label}. Tandai selesai di Orbit.`,
            schedule: { on: { weekday: d + 1, hour, minute }, allowWhileIdle: true },
            extra: { rt: 1 }
          });
        });
      });
    }

    const risk = rtStreakRisk();
    if (risk && rtStreakRemindEnabled()) {
      batch.push({
        id: RT_STREAK_NOTIF_ID,
        title: `Streak ${risk.streak} hari terancam`,
        body: `Tinggal ${risk.left} kegiatan lagi hari ini untuk menjaganya.`,
        schedule: { at: risk.at, allowWhileIdle: true },
        extra: { rt: 1 }
      });
    }

    if (batch.length) await plugin.schedule({ notifications: batch });
  } catch (error) {
    console.warn("Gagal menyinkronkan notifikasi rutinitas:", error);
  }
}

// Pengingat sore hanya dijadwalkan bila streak aktif dan hari ini belum aman.
function rtStreakRisk() {
  const items = rtItems();
  if (!items.length) return null;

  const log = rtLog();
  const info = rtDayInfo(rtTodayKey(), new Date(), null, items, log);
  if (info.state !== "miss") return null;

  const at = new Date();
  at.setHours(RT_STREAK_HOUR, 0, 0, 0);
  if (at.getTime() <= Date.now()) return null;

  const streak = rtStreak(null, items, log).current;
  if (streak < 1) return null;

  return { at, streak, left: info.need - info.done };
}

/* ---------- Inisialisasi ---------- */

function initializeRoutine() {
  const page = document.getElementById("routine");
  if (!page || page.dataset.initialized === "true") return;
  page.dataset.initialized = "true";

  page.addEventListener("click", event => {
    const dateBtn = event.target.closest("[data-rt-date]");
    if (dateBtn) {
      rtSelected = dateBtn.dataset.rtDate;
      renderRoutine();
      return;
    }

    const actBtn = event.target.closest("[data-rt-act]");
    if (actBtn) {
      rtAction(actBtn.dataset.rtAct, actBtn.dataset.id);
      return;
    }

    const editBtn = event.target.closest("[data-rt-edit]");
    if (editBtn) {
      rtOpenForm(editBtn.dataset.rtEdit);
      return;
    }

    const tplBtn = event.target.closest("[data-rt-template]");
    if (tplBtn) {
      rtAddTemplate(tplBtn.dataset.rtTemplate);
      return;
    }

    if (event.target.closest("#rt-rest-btn")) rtToggleRest();
  });

  document.getElementById("open-rt-form").addEventListener("click", () => rtOpenForm());
  document.getElementById("close-rt-form").addEventListener("click", rtCloseForm);
  document.getElementById("cancel-rt-form").addEventListener("click", rtCloseForm);
  document.getElementById("rt-form").addEventListener("submit", rtSubmitForm);
  document.getElementById("rt-delete-btn").addEventListener("click", rtDeleteFromForm);

  document.getElementById("rt-modal").addEventListener("click", event => {
    if (event.target.id === "rt-modal") rtCloseForm();
  });

  document.querySelectorAll("[data-rt-days]").forEach(button => {
    button.addEventListener("click", () => {
      const preset = button.dataset.rtDays;
      if (preset === "all") rtSetDays([0, 1, 2, 3, 4, 5, 6]);
      if (preset === "weekdays") rtSetDays([1, 2, 3, 4, 5]);
      if (preset === "weekend") rtSetDays([0, 6]);
    });
  });

  // Pengaturan pengingat
  const remind = document.getElementById("set-rt-remind");
  const streak = document.getElementById("set-rt-streak");
  if (remind) {
    remind.checked = rtRemindEnabled();
    remind.addEventListener("change", async () => {
      saveSettings({ routineRemind: remind.checked });
      if (remind.checked) await Notifier.ensurePermission(true);
      rtScheduleSync(true);
    });
  }
  if (streak) {
    streak.checked = rtStreakRemindEnabled();
    streak.addEventListener("change", () => {
      saveSettings({ streakRemind: streak.checked });
      rtScheduleSync(false);
    });
  }

  // Ketuk notifikasi -> buka halaman Rutinitas
  try {
    const plugin = Notifier.plugin();
    if (plugin && plugin.addListener) {
      plugin.addListener("localNotificationActionPerformed", event => {
        const extra = event && event.notification && event.notification.extra;
        if (extra && extra.rt) navigate("routine");
      });
    }
  } catch (error) {
    console.warn("Listener notifikasi rutinitas gagal dipasang:", error);
  }

  // Tanggal berganti saat aplikasi dibuka kembali
  let lastDay = rtTodayKey();
  const onWake = () => {
    const today = rtTodayKey();
    if (today !== lastDay) {
      lastDay = today;
      rtSelected = today;
    }
    if (currentPage === "routine") renderRoutine();
    rtScheduleSync(false);
  };
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) onWake();
  });

  // Menyegarkan sorotan "berikutnya" tiap menit
  setInterval(() => {
    if (currentPage === "routine" && !document.hidden) {
      rtRenderTimeline();
    }
  }, 60000);

  updateRoutineHome();
  updateRoutineMoreCaption();
  rtScheduleSync(true);
}
