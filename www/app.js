
/* =====================================
   ORBIT - APPLICATION CORE
===================================== */

const tabs = document.querySelectorAll(".tab");
const pages = document.querySelectorAll(".page");

let currentPage = "home";

/* =====================================
   LOCAL STORAGE
===================================== */

const STORAGE = {
  tasks: "schoolhub.tasks",
  focus: "schoolhub.focus",
  expenses: "schoolhub.expenses",
  budget: "schoolhub.budget",
  focusSession: "schoolhub.focusSession",
  notes: "schoolhub.notes",
  transactions: "schoolhub.transactions",
  settings: "schoolhub.settings"
};

function readStorage(key, fallback) {
  if (window.OrbitDataCore) return window.OrbitDataCore.read(key, fallback);
  try {
    const data = localStorage.getItem(key);
    return data === null ? fallback : JSON.parse(data);
  } catch (error) {
    console.warn("Gagal membaca:", key, error);
    return fallback;
  }
}

function writeStorage(key, value) {
  if (window.OrbitDataCore) return window.OrbitDataCore.write(key, value);
  try {
    const raw = JSON.stringify(value);
    if (typeof raw !== "string") return false;
    localStorage.setItem(key, raw);
    return true;
  } catch (error) {
    console.warn("Gagal menyimpan:", key, error);
    return false;
  }
}

if (window.OrbitDataCore && !window.OrbitDataCore.isReady()) {
  window.addEventListener("load", () => {
    if (typeof showAlert === "function") {
      showAlert("Orbit menahan akses data karena pemulihan cadangan belum berhasil. Jangan hapus data aplikasi. Hubungi pengembang dengan informasi log pemulihan.", "Pemulihan data diperlukan");
    }
  }, { once: true });
}

/* =====================================
   NAVIGATION
===================================== */

function navigate(pageName) {

  if (currentPage === pageName) return;

  const targetPage = document.getElementById(pageName);

  if (!targetPage) return;

  const tabTarget = (pageName === "finance" || pageName === "settings" || pageName === "routine") ? "more" : pageName;

  tabs.forEach(tab => {
    const active = tab.dataset.page === tabTarget;

    tab.classList.toggle("active", active);
    tab.setAttribute("aria-current",
      active ? "page" : "false"
    );
  });

  pages.forEach(page => {
    page.classList.toggle(
      "active",
      page.id === pageName
    );
  });

  currentPage = pageName;
  document.body.dataset.page = pageName;

  const activePage = document.getElementById(pageName);
  const pageHeading = activePage && activePage.querySelector("h1");
  if (pageHeading) {
    pageHeading.setAttribute("tabindex", "-1");
    requestAnimationFrame(() => {
      if (currentPage === pageName && pageHeading.isConnected) {
        pageHeading.focus({ preventScroll: true });
      }
    });
  }
  document.body.classList.toggle("scrolled", Boolean(activePage && activePage.scrollTop > 6));

  if (navigator.vibrate) {
    navigator.vibrate(10);
  }

  if (pageName === "home") {
    updateHome();
  }

  if (pageName === "tasks") {
    renderTasks();
  }

  if (pageName === "focus") {
    renderFocusTimer();
  }

  if (pageName === "notes") {
    renderNotes();
  }

  if (pageName === "more") {
    updateMoreSummary();
  }

  if (pageName === "finance") {
    renderFinance();
  }

  if (pageName === "settings") {
    refreshSettingsStatus();
  }

  if (pageName === "routine") {
    rtSelected = rtTodayKey();
    renderRoutine();
  }

  const taskFab = document.getElementById("open-task-form");
  const notesFab = document.getElementById("open-note-form");
  const finFab = document.getElementById("open-fin-form");
  const rtFab = document.getElementById("open-rt-form");

  if (rtFab) rtFab.classList.toggle("visible", pageName === "routine");
  if (taskFab) taskFab.classList.toggle("visible", pageName === "tasks");
  if (notesFab) notesFab.classList.toggle("visible", pageName === "notes");
  if (finFab) finFab.classList.toggle("visible", pageName === "finance");
}

/* Navigasi tab utama */

tabs.forEach(tab => {
  tab.addEventListener("click", () => {
    navigate(tab.dataset.page);
  });
});

/* Navigasi tombol akses cepat */

document.addEventListener("click", event => {

  const button = event.target.closest("[data-go]");

  if (!button) return;

  navigate(button.dataset.go);

});

/* =====================================
   DATE AND GREETING
===================================== */

const MONTHS = [
  "Januari", "Februari", "Maret",
  "April", "Mei", "Juni",
  "Juli", "Agustus", "September",
  "Oktober", "November", "Desember"
];

const DAYS = [
  "Minggu", "Senin", "Selasa",
  "Rabu", "Kamis", "Jumat", "Sabtu"
];

function updateGreeting() {

  const now = new Date();
  const hour = now.getHours();

  let greeting = "Selamat malam.";
  let subtitle = "Saatnya beristirahat dengan tenang.";

  if (hour >= 4 && hour < 11) {
    greeting = "Selamat pagi.";
    subtitle = "Awali harimu dengan hal baik.";
  } else if (hour >= 11 && hour < 15) {
    greeting = "Selamat siang.";
    subtitle = "Tetap produktif dan jaga semangatmu.";
  } else if (hour >= 15 && hour < 18) {
    greeting = "Selamat sore.";
    subtitle = "Selesaikan satu hal penting hari ini.";
  }

  document.getElementById("greeting-title")
    .textContent = greeting;

  document.getElementById("greeting-subtitle")
    .textContent = subtitle;

  document.getElementById("current-date")
    .textContent =
      `${DAYS[now.getDay()]}, ${now.getDate()} ${MONTHS[now.getMonth()]}`
        .toUpperCase();
}

/* =====================================
   DATE HELPERS
===================================== */

function dateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function parseLocalDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;

  const [year, month, day] = value.split("-").map(Number);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const date = new Date(0);
  date.setHours(0, 0, 0, 0);
  date.setFullYear(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) return null;

  return date;
}

function formatDeadline(value) {

  const date = parseLocalDate(value);

  if (!date) return "Tanpa tenggat";

  const today = new Date();
  const todayStart = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );

  const diff = Math.round(
    (date - todayStart) / 86400000
  );

  if (diff < 0) return "Terlambat";
  if (diff === 0) return "Hari ini";
  if (diff === 1) return "Besok";
  if (diff <= 7) return `${diff} hari lagi`;

  return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

/* =====================================
   FORMAT CURRENCY
===================================== */

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0
});

function formatRupiah(value) {
  return rupiah.format(value || 0);
}

/* =====================================
   FOCUS SUMMARY
===================================== */

function updateFocusSummary() {

  const focus = readStorage(STORAGE.focus, {});

  const today = dateKey();

  // Hanya menghitung sesi hari ini
  const minutes = focus.date === today
    ? Math.max(0, Number(focus.minutes) || 0)
    : 0;

  const target = Math.max(
    1,
    Number(focus.targetMinutes) || 120
  );

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  const percentage = Math.min(
    100,
    Math.round(minutes / target * 100)
  );

  document.getElementById("focus-hours")
    .textContent = String(hours).padStart(2, "0");

  document.getElementById("focus-minutes")
    .textContent = String(remainingMinutes).padStart(2, "0");

  document.getElementById("focus-percent")
    .textContent = `${percentage}%`;

  document.getElementById("focus-progress")
    .style.width = `${percentage}%`;

  document.getElementById("focus-ring")
    .style.background = `
      conic-gradient(
        from -90deg,
        var(--accent) 0%,
        var(--accent) ${percentage}%,
        rgb(var(--ink) / .09) ${percentage}%,
        rgb(var(--ink) / .09) 100%
      )
    `;

  document.getElementById("focus-ring")
    .setAttribute("aria-label", `Progres fokus ${percentage}%`);

  document.getElementById("focus-status")
    .textContent = minutes > 0
      ? "Kamu sudah mulai produktif!"
      : "Belum ada sesi fokus";

  document.getElementById("focus-target")
    .textContent = `Target ${target / 60} jam`;
}

/* =====================================
   TASK SUMMARY
===================================== */

function updateTaskSummary() {

  const tasks = readStorage(STORAGE.tasks, []);

  const validTasks = Array.isArray(tasks) ? tasks : [];

  const pending = validTasks.filter(
    task => !task.completed
  );

  const completed = validTasks.filter(
    task => task.completed
  );

  document.getElementById("task-pending")
    .textContent = pending.length;

  document.getElementById("task-completed")
    .textContent = completed.length;

  renderUpcomingTasks(pending);

  if (typeof renderTasks === "function") {
    renderTasks();
  }
}

/* =====================================
   UPCOMING TASKS
===================================== */

function renderUpcomingTasks(tasks) {

  const container = document.getElementById("upcoming-tasks");

  // Urutkan berdasarkan deadline
  const upcoming = [...tasks]
    .filter(task => parseLocalDate(task.dueDate))
    .sort((a, b) => {
      return parseLocalDate(a.dueDate) -
             parseLocalDate(b.dueDate);
    })
    .slice(0, 3);

  if (upcoming.length === 0) {

    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">
          <svg viewBox="0 0 24 24">
            <path d="M8 4h12v16H4V4h4Z"/>
            <path d="M8 2v4M16 2v4M4 9h16"/>
          </svg>
        </div>
        <strong>Belum ada tugas</strong>
        <p>Tugas yang kamu tambahkan akan muncul di sini.</p>
        <button class="small-action" data-go="tasks">
          Tambah tugas
        </button>
      </div>
    `;

    return;
  }

  container.innerHTML = upcoming.map(task => {

    const deadline = formatDeadline(task.dueDate);

    let deadlineClass = "";

    if (deadline === "Terlambat") {
      deadlineClass = "overdue";
    } else if (
      deadline === "Hari ini" ||
      deadline === "Besok"
    ) {
      deadlineClass = "urgent";
    }

    const title = escapeHTML(task.title || "Tanpa judul");
    const subject = escapeHTML(task.subject || "Umum");

    return `
      <article class="upcoming-item">

        <div class="task-subject-icon">
          <svg viewBox="0 0 24 24">
            <path d="M8 4h12v16H4V4h4Z"/>
            <path d="M8 2v4M16 2v4M4 9h16"/>
          </svg>
        </div>

        <div class="upcoming-content">
          <strong>${title}</strong>
          <span>${subject}</span>
        </div>

        <div class="task-deadline ${deadlineClass}">
          ${deadline}
        </div>

      </article>
    `;

  }).join("");
}

/* =====================================
   HTML ESCAPING
===================================== */

function escapeHTML(value) {

  return String(value).replace(/[&<>"']/g, char => {

    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    };

    return entities[char];
  });
}

/* =====================================
   FINANCE SUMMARY
===================================== */

function updateFinanceSummary() {

  const now = new Date();

  const expenses = getTransactions();

  const validExpenses = Array.isArray(expenses)
    ? expenses
    : [];

  // Ambil pengeluaran bulan dan tahun ini
  const monthlyExpenses = validExpenses.filter(item => {

    const date = parseLocalDate(item.date);

    return item.type !== "income" && date &&
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear();

  });

  const total = monthlyExpenses.reduce((sum, item) => {

    const amount = Number(item.amount);

    return sum + (
      Number.isFinite(amount) && amount > 0
        ? amount
        : 0
    );

  }, 0);

  const budget = getBudget();

  const percentage = budget > 0
    ? Math.round(total / budget * 100)
    : 0;

  const progress = Math.min(100, percentage);

  document.getElementById("finance-month")
    .textContent = MONTHS[now.getMonth()];

  document.getElementById("finance-total")
    .textContent = formatRupiah(total);

  document.getElementById("finance-budget-text")
    .textContent = budget > 0
      ? formatRupiah(budget)
      : "Belum diatur";

  document.getElementById("finance-percent")
    .textContent = budget > 0
      ? `${percentage}%`
      : "—";

  document.getElementById("finance-progress")
    .style.width = `${progress}%`;

  document.getElementById("finance-remaining")
    .textContent = budget > 0
      ? total > budget
        ? `Melebihi anggaran ${formatRupiah(total - budget)}`
        : `Sisa ${formatRupiah(budget - total)}`
      : "Atur anggaranmu";
}



/* =====================================
   TASK MANAGER
===================================== */

let activeTaskFilter = "all";
let taskSearchQuery = "";

function getTasks() {
  const stored = readStorage(STORAGE.tasks, []);
  return Array.isArray(stored) ? stored : [];
}

function saveTasks(tasks) {
  const saved = writeStorage(STORAGE.tasks, tasks);
  if (!saved) {
    showAlert("Tugas belum bisa disimpan. Periksa ruang penyimpanan browser.");
    return false;
  }
  updateTaskSummary();
  return true;
}

function taskPriorityLabel(priority) {
  return ({
    high: "Tinggi",
    medium: "Sedang",
    low: "Rendah"
  })[priority] || "Sedang";
}

function taskSortValue(task) {
  const date = parseLocalDate(task.dueDate);
  return date ? date.getTime() : Number.MAX_SAFE_INTEGER;
}

function renderTasks() {
  const list = document.getElementById("task-list");
  if (!list) return;

  const tasks = getTasks();
  const pending = tasks.filter(task => !task.completed);
  const completed = tasks.filter(task => task.completed);

  document.getElementById("tasks-progress-count").textContent =
    `${completed.length}/${tasks.length}`;
  document.getElementById("tasks-open-count").textContent = pending.length;
  document.getElementById("tasks-done-count").textContent = completed.length;
  document.getElementById("filter-all-count").textContent = tasks.length;
  document.getElementById("filter-pending-count").textContent = pending.length;
  document.getElementById("filter-completed-count").textContent = completed.length;

  const percent = tasks.length ? Math.round(completed.length / tasks.length * 100) : 0;
  document.getElementById("tasks-progress-fill").style.width = `${percent}%`;
  document.getElementById("tasks-progress-caption").textContent =
    tasks.length ? `${percent}% tugas sudah diselesaikan` : "Mulai tambahkan tugas pertamamu";

  const titles = { all: "Semua tugas", pending: "Tugas aktif", completed: "Tugas selesai" };
  document.getElementById("task-list-title").textContent = titles[activeTaskFilter];
  const filterButtons = document.querySelectorAll("[data-task-filter]");
  filterButtons.forEach(button => {
    button.classList.toggle("active", button.dataset.taskFilter === activeTaskFilter);
    button.setAttribute("aria-pressed", button.dataset.taskFilter === activeTaskFilter ? "true" : "false");
  });

  let visible = tasks.filter(task => {
    if (activeTaskFilter === "pending" && task.completed) return false;
    if (activeTaskFilter === "completed" && !task.completed) return false;
    const query = taskSearchQuery.trim().toLowerCase();
    if (!query) return true;
    return `${task.title || ""} ${task.subject || ""}`.toLowerCase().includes(query);
  });

  visible.sort((a, b) => {
    if (Boolean(a.completed) !== Boolean(b.completed)) return a.completed ? 1 : -1;
    return taskSortValue(a) - taskSortValue(b);
  });

  document.getElementById("task-list-total").textContent =
    `${visible.length} ${visible.length === 1 ? "tugas" : "tugas"}`;

  if (!visible.length) {
    const hasTasks = tasks.length > 0;
    const hasQuery = taskSearchQuery.trim().length > 0;
    list.innerHTML = `
      <div class="task-empty-state">
        <div class="task-empty-icon">
          <svg viewBox="0 0 24 24"><path d="M8 4h12v16H4V4h4Z"/><path d="M8 2v4M16 2v4M4 9h16"/></svg>
        </div>
        <strong>${hasQuery ? "Tidak ditemukan" : hasTasks ? "Belum ada di sini" : "Belum ada tugas"}</strong>
        <p>${hasQuery ? "Coba kata kunci lain." : hasTasks ? "Tugas dengan filter ini akan muncul di sini." : "Tambahkan tugas sekolah agar semuanya tercatat rapi."}</p>
        ${!hasTasks && !hasQuery ? '<button type="button" class="empty-add-task" data-task-action="add">Tambah tugas pertama</button>' : ""}
      </div>`;
    return;
  }

  list.innerHTML = visible.map(task => {
    const id = escapeHTML(task.id);
    const title = escapeHTML(task.title || "Tanpa judul");
    const subject = escapeHTML(task.subject || "Umum");
    const deadline = task.completed ? "Selesai" :
      (task.dueDate ? formatDeadline(task.dueDate) : "Tanpa tenggat");
    const priority = taskPriorityLabel(task.priority);
    const dueClass = task.completed ? "" : deadline === "Terlambat" ? "late" :
      (deadline === "Hari ini" || deadline === "Besok") ? "soon" : "";
    return `
      <article class="task-card ${task.completed ? "is-completed" : ""}" data-task-id="${id}">
        <button type="button" class="task-check ${task.completed ? "checked" : ""}" data-task-action="toggle" data-id="${id}" aria-label="${task.completed ? "Tandai belum selesai" : "Tandai selesai"}" aria-pressed="${task.completed ? "true" : "false"}">
          ${task.completed ? '<svg viewBox="0 0 24 24"><path d="m5 12 4 4L19 6"/></svg>' : ""}
        </button>
        <div class="task-card-content">
          <div class="task-card-topline">
            <span class="task-subject">${subject}</span>
            <span class="task-priority ${escapeHTML(task.priority || "medium")}">${priority}</span>
          </div>
          <strong class="task-card-title">${title}</strong>
          <div class="task-card-meta ${dueClass}">
            ${task.completed
              ? '<svg viewBox="0 0 24 24"><path d="m5 12 4 4L19 6"/></svg>'
              : '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>'}
            <span>${escapeHTML(deadline)}</span>
          </div>
        </div>
        <div class="task-card-actions">
          <button type="button" data-task-action="edit" data-id="${id}" aria-label="Edit tugas">
            <svg viewBox="0 0 24 24"><path d="m14 6 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16l-1 4Z"/></svg>
          </button>
          <button type="button" data-task-action="delete" data-id="${id}" aria-label="Hapus tugas">
            <svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 14h10l1-14M9 7V4h6v3"/></svg>
          </button>
        </div>
      </article>`;
  }).join("");
}

function openTaskModal(task = null) {
  const modal = document.getElementById("task-modal");
  const form = document.getElementById("task-form");
  form.reset();

  document.getElementById("task-edit-id").value = task ? task.id : "";
  document.getElementById("task-form-title").textContent = task ? "Edit tugas" : "Tugas baru";
  document.getElementById("task-title-input").value = task ? task.title || "" : "";
  document.getElementById("task-subject-input").value = task ? task.subject || "Umum" : "Umum";
  document.getElementById("task-date-input").value = task ? task.dueDate || "" : "";
  refreshDateTrigger("task-date-input");

  const priority = task ? task.priority || "medium" : "medium";
  const radio = document.querySelector(`input[name="task-priority"][value="${priority}"]`);
  if (radio) radio.checked = true;

  document.getElementById("save-task-button").textContent = task ? "Simpan perubahan" : "Simpan tugas";
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
  setTimeout(() => document.getElementById("task-title-input").focus(), 100);
}

function closeTaskModal() {
  const modal = document.getElementById("task-modal");
  if (!modal) return;
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("modal-open");
}

function handleTaskSubmit(event) {
  event.preventDefault();
  const title = document.getElementById("task-title-input").value.trim();
  const subject = document.getElementById("task-subject-input").value.trim() || "Umum";
  const dueDate = document.getElementById("task-date-input").value;
  const editId = document.getElementById("task-edit-id").value;
  const priority = document.querySelector('input[name="task-priority"]:checked')?.value || "medium";

  if (!title) {
    document.getElementById("task-title-input").focus();
    return;
  }

  const tasks = getTasks();
  if (editId) {
    const index = tasks.findIndex(task => String(task.id) === String(editId));
    if (index !== -1) {
      tasks[index] = { ...tasks[index], title, subject, dueDate, priority };
    }
  } else {
    tasks.push({
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title, subject, dueDate, priority,
      completed: false,
      createdAt: new Date().toISOString()
    });
  }

  if (saveTasks(tasks)) {
    closeTaskModal();
    activeTaskFilter = "all";
    taskSearchQuery = "";
    document.getElementById("task-search-input").value = "";
    renderTasks();
  }
}

function initializeTaskManager() {
  const list = document.getElementById("task-list");
  if (!list || list.dataset.initialized === "true") return;
  list.dataset.initialized = "true";

  document.getElementById("open-task-form").addEventListener("click", () => openTaskModal());
  document.getElementById("close-task-form").addEventListener("click", closeTaskModal);
  document.getElementById("cancel-task-form").addEventListener("click", closeTaskModal);
  document.getElementById("task-form").addEventListener("submit", handleTaskSubmit);

  document.getElementById("task-modal").addEventListener("click", event => {
    if (event.target.id === "task-modal") closeTaskModal();
  });

  document.getElementById("task-search-input").addEventListener("input", event => {
    taskSearchQuery = event.target.value;
    renderTasks();
  });

  document.querySelectorAll("[data-task-filter]").forEach(button => {
    button.addEventListener("click", () => {
      activeTaskFilter = button.dataset.taskFilter;
      renderTasks();
    });
  });

  list.addEventListener("click", event => {
    const button = event.target.closest("[data-task-action]");
    if (!button) return;
    const action = button.dataset.taskAction;
    const id = button.dataset.id;
    const tasks = getTasks();
    const task = tasks.find(item => String(item.id) === String(id));

    if (action === "add") {
      openTaskModal();
    } else if (!task) {
      return;
    } else if (action === "toggle") {
      task.completed = !task.completed;
      saveTasks(tasks);
    } else if (action === "edit") {
      openTaskModal(task);
    } else if (action === "delete") {
      confirmDelete("tugas", task.title).then(ok => {
        if (ok) saveTasks(getTasks().filter(item => String(item.id) !== String(id)));
      });
    }
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeTaskModal();
  });

  renderTasks();
}



/* =====================================
   FOCUS TIMER
===================================== */

const FOCUS_PRESETS = { work: 25, break: 5 };
const TIMER_CIRCUMFERENCE = 2 * Math.PI * 116;
let focusMode = "work";
let focusDuration = 25 * 60;
let focusRemaining = focusDuration;
let focusRunning = false;
let focusEndsAt = null;
let focusTick = null;
let focusCycle = 0;

/* =====================================
   NOTIFIER (notifikasi APK + browser)
===================================== */

const AUTO_PHASES = 8;   // jumlah fase yang dijadwalkan ke native sekaligus
const LONG_EVERY = 4;    // istirahat panjang setiap 4 sesi fokus

function loadSettings() {
  const saved = readStorage(STORAGE.settings, {});
  return saved && typeof saved === "object" ? saved : {};
}

function saveSettings(patch) {
  writeStorage(STORAGE.settings, { ...loadSettings(), ...patch });
}

function autoContinueEnabled() {
  return loadSettings().autoContinue !== false;
}

function phaseMinutes(mode) {
  return mode === "long" ? FOCUS_PRESETS.break * 3 : FOCUS_PRESETS[mode];
}

function phaseLabel(mode) {
  return mode === "work" ? "Fokus" : mode === "long" ? "Istirahat panjang" : "Istirahat";
}

function phaseNextText(mode) {
  return mode === "work" ? "fokus" : mode === "long" ? "istirahat panjang" : "istirahat";
}

// completedFocus = jumlah sesi fokus yang sudah selesai (termasuk yang baru saja berakhir)
function phaseAfter(mode, completedFocus) {
  if (mode === "work") return completedFocus % LONG_EVERY === 0 ? "long" : "break";
  return "work";
}

const Notifier = {
  token: 0,
  planEnd: 0,

  // true kalau app berjalan sebagai APK Capacitor
  isNative() {
    try {
      return Boolean(
        window.Capacitor &&
        typeof window.Capacitor.isNativePlatform === "function" &&
        window.Capacitor.isNativePlatform()
      );
    } catch (error) {
      return false;
    }
  },

  // Ambil plugin native berdasarkan nama. Kalau belum terdaftar di Capacitor.Plugins,
  // didaftarkan lewat registerPlugin (hasilnya disimpan supaya tidak didaftarkan dua kali).
  nativePlugin(name) {
    try {
      if (!this.isNative()) return null;
      this.cache = this.cache || {};
      if (this.cache[name]) return this.cache[name];

      const cap = window.Capacitor;
      let found = (cap.Plugins || {})[name] || null;
      if (!found && typeof cap.registerPlugin === "function") found = cap.registerPlugin(name);
      if (found) this.cache[name] = found;
      return found;
    } catch (error) {
      return null;
    }
  },

  // plugin LocalNotifications: hanya dipakai untuk meminta izin notifikasi
  plugin() {
    return this.nativePlugin("LocalNotifications");
  },

  // plugin native buatan sendiri: hitung mundur, alarm, Hyper Island
  timer() {
    return this.nativePlugin("PomodoroTimer");
  },

  getTexts(mode) {
    return mode === "work"
      ? { title: "Sesi fokus selesai", body: "Waktunya istirahat." }
      : { title: "Istirahat selesai", body: "Saatnya fokus lagi." };
  },

  // Cek izin, lalu minta kalau perlu. ask=false => hanya cek, tanpa dialog.
  async ensurePermission(ask = true) {
    const plugin = this.plugin();

    if (plugin) {
      try {
        let status = await plugin.checkPermissions();
        if (status.display === "granted") return true;
        if (!ask || status.display === "denied") return false;
        status = await plugin.requestPermissions();
        return status.display === "granted";
      } catch (error) {
        console.warn("Gagal cek/minta izin notifikasi:", error);
        return false;
      }
    }

    // Fallback browser
    try {
      if (!("Notification" in window)) return false;
      if (Notification.permission === "granted") return true;
      if (!ask || Notification.permission === "denied") return false;
      const result = await Notification.requestPermission();
      return result === "granted";
    } catch (error) {
      console.warn("Gagal minta izin notifikasi web:", error);
      return false;
    }
  },

  // Kirim rangkaian fase ke native: fokus -> istirahat -> fokus ...
  // Native yang menjalankan alarm dan hitung mundur, jadi aman walau app ditutup.
  async scheduleSession(mode, endsAt, cycle = 0) {
    const timer = this.timer();
    if (!timer) return false;

    const firstEnd = Number(endsAt);
    if (!(firstEnd > Date.now())) return false;

    const count = autoContinueEnabled() ? AUTO_PHASES : 1;
    const phases = [];
    let current = mode;
    let done = cycle;
    let at = firstEnd;

    for (let i = 0; i < count; i++) {
      const completed = current === "work" ? done + 1 : done;
      const next = phaseAfter(current, completed);
      phases.push({
        label: phaseLabel(current),
        next: phaseNextText(next),
        startsAt: at - phaseMinutes(current) * 60000,
        endsAt: at
      });
      done = completed;
      current = next;
      at += phaseMinutes(current) * 60000;
    }

    try {
      await timer.schedule({ phases });
      this.planEnd = phases[phases.length - 1].endsAt;
      return true;
    } catch (error) {
      console.warn("Gagal menjadwalkan timer native:", error);
      return false;
    }
  },

  // Timer dijeda: tampilkan status tanpa hitung mundur
  async showPaused(mode, remainingMs) {
    this.token += 1;
    const timer = this.timer();
    if (!timer) return false;
    try {
      await timer.showPaused({ label: phaseLabel(mode), remainingMs });
      return true;
    } catch (error) {
      console.warn("Gagal menampilkan status jeda:", error);
      return false;
    }
  },

  // Hapus semua jadwal dan notifikasi timer
  async cancelAll() {
    this.token += 1; // membatalkan proses sinkronisasi yang masih menunggu
    const timer = this.timer();
    if (!timer) return false;
    try {
      await timer.cancel();
      return true;
    } catch (error) {
      console.warn("Gagal membatalkan notifikasi:", error);
      return false;
    }
  },

  // Notifikasi web (hanya di browser; di APK sudah ditangani native)
  showWeb(mode) {
    if (this.isNative()) return false;
    try {
      if (!("Notification" in window) || Notification.permission !== "granted") return false;
      const texts = this.getTexts(mode);
      new Notification(texts.title, { body: texts.body });
      return true;
    } catch (error) {
      console.warn("Gagal menampilkan notifikasi web:", error);
      return false;
    }
  }
};

// Dicek lagi setelah tiap langkah, supaya kalau pengguna keburu Jeda/Reset
// jadwal lama tidak dikirim ke native.
async function syncFocusNotifications(ask = true) {
  if (!focusRunning || !focusEndsAt) return;

  const endsAt = focusEndsAt;
  const mode = focusMode;
  const cycle = focusCycle;
  const token = ++Notifier.token;
  const stillValid = () =>
    focusRunning && focusEndsAt === endsAt && Notifier.token === token;

  const allowed = await Notifier.ensurePermission(ask);
  if (!allowed || !stillValid()) return;

  await Notifier.scheduleSession(mode, endsAt, cycle);
}

function startFocusTick() {
  if (focusTick) clearInterval(focusTick);
  focusTick = setInterval(tickFocusTimer, 250);
}

// Dipanggil saat waktu fase habis. Kalau app sempat tertidur beberapa fase,
// semua fase yang terlewat dihitung (maksimal AUTO_PHASES), lalu timer lanjut.
function catchUpFocusSession() {
  let phases = 0;
  let late = false;

  while (focusRunning && focusEndsAt && Date.now() >= focusEndsAt && phases < AUTO_PHASES) {
    const silent = Date.now() - focusEndsAt > 5000;
    late = late || silent;
    phases += 1;
    finishFocusSession(silent);
  }

  // Terlalu lama ditinggal: berhenti saja, jangan menghitung waktu yang tidak ada
  if (focusRunning && focusEndsAt && Date.now() >= focusEndsAt) {
    focusRunning = false;
    focusEndsAt = null;
    focusRemaining = focusDuration;
    if (focusTick) clearInterval(focusTick);
    Notifier.cancelAll();
    saveFocusSession();
    renderFocusTimer();
    return;
  }

  if (late && focusRunning) syncFocusNotifications(false);
}

function getFocusSession() {
  const saved = readStorage(STORAGE.focusSession, null);
  if (!saved || typeof saved !== "object") return null;
  return saved;
}

function saveFocusSession() {
  writeStorage(STORAGE.focusSession, {
    mode: focusMode,
    duration: focusDuration,
    remaining: focusRemaining,
    running: focusRunning,
    endsAt: focusEndsAt,
    cycle: focusCycle
  });
}

function restoreFocusSession() {
  const saved = getFocusSession();
  if (!saved) return;
  if (!["work", "break", "long"].includes(saved.mode)) return;
  focusMode = saved.mode;
  focusCycle = Math.max(0, Number(saved.cycle) || 0);
  focusDuration = Math.max(60, Number(saved.duration) || 1500);
  focusRunning = Boolean(saved.running);
  focusEndsAt = saved.endsAt ? Number(saved.endsAt) : null;
  focusRemaining = Math.max(0, Number(saved.remaining) || focusDuration);

  if (focusRunning && focusEndsAt) {
    focusRemaining = Math.max(0, Math.ceil((focusEndsAt - Date.now()) / 1000));
    if (focusRemaining <= 0) catchUpFocusSession();
    else startFocusTick();
  } else {
    focusRunning = false;
    focusEndsAt = null;
  }

  if (focusRunning && focusEndsAt) syncFocusNotifications(false);
}

const pad2 = value => String(value).padStart(2, "0");

// Bagian ringan: hanya angka dan cincin. Dipanggil tiap detik.
function renderFocusClock() {
  const display = document.getElementById("timer-display");
  if (!display) return;

  display.textContent = `${pad2(Math.floor(focusRemaining / 60))}:${pad2(focusRemaining % 60)}`;

  const progress = focusDuration > 0 ? (focusDuration - focusRemaining) / focusDuration : 0;
  document.getElementById("timer-progress").style.strokeDashoffset =
    TIMER_CIRCUMFERENCE * (1 - progress);
}

function renderFocusTimer() {
  const display = document.getElementById("timer-display");
  if (!display) return;

  document.getElementById("timer-progress").style.strokeDasharray = TIMER_CIRCUMFERENCE;
  renderFocusClock();

  const isWork = focusMode === "work";
  document.getElementById("timer-caption").textContent =
    isWork ? "WAKTU FOKUS" : focusMode === "long" ? "ISTIRAHAT PANJANG" : "WAKTU ISTIRAHAT";
  document.getElementById("timer-state").textContent = focusRunning
    ? "Sedang berjalan"
    : focusRemaining === 0 ? "Sesi selesai" : "Siap untuk mulai";
  document.getElementById("timer-toggle-label").textContent = focusRunning
    ? "Jeda" : focusRemaining === 0 ? "Mulai lagi" : isWork ? "Mulai fokus" : "Mulai istirahat";
  document.getElementById("timer-play-icon").innerHTML = focusRunning
    ? '<path d="M7 5h4v14H7zM14 5h4v14h-4z"/>'
    : '<path d="m8 5 12 7-12 7V5Z"/>';

  const modeForButtons = focusMode === "long" ? "break" : focusMode;
  document.querySelectorAll("[data-focus-mode]").forEach(button => {
    button.classList.toggle("active", button.dataset.focusMode === modeForButtons);
  });

  document.querySelectorAll("[data-work-minutes]").forEach(button => {
    const selected = Number(button.dataset.workMinutes) === FOCUS_PRESETS.work &&
      Number(button.dataset.breakMinutes) === FOCUS_PRESETS.break;
    button.classList.toggle("active", selected);
  });

  const filled = focusMode === "long" ? LONG_EVERY : focusCycle % LONG_EVERY;
  document.querySelectorAll("#cycle-dots i").forEach((dot, index) => {
    dot.classList.toggle("done", index < filled);
  });

  updateFocusTodayCard();
  rtRenderFocusHint();
}

function updateFocusTodayCard() {
  const focus = readStorage(STORAGE.focus, {});
  const minutes = focus.date === dateKey() ? Math.max(0, Number(focus.minutes) || 0) : 0;
  const target = Math.max(1, Number(focus.targetMinutes) || 120);
  const percent = Math.min(100, Math.round(minutes / target * 100));

  document.getElementById("focus-today-minutes").textContent = minutes;
  document.getElementById("focus-today-bar").style.width = `${percent}%`;
  document.getElementById("focus-today-caption").textContent =
    minutes ? `${percent}% dari target harian` : "Mulai sesi pertamamu";
  document.getElementById("focus-today-goal").textContent = `Target ${target} menit`;
}

function startFocusTimer() {
  if (focusRemaining <= 0) focusRemaining = focusDuration;
  focusRunning = true;
  focusEndsAt = Date.now() + focusRemaining * 1000;
  saveFocusSession();
  renderFocusTimer();
  startFocusTick();
  syncFocusNotifications(true);
}

function pauseFocusTimer() {
  if (focusEndsAt) focusRemaining = Math.max(0, Math.ceil((focusEndsAt - Date.now()) / 1000));
  focusRunning = false;
  focusEndsAt = null;
  if (focusTick) clearInterval(focusTick);
  Notifier.showPaused(focusMode, focusRemaining * 1000);
  saveFocusSession();
  renderFocusTimer();
}

function resetFocusTimer() {
  focusRunning = false;
  focusEndsAt = null;
  focusRemaining = focusDuration;
  if (focusTick) clearInterval(focusTick);
  Notifier.cancelAll();
  saveFocusSession();
  renderFocusTimer();
}

// Ringan: tidak melakukan apa-apa saat layar mati / app di latar belakang
function tickFocusTimer() {
  if (!focusRunning || !focusEndsAt || document.hidden) return;

  const remaining = Math.max(0, Math.ceil((focusEndsAt - Date.now()) / 1000));
  if (remaining <= 0) {
    focusRemaining = 0;
    catchUpFocusSession();
    return;
  }
  if (remaining !== focusRemaining) {
    focusRemaining = remaining;
    renderFocusClock();
  }
}

function finishFocusSession(silent = false) {
  const endedAt = focusEndsAt || Date.now();
  const completedMode = focusMode;
  const completedMinutes = Math.round(focusDuration / 60);

  focusRunning = false;
  focusEndsAt = null;
  focusRemaining = 0;

  if (completedMode === "work") {
    const previous = readStorage(STORAGE.focus, {});
    const today = dateKey();
    const minutes = previous.date === today ? Math.max(0, Number(previous.minutes) || 0) : 0;
    const targetMinutes = Math.max(1, Number(previous.targetMinutes) || 120);
    writeStorage(STORAGE.focus, {
      date: today,
      minutes: minutes + completedMinutes,
      targetMinutes
    });
    updateFocusSummary();
    focusCycle += 1;
  }

  focusMode = phaseAfter(completedMode, focusCycle);
  focusDuration = phaseMinutes(focusMode) * 60;
  focusRemaining = focusDuration;

  // Lanjut otomatis ke fase berikutnya, tanpa menekan Mulai lagi
  if (autoContinueEnabled()) {
    focusRunning = true;
    focusEndsAt = endedAt + focusDuration * 1000;
    focusRemaining = Math.max(0, Math.ceil((focusEndsAt - Date.now()) / 1000));
    startFocusTick();
  } else if (focusTick) {
    clearInterval(focusTick);
  }

  saveFocusSession();
  renderFocusTimer();

  if (silent) return;

  Notifier.showWeb(completedMode);
  if (focusRunning) {
    // Native sudah memasang hitung mundur fase berikutnya. Kalau jadwal hampir habis,
    // kirim jadwal baru (ditunda supaya bunyi alarm barusan tidak terpotong).
    if (Notifier.timer() && Notifier.planEnd - Date.now() < FOCUS_PRESETS.work * 120000) {
      setTimeout(() => syncFocusNotifications(false), 5000);
    }
  } else {
    Notifier.cancelAll();
  }
}

function setFocusMode(mode) {
  if (mode !== "work" && mode !== "break") return;
  if (focusRunning) pauseFocusTimer();
  Notifier.cancelAll();
  focusMode = mode;
  focusDuration = phaseMinutes(mode) * 60;
  focusRemaining = focusDuration;
  saveFocusSession();
  renderFocusTimer();
}

// Lewati fase sekarang. Kalau timer sedang berjalan, fase berikutnya langsung berjalan.
function skipFocusPhase() {
  const wasRunning = focusRunning;
  const next = focusMode === "work" ? "break" : "work";

  focusRunning = false;
  focusEndsAt = null;
  if (focusTick) clearInterval(focusTick);

  focusMode = next;
  focusDuration = phaseMinutes(next) * 60;
  focusRemaining = focusDuration;

  if (wasRunning) {
    startFocusTimer();
  } else {
    Notifier.cancelAll();
    saveFocusSession();
    renderFocusTimer();
  }
}

function initializeFocusTimer() {
  const display = document.getElementById("timer-display");
  if (!display || display.dataset.initialized === "true") return;
  display.dataset.initialized = "true";

  // Pilihan durasi terakhir diingat
  const settings = loadSettings();
  if (Number(settings.work) > 0 && Number(settings.break) > 0) {
    FOCUS_PRESETS.work = Number(settings.work);
    FOCUS_PRESETS.break = Number(settings.break);
  }
  focusDuration = FOCUS_PRESETS.work * 60;
  focusRemaining = focusDuration;

  restoreFocusSession();
  renderFocusTimer();

  document.getElementById("timer-toggle").addEventListener("click", () => {
    if (focusRunning) pauseFocusTimer();
    else startFocusTimer();
  });

  document.getElementById("timer-reset").addEventListener("click", resetFocusTimer);
  document.getElementById("timer-skip").addEventListener("click", skipFocusPhase);

  document.querySelectorAll("[data-focus-mode]").forEach(button => {
    button.addEventListener("click", () => setFocusMode(button.dataset.focusMode));
  });

  document.querySelectorAll("[data-work-minutes]").forEach(button => {
    button.addEventListener("click", () => {
      if (focusRunning) pauseFocusTimer();
      Notifier.cancelAll();
      FOCUS_PRESETS.work = Number(button.dataset.workMinutes);
      FOCUS_PRESETS.break = Number(button.dataset.breakMinutes);
      saveSettings({ work: FOCUS_PRESETS.work, break: FOCUS_PRESETS.break });
      focusMode = "work";
      focusDuration = FOCUS_PRESETS.work * 60;
      focusRemaining = focusDuration;
      saveFocusSession();
      renderFocusTimer();
    });
  });

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && focusRunning) {
      tickFocusTimer();
      renderFocusTimer();
    }
  });
}


/* =====================================
   NOTES
===================================== */

let activeNoteFilter = "all";
let noteSearchQuery = "";

function getNotes() {
  const notes = readStorage(STORAGE.notes, []);
  return Array.isArray(notes) ? notes : [];
}

function saveNotes(notes) {
  const saved = writeStorage(STORAGE.notes, notes);
  if (!saved) {
    showAlert("Catatan belum bisa disimpan. Periksa ruang penyimpanan browser.");
    return false;
  }
  return true;
}

function noteDateLabel(timestamp) {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("id-ID", {
    day: "numeric", month: "short", year: "numeric"
  });
}

function renderNotes() {
  const grid = document.getElementById("notes-grid");
  if (!grid) return;

  const allNotes = getNotes();
  const pinnedCount = allNotes.filter(note => note.pinned).length;

  document.getElementById("notes-count-all").textContent = allNotes.length;
  document.getElementById("notes-count-pinned").textContent = pinnedCount;

  let visible = allNotes.filter(note => {
    if (activeNoteFilter === "pinned" && !note.pinned) return false;
    const query = noteSearchQuery.trim().toLowerCase();
    if (!query) return true;
    return `${note.title || ""} ${note.content || ""}`.toLowerCase().includes(query);
  });

  visible.sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
    return (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0);
  });

  document.getElementById("notes-total").textContent =
    `${visible.length} ${visible.length === 1 ? "catatan" : "catatan"}`;

  document.querySelectorAll("[data-note-filter]").forEach(button => {
    button.classList.toggle("active", button.dataset.noteFilter === activeNoteFilter);
    button.setAttribute("aria-pressed", button.dataset.noteFilter === activeNoteFilter ? "true" : "false");
  });

  grid.innerHTML = visible.map(note => {
    const color = ["violet", "blue", "mint", "amber"].includes(note.color) ? note.color : "violet";
    const title = escapeHTML(note.title || "Tanpa judul");
    const content = escapeHTML(note.content || "").replace(/\n/g, "<br>");
    const date = noteDateLabel(note.updatedAt || note.createdAt);
    return `
      <article class="note-card note-${color}" data-note-card="${escapeHTML(note.id)}">
        <div class="note-card-top">
          <span class="note-card-date">${date}</span>
          <button type="button" class="note-pin ${note.pinned ? "is-pinned" : ""}" data-note-pin="${escapeHTML(note.id)}" aria-label="${note.pinned ? "Lepas sematan" : "Sematkan catatan"}">
            <svg viewBox="0 0 24 24"><path d="m16 3 5 5-4 1-4 4v5l-2 2-2-7-7-2 2-2h5l4-4 1-4Z"/></svg>
          </button>
        </div>
        <button type="button" class="note-card-content" data-note-edit="${escapeHTML(note.id)}">
          <strong>${title}</strong>
          <span>${content || '<span class="note-no-content">Belum ada isi</span>'}</span>
        </button>
        <div class="note-card-footer">
          <span class="note-card-edited">Diperbarui ${date}</span>
          <button type="button" class="note-delete" data-note-delete="${escapeHTML(note.id)}" aria-label="Hapus catatan">
            <svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M5 7l1 14h12l1-14M9 7V4h6v3"/></svg>
          </button>
        </div>
      </article>`;
  }).join("");

  const empty = document.getElementById("notes-empty");
  const hasAny = allNotes.length > 0;
  const hasVisible = visible.length > 0;
  empty.classList.toggle("show", !hasVisible);
  grid.style.display = hasVisible ? "grid" : "none";

  if (!hasAny) {
    document.getElementById("notes-empty-title").textContent = "Belum ada catatan";
    document.getElementById("notes-empty-description").textContent =
      "Mulai kumpulkan ide dan materi pentingmu di sini.";
    document.getElementById("notes-empty-add").style.display = "inline-flex";
  } else {
    document.getElementById("notes-empty-title").textContent =
      noteSearchQuery ? "Catatan tidak ditemukan" : "Belum ada catatan disematkan";
    document.getElementById("notes-empty-description").textContent =
      noteSearchQuery ? "Coba kata kunci lain." : "Sematkan catatan penting agar mudah ditemukan.";
    document.getElementById("notes-empty-add").style.display = "none";
  }
}

function openNoteForm(noteId = null) {
  const modal = document.getElementById("note-modal");
  const form = document.getElementById("note-form");
  form.reset();
  document.getElementById("note-edit-id").value = "";
  document.getElementById("note-form-title").textContent = "Catatan baru";
  document.getElementById("save-note-button").textContent = "Simpan catatan";

  if (noteId) {
    const note = getNotes().find(item => String(item.id) === String(noteId));
    if (!note) return;
    document.getElementById("note-edit-id").value = note.id;
    document.getElementById("note-title-input").value = note.title || "";
    document.getElementById("note-content-input").value = note.content || "";
    const colorInput = document.querySelector(`input[name="note-color"][value="${note.color || "violet"}"]`);
    if (colorInput) colorInput.checked = true;
    document.getElementById("note-form-title").textContent = "Edit catatan";
    document.getElementById("save-note-button").textContent = "Simpan perubahan";
  }

  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
  setTimeout(() => document.getElementById("note-title-input").focus(), 100);
}

function closeNoteForm() {
  const modal = document.getElementById("note-modal");
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("modal-open");
}

function initializeNotes() {
  const modal = document.getElementById("note-modal");
  if (!modal || modal.dataset.initialized === "true") return;
  modal.dataset.initialized = "true";

  document.getElementById("open-note-form").addEventListener("click", () => openNoteForm());
  document.getElementById("notes-empty-add").addEventListener("click", () => openNoteForm());
  document.getElementById("close-note-form").addEventListener("click", closeNoteForm);
  document.getElementById("cancel-note-form").addEventListener("click", closeNoteForm);

  modal.addEventListener("click", event => {
    if (event.target === modal) closeNoteForm();
  });

  document.getElementById("note-form").addEventListener("submit", event => {
    event.preventDefault();
    const title = document.getElementById("note-title-input").value.trim();
    const content = document.getElementById("note-content-input").value.trim();
    if (!title || !content) return;

    const notes = getNotes();
    const editId = document.getElementById("note-edit-id").value;
    const color = document.querySelector('input[name="note-color"]:checked')?.value || "violet";
    const now = Date.now();

    if (editId) {
      const index = notes.findIndex(note => String(note.id) === String(editId));
      if (index < 0) return;
      notes[index] = { ...notes[index], title, content, color, updatedAt: now };
    } else {
      notes.push({
        id: `note-${now}-${Math.random().toString(36).slice(2, 7)}`,
        title, content, color, pinned: false,
        createdAt: now, updatedAt: now
      });
    }

    if (saveNotes(notes)) {
      closeNoteForm();
      renderNotes();
    }
  });

  document.getElementById("notes-search").addEventListener("input", event => {
    noteSearchQuery = event.target.value || "";
    renderNotes();
  });

  document.querySelectorAll("[data-note-filter]").forEach(button => {
    button.addEventListener("click", () => {
      activeNoteFilter = button.dataset.noteFilter;
      renderNotes();
    });
  });

  document.getElementById("notes-grid").addEventListener("click", event => {
    const edit = event.target.closest("[data-note-edit]");
    const pin = event.target.closest("[data-note-pin]");
    const del = event.target.closest("[data-note-delete]");

    if (edit) {
      openNoteForm(edit.dataset.noteEdit);
      return;
    }

    if (pin) {
      const notes = getNotes();
      const note = notes.find(item => String(item.id) === String(pin.dataset.notePin));
      if (!note) return;
      note.pinned = !note.pinned;
      note.updatedAt = Date.now();
      if (saveNotes(notes)) renderNotes();
      return;
    }

    if (del) {
      const note = getNotes().find(item => String(item.id) === String(del.dataset.noteDelete));
      if (!note) return;
      const noteId = del.dataset.noteDelete;
      confirmDelete("catatan", note.title).then(ok => {
        if (!ok) return;
        const notes = getNotes().filter(item => String(item.id) !== String(noteId));
        if (saveNotes(notes)) renderNotes();
      });
    }
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && modal.classList.contains("open")) closeNoteForm();
  });

  renderNotes();
}

/* =====================================
   FINANCE CENTER (PUSAT KEUANGAN)
===================================== */

const FIN_CATEGORIES = {
  expense: [
    { id: "food", label: "Makan", color: "#FF9F6B", icon: "M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 2-3 4.5-3 7h3v11" },
    { id: "transport", label: "Transport", color: "#6BB8FF", icon: "M4 4h16v13H4zM4 11h16M7 20v-3M17 20v-3" },
    { id: "school", label: "Sekolah", color: "#A58BFF", icon: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5ZM8 7h7" },
    { id: "fun", label: "Hiburan", color: "#FF8FC2", icon: "m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z" },
    { id: "shop", label: "Belanja", color: "#FFD36B", icon: "M5 8h14l-1 12H6L5 8ZM9 8a3 3 0 0 1 6 0" },
    { id: "other", label: "Lainnya", color: "#9AA0B4", icon: "M5 12h.01M12 12h.01M19 12h.01" }
  ],
  income: [
    { id: "allowance", label: "Uang saku", color: "#5EE0A0", icon: "M3 7a2 2 0 0 1 2-2h13v3M3 7v10a2 2 0 0 0 2 2h14V8H5a2 2 0 0 1-2-1ZM16 13h2" },
    { id: "job", label: "Kerja", color: "#6BB8FF", icon: "M4 8h16v11H4zM9 8V5h6v3M4 13h16" },
    { id: "scholarship", label: "Beasiswa", color: "#A58BFF", icon: "m3 9 9-5 9 5-9 5-9-5ZM7 11.2V16c3.2 2.5 6.8 2.5 10 0v-4.8" },
    { id: "gift", label: "Hadiah", color: "#FF8FC2", icon: "M4 11h16v9H4zM3 8h18v3H3zM12 8v12" },
    { id: "other", label: "Lainnya", color: "#9AA0B4", icon: "M5 12h.01M12 12h.01M19 12h.01" }
  ]
};

const finState = {
  year: new Date().getFullYear(),
  month: new Date().getMonth(),
  filter: "all"
};

function finType(tx) {
  return tx.type === "income" ? "income" : "expense";
}

function finCategory(type, id) {
  const list = FIN_CATEGORIES[type];
  return list.find(item => item.id === id) || list[list.length - 1];
}

function finIcon(path) {
  return `<svg viewBox="0 0 24 24"><path d="${path}"/></svg>`;
}

function finShortMoney(value) {
  if (value >= 1000000) return `${(value / 1000000).toFixed(1).replace(".0", "")}jt`;
  if (value >= 1000) return `${Math.round(value / 1000)}rb`;
  return String(value);
}

function finInMonth(tx, year, month) {
  const date = parseLocalDate(tx.date);
  return Boolean(date) && date.getFullYear() === year && date.getMonth() === month;
}

function finDayLabel(key) {
  const date = parseLocalDate(key);
  if (!date) return "Tanpa tanggal";
  const today = parseLocalDate(dateKey());
  const diff = Math.round((today - date) / 86400000);
  if (diff === 0) return "Hari ini";
  if (diff === 1) return "Kemarin";
  return `${DAYS[date.getDay()]}, ${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

function getTransactions() {
  const stored = readStorage(STORAGE.transactions, []);
  if (!Array.isArray(stored)) return [];
  return stored.filter(tx =>
    tx && Number(tx.amount) > 0 && parseLocalDate(tx.date)
  );
}

function saveTransactions(list) {
  if (!writeStorage(STORAGE.transactions, list)) {
    showAlert("Transaksi belum bisa disimpan. Periksa ruang penyimpanan browser.");
    return false;
  }
  updateFinanceSummary();
  updateMoreSummary();
  renderFinance();
  return true;
}

function budgetMap() {
  const v = readStorage(STORAGE.budget, 0);
  return v && typeof v === "object" ? v : { "0000-00": Number(v) || 0 };
}

function budgetKey(year, month) {
  return `${year}-${String(month + 1).padStart(2, "0")}`;
}

/* Anggaran bulan ini = yang terakhir diatur pada bulan itu atau sebelumnya */
function getBudget(year = new Date().getFullYear(), month = new Date().getMonth()) {
  const map = budgetMap();
  const keys = Object.keys(map).filter(k => k <= budgetKey(year, month)).sort();
  return keys.length ? Math.max(0, Number(map[keys[keys.length - 1]]) || 0) : 0;
}

function setBudget(year, month, value) {
  const map = budgetMap();
  map[budgetKey(year, month)] = value;
  return writeStorage(STORAGE.budget, map);
}

function renderFinance() {
  const listEl = document.getElementById("fin-list");
  if (!listEl) return;

  const { year, month } = finState;
  const now = new Date();
  const isCurrent = year === now.getFullYear() && month === now.getMonth();

  const all = getTransactions();
  const monthTx = all.filter(tx => finInMonth(tx, year, month));
  const sumOf = (list, type) => list
    .filter(tx => finType(tx) === type)
    .reduce((sum, tx) => sum + Number(tx.amount), 0);

  const income = sumOf(monthTx, "income");
  const expense = sumOf(monthTx, "expense");
  /* Saldo awal = semua transaksi sebelum tanggal 1 bulan ini, jadi sisa bulan lalu terbawa */
  const start = new Date(year, month, 1);
  const net = list => sumOf(list, "income") - sumOf(list, "expense");
  const opening = net(all.filter(tx => parseLocalDate(tx.date) < start));
  const balance = opening + income - expense;

  /* Header bulan */
  document.getElementById("fin-month-label").textContent = `${MONTHS[month]} ${year}`;
  document.getElementById("fin-next").disabled =
    year > now.getFullYear() || (year === now.getFullYear() && month >= now.getMonth());

  /* Ringkasan */
  const balanceEl = document.getElementById("fin-balance");
  balanceEl.textContent = formatRupiah(balance);
  balanceEl.classList.toggle("negative", balance < 0);
  document.getElementById("fin-income").textContent = formatRupiah(income);
  document.getElementById("fin-expense").textContent = formatRupiah(expense);
  document.getElementById("fin-total-balance").textContent = formatRupiah(opening);

  /* Anggaran */
  const budget = getBudget(year, month);
  const pct = budget > 0 ? Math.round(expense / budget * 100) : 0;
  const fill = document.getElementById("fin-budget-fill");
  const hint = document.getElementById("fin-budget-hint");

  document.getElementById("fin-budget-spent").textContent = formatRupiah(expense);
  document.getElementById("fin-budget-of").textContent =
    budget > 0 ? `dari ${formatRupiah(budget)}` : "dari belum diatur";
  fill.style.width = `${Math.min(100, pct)}%`;
  fill.dataset.state = pct >= 100 ? "over" : pct >= 80 ? "warn" : "ok";
  document.getElementById("fin-edit-budget").textContent = budget > 0 ? "Ubah" : "Atur";

  document.getElementById("fin-budget-caption").textContent = budget <= 0
    ? "Atur anggaran untuk memantau pengeluaranmu."
    : expense > budget
      ? `Melebihi anggaran ${formatRupiah(expense - budget)} (${pct}%)`
      : `Sisa ${formatRupiah(budget - expense)} · ${pct}% terpakai`;

  if (budget > 0 && isCurrent && expense < budget) {
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysLeft = daysInMonth - now.getDate() + 1;
    hint.textContent = `Batas aman ±${formatRupiah(Math.floor((budget - expense) / daysLeft))} per hari untuk ${daysLeft} hari ke depan.`;
    hint.hidden = false;
  } else {
    hint.hidden = true;
  }

  /* Tren 6 bulan */
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(year, month - i, 1);
    const value = sumOf(
      all.filter(tx => finInMonth(tx, d.getFullYear(), d.getMonth())),
      "expense"
    );
    months.push({ label: MONTHS[d.getMonth()].slice(0, 3), value, active: i === 0 });
  }
  const maxValue = Math.max(...months.map(item => item.value), 1);
  document.getElementById("fin-trend").innerHTML = months.map(item => {
    const height = item.value > 0 ? Math.max(6, Math.round(item.value / maxValue * 100)) : 0;
    return `
      <div class="fin-bar ${item.active ? "active" : ""}">
        <span class="fin-bar-value">${item.value > 0 ? finShortMoney(item.value) : ""}</span>
        <div class="fin-bar-slot"><i style="height:${height}%"></i></div>
        <small>${item.label}</small>
      </div>`;
  }).join("");

  /* Kategori */
  const byCategory = {};
  monthTx.filter(tx => finType(tx) === "expense").forEach(tx => {
    const cat = finCategory("expense", tx.category);
    byCategory[cat.id] = (byCategory[cat.id] || 0) + Number(tx.amount);
  });
  const rows = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);
  const catsEl = document.getElementById("fin-categories");

  catsEl.innerHTML = rows.length ? rows.map(([id, value]) => {
    const cat = finCategory("expense", id);
    const share = expense > 0 ? Math.round(value / expense * 100) : 0;
    return `
      <div class="fin-cat-row" style="--c:${cat.color}">
        <div class="fin-cat-icon">${finIcon(cat.icon)}</div>
        <div class="fin-cat-main">
          <div class="fin-cat-line"><strong>${cat.label}</strong><span>${formatRupiah(value)}</span></div>
          <div class="fin-cat-track"><i style="width:${share}%"></i></div>
        </div>
        <em>${share}%</em>
      </div>`;
  }).join("") : `<p class="fin-empty-line">Belum ada pengeluaran bulan ini.</p>`;

  /* Filter */
  document.getElementById("fin-count-all").textContent = monthTx.length;
  document.getElementById("fin-count-expense").textContent =
    monthTx.filter(tx => finType(tx) === "expense").length;
  document.getElementById("fin-count-income").textContent =
    monthTx.filter(tx => finType(tx) === "income").length;
  document.querySelectorAll("[data-fin-filter]").forEach(button => {
    const active = button.dataset.finFilter === finState.filter;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", active ? "true" : "false");
  });

  /* Daftar transaksi */
  const visible = monthTx
    .filter(tx => finState.filter === "all" || finType(tx) === finState.filter)
    .sort((a, b) =>
      b.date.localeCompare(a.date) ||
      (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0)
    );

  if (!visible.length) {
    listEl.innerHTML = `
      <div class="task-empty-state">
        <div class="task-empty-icon">
          <svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18M16 15h2"/></svg>
        </div>
        <strong>${monthTx.length ? "Belum ada di sini" : "Belum ada transaksi"}</strong>
        <p>${monthTx.length ? "Transaksi dengan filter ini akan muncul di sini." : "Catat uang masuk dan keluar agar keuanganmu terpantau."}</p>
        ${monthTx.length ? "" : '<button type="button" class="empty-add-task" data-fin-action="add">Catat transaksi pertama</button>'}
      </div>`;
    return;
  }

  const groups = [];
  visible.forEach(tx => {
    const last = groups[groups.length - 1];
    if (last && last.date === tx.date) last.items.push(tx);
    else groups.push({ date: tx.date, items: [tx] });
  });

  listEl.innerHTML = groups.map(group => {
    const dayNet = group.items.reduce(
      (sum, tx) => sum + (finType(tx) === "income" ? 1 : -1) * Number(tx.amount), 0
    );
    return `
      <div class="fin-day">
        <div class="fin-day-head">
          <span>${escapeHTML(finDayLabel(group.date))}</span>
          <span>${dayNet < 0 ? "−" : "+"}${formatRupiah(Math.abs(dayNet))}</span>
        </div>
        ${group.items.map(tx => {
          const type = finType(tx);
          const cat = finCategory(type, tx.category);
          const id = escapeHTML(tx.id);
          const title = escapeHTML(tx.note || cat.label);
          return `
            <article class="fin-tx">
              <div class="fin-tx-icon" style="--c:${cat.color}">${finIcon(cat.icon)}</div>
              <div class="fin-tx-body">
                <strong>${title}</strong>
                <span>${tx.note ? cat.label : (type === "income" ? "Pemasukan" : "Pengeluaran")}</span>
              </div>
              <div class="fin-tx-side">
                <b class="${type === "income" ? "in" : "out"}">${type === "income" ? "+" : "−"}${formatRupiah(Number(tx.amount))}</b>
                <div class="fin-tx-actions">
                  <button type="button" data-fin-action="edit" data-id="${id}" aria-label="Edit transaksi">
                    <svg viewBox="0 0 24 24"><path d="m14 6 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16l-1 4Z"/></svg>
                  </button>
                  <button type="button" data-fin-action="delete" data-id="${id}" aria-label="Hapus transaksi">
                    <svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 14h10l1-14M9 7V4h6v3"/></svg>
                  </button>
                </div>
              </div>
            </article>`;
        }).join("")}
      </div>`;
  }).join("");
}

/* Ringkasan di menu Lainnya */
function updateMoreSummary() {
  updateRoutineMoreCaption();

  const caption = document.getElementById("more-finance-caption");
  if (!caption) return;

  const now = new Date();
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const monthTx = getTransactions().filter(tx => parseLocalDate(tx.date) < end);

  if (!monthTx.length) {
    caption.textContent = "Catat uang masuk dan keluar";
    return;
  }

  const balance = monthTx.reduce(
    (sum, tx) => sum + (finType(tx) === "income" ? 1 : -1) * Number(tx.amount), 0
  );
  caption.textContent = `Saldo ${formatRupiah(balance)}`;
}

/* ---------- Form transaksi ---------- */

function finOpenOverlay(id) {
  const el = document.getElementById(id);
  el.classList.add("open");
  el.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
}

function finCloseOverlay(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove("open");
  el.setAttribute("aria-hidden", "true");
  document.body.classList.remove("modal-open");
}

function finFormatAmountInput(input) {
  const digits = input.value.replace(/\D/g, "").slice(0, 12);
  input.value = digits ? Number(digits).toLocaleString("id-ID") : "";
}

function finParseAmount(value) {
  return Number(String(value).replace(/\D/g, "").slice(0, 12)) || 0;
}

function renderFinCategoryGrid(type, selected) {
  const list = FIN_CATEGORIES[type];
  const chosen = list.some(item => item.id === selected) ? selected : list[0].id;

  document.getElementById("fin-cat-grid").innerHTML = list.map(cat => `
    <label class="fin-cat-option" style="--c:${cat.color}">
      <input type="radio" name="fin-cat" value="${cat.id}" ${cat.id === chosen ? "checked" : ""}>
      <span><i>${finIcon(cat.icon)}</i>${cat.label}</span>
    </label>`).join("");
}

function openFinForm(tx = null) {
  document.getElementById("fin-form").reset();

  const type = tx ? finType(tx) : "expense";
  document.getElementById("fin-edit-id").value = tx ? tx.id : "";
  document.getElementById("fin-form-title").textContent = tx ? "Edit transaksi" : "Transaksi baru";
  document.getElementById("save-fin-button").textContent = tx ? "Simpan perubahan" : "Simpan";
  document.querySelector(`input[name="fin-type"][value="${type}"]`).checked = true;

  const amountInput = document.getElementById("fin-amount-input");
  amountInput.value = tx ? Number(tx.amount).toLocaleString("id-ID") : "";

  let defaultDate = dateKey();
  const viewingOther =
    finState.year !== new Date().getFullYear() || finState.month !== new Date().getMonth();
  if (!tx && viewingOther) {
    defaultDate = dateKey(new Date(finState.year, finState.month, 1));
  }
  document.getElementById("fin-date-input").value = tx ? tx.date : defaultDate;
  refreshDateTrigger("fin-date-input");
  document.getElementById("fin-note-input").value = tx ? tx.note || "" : "";

  renderFinCategoryGrid(type, tx ? tx.category : null);
  finOpenOverlay("fin-modal");
  setTimeout(() => amountInput.focus(), 120);
}

function handleFinSubmit(event) {
  event.preventDefault();

  const amount = finParseAmount(document.getElementById("fin-amount-input").value);
  const type = document.querySelector('input[name="fin-type"]:checked')?.value || "expense";
  const category = document.querySelector('input[name="fin-cat"]:checked')?.value || "other";
  const date = document.getElementById("fin-date-input").value;
  const note = document.getElementById("fin-note-input").value.trim();
  const editId = document.getElementById("fin-edit-id").value;

  if (amount <= 0) {
    document.getElementById("fin-amount-input").focus();
    return;
  }
  if (!parseLocalDate(date)) {
    document.querySelector('[data-date-for="fin-date-input"]').focus();
    return;
  }

  const list = getTransactions();
  if (editId) {
    const index = list.findIndex(tx => String(tx.id) === String(editId));
    if (index !== -1) list[index] = { ...list[index], type, amount, category, date, note };
  } else {
    list.push({
      id: `fin-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type, amount, category, date, note,
      createdAt: Date.now()
    });
  }

  const saved = parseLocalDate(date);
  finState.year = saved.getFullYear();
  finState.month = saved.getMonth();

  if (saveTransactions(list)) {
    finCloseOverlay("fin-modal");
    if (navigator.vibrate) navigator.vibrate(10);
  }
}

function openFinBudgetForm() {
  const budget = getBudget(finState.year, finState.month);
  const input = document.getElementById("fin-budget-input");
  input.value = budget > 0 ? budget.toLocaleString("id-ID") : "";
  finOpenOverlay("fin-budget-modal");
  setTimeout(() => input.focus(), 120);
}

function saveBudgetValue(value) {
  if (!setBudget(finState.year, finState.month, value)) {
    showAlert("Anggaran belum bisa disimpan. Periksa ruang penyimpanan browser.");
    return;
  }
  finCloseOverlay("fin-budget-modal");
  updateFinanceSummary();
  renderFinance();
}

function initializeFinance() {
  const list = document.getElementById("fin-list");
  if (!list || list.dataset.initialized === "true") return;
  list.dataset.initialized = "true";

  document.getElementById("open-fin-form").addEventListener("click", () => openFinForm());
  document.getElementById("close-fin-form").addEventListener("click", () => finCloseOverlay("fin-modal"));
  document.getElementById("cancel-fin-form").addEventListener("click", () => finCloseOverlay("fin-modal"));
  document.getElementById("fin-form").addEventListener("submit", handleFinSubmit);

  document.getElementById("fin-modal").addEventListener("click", event => {
    if (event.target.id === "fin-modal") finCloseOverlay("fin-modal");
  });

  document.querySelectorAll('input[name="fin-type"]').forEach(radio => {
    radio.addEventListener("change", () => renderFinCategoryGrid(radio.value, null));
  });

  document.getElementById("fin-amount-input")
    .addEventListener("input", event => finFormatAmountInput(event.target));
  document.getElementById("fin-budget-input")
    .addEventListener("input", event => finFormatAmountInput(event.target));

  /* Anggaran */
  document.getElementById("fin-edit-budget").addEventListener("click", openFinBudgetForm);
  document.getElementById("close-fin-budget").addEventListener("click", () => finCloseOverlay("fin-budget-modal"));
  document.getElementById("fin-budget-modal").addEventListener("click", event => {
    if (event.target.id === "fin-budget-modal") finCloseOverlay("fin-budget-modal");
  });
  document.getElementById("fin-budget-form").addEventListener("submit", event => {
    event.preventDefault();
    saveBudgetValue(finParseAmount(document.getElementById("fin-budget-input").value));
  });
  document.getElementById("clear-fin-budget").addEventListener("click", () => saveBudgetValue(0));

  /* Navigasi bulan */
  document.getElementById("fin-prev").addEventListener("click", () => {
    const d = new Date(finState.year, finState.month - 1, 1);
    finState.year = d.getFullYear();
    finState.month = d.getMonth();
    renderFinance();
  });
  document.getElementById("fin-next").addEventListener("click", () => {
    const d = new Date(finState.year, finState.month + 1, 1);
    finState.year = d.getFullYear();
    finState.month = d.getMonth();
    renderFinance();
  });

  /* Filter */
  document.querySelectorAll("[data-fin-filter]").forEach(button => {
    button.addEventListener("click", () => {
      finState.filter = button.dataset.finFilter;
      renderFinance();
    });
  });

  /* Aksi pada daftar */
  list.addEventListener("click", event => {
    const button = event.target.closest("[data-fin-action]");
    if (!button) return;

    const action = button.dataset.finAction;
    if (action === "add") {
      openFinForm();
      return;
    }

    const items = getTransactions();
    const tx = items.find(item => String(item.id) === String(button.dataset.id));
    if (!tx) return;

    if (action === "edit") {
      openFinForm(tx);
    } else if (action === "delete") {
      const label = tx.note || finCategory(finType(tx), tx.category).label;
      confirmDelete("transaksi", label).then(ok => {
        if (ok) saveTransactions(getTransactions().filter(item => String(item.id) !== String(tx.id)));
      });
    }
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      finCloseOverlay("fin-modal");
      finCloseOverlay("fin-budget-modal");
    }
  });

  renderFinance();
}

/* =====================================
   DIALOG KUSTOM (pengganti confirm/alert)
===================================== */

const DIALOG_ICONS = {
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 14h10l1-14M9 7V4h6v3"/>',
  alert: '<path d="M12 8v5M12 16.5h.01"/><circle cx="12" cy="12" r="9"/>'
};

let dialogResolver = null;

function closeDialog(result) {
  const backdrop = document.getElementById("app-dialog");
  if (!backdrop || !dialogResolver) return;

  backdrop.classList.remove("open");
  backdrop.setAttribute("aria-hidden", "true");

  const resolve = dialogResolver;
  dialogResolver = null;
  resolve(result);
}

function showDialog({
  title = "Konfirmasi",
  message = "",
  confirmText = "OK",
  cancelText = "Batal",
  danger = false,
  icon = "alert",
  hideCancel = false
} = {}) {
  const backdrop = document.getElementById("app-dialog");
  if (!backdrop) return Promise.resolve(window.confirm(message));

  if (dialogResolver) closeDialog(false);

  document.getElementById("dialog-title").textContent = title;
  document.getElementById("dialog-message").textContent = message;
  document.getElementById("dialog-icon").innerHTML =
    `<svg viewBox="0 0 24 24">${DIALOG_ICONS[icon] || DIALOG_ICONS.alert}</svg>`;
  document.getElementById("dialog-icon").classList.toggle("danger", danger);

  const confirmBtn = document.getElementById("dialog-confirm");
  const cancelBtn = document.getElementById("dialog-cancel");
  confirmBtn.textContent = confirmText;
  confirmBtn.classList.toggle("danger", danger);
  cancelBtn.textContent = cancelText;
  cancelBtn.hidden = hideCancel;
  document.querySelector(".dialog-actions").classList.toggle("single", hideCancel);

  backdrop.classList.add("open");
  backdrop.setAttribute("aria-hidden", "false");
  if (navigator.vibrate) navigator.vibrate(10);

  setTimeout(() => (hideCancel ? confirmBtn : cancelBtn).focus(), 80);

  return new Promise(resolve => {
    dialogResolver = resolve;
  });
}

function confirmDelete(kind, name) {
  return showDialog({
    title: `Hapus ${kind}?`,
    message: name
      ? `"${name}" akan dihapus dan tidak bisa dikembalikan.`
      : `${kind} ini akan dihapus dan tidak bisa dikembalikan.`,
    confirmText: "Hapus",
    cancelText: "Batal",
    danger: true,
    icon: "trash"
  });
}

function showAlert(message, title = "Terjadi masalah") {
  return showDialog({
    title,
    message,
    confirmText: "Mengerti",
    hideCancel: true,
    icon: "alert"
  });
}

function initializeDialog() {
  const backdrop = document.getElementById("app-dialog");
  if (!backdrop || backdrop.dataset.initialized === "true") return;
  backdrop.dataset.initialized = "true";

  document.getElementById("dialog-confirm")
    .addEventListener("click", () => closeDialog(true));
  document.getElementById("dialog-cancel")
    .addEventListener("click", () => closeDialog(false));

  backdrop.addEventListener("click", event => {
    if (event.target === backdrop) closeDialog(false);
  });

  // Escape menutup dialog lebih dulu, tanpa ikut menutup form di belakangnya
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && dialogResolver) {
      event.stopImmediatePropagation();
      closeDialog(false);
    }
  }, true);
}

/* =====================================
   KALENDER PEMILIH TANGGAL
===================================== */

const calState = {
  inputId: null,
  year: new Date().getFullYear(),
  month: new Date().getMonth(),
  clearable: false
};

function formatDateButton(value) {
  const date = parseLocalDate(value);
  if (!date) return null;
  return `${DAYS[date.getDay()].slice(0, 3)}, ${date.getDate()} ${MONTHS[date.getMonth()].slice(0, 3)} ${date.getFullYear()}`;
}

function refreshDateTrigger(inputId) {
  const input = document.getElementById(inputId);
  const trigger = document.querySelector(`[data-date-for="${inputId}"]`);
  if (!input || !trigger) return;

  const label = formatDateButton(input.value);
  trigger.querySelector(".date-trigger-text").textContent =
    label || trigger.dataset.placeholder || "Pilih tanggal";
  trigger.classList.toggle("has-value", Boolean(label));
}

function calMarkers() {
  // Tandai tanggal yang sudah punya tugas aktif (hanya untuk kolom tenggat tugas)
  if (calState.inputId !== "task-date-input") return new Set();
  return new Set(
    getTasks()
      .filter(task => !task.completed && parseLocalDate(task.dueDate))
      .map(task => task.dueDate)
  );
}

function renderCalendar() {
  const { year, month } = calState;
  const selected = document.getElementById(calState.inputId).value;
  const today = dateKey();
  const markers = calMarkers();

  document.getElementById("cal-title").textContent = `${MONTHS[month]} ${year}`;

  const offset = (new Date(year, month, 1).getDay() + 6) % 7; // minggu dimulai Senin
  const total = new Date(year, month + 1, 0).getDate();

  let html = "";
  for (let i = 0; i < offset; i++) html += '<span class="cal-empty"></span>';

  for (let day = 1; day <= total; day++) {
    const key = dateKey(new Date(year, month, day));
    const classes = ["cal-day"];
    if (key === today) classes.push("is-today");
    if (key === selected) classes.push("is-selected");
    if (markers.has(key)) classes.push("has-task");
    html += `<button type="button" class="${classes.join(" ")}" data-cal-date="${key}" aria-label="${day} ${MONTHS[month]} ${year}"${key === selected ? ' aria-pressed="true"' : ""}>${day}</button>`;
  }

  document.getElementById("cal-grid").innerHTML = html;
}

function openCalendar(trigger) {
  const inputId = trigger.dataset.dateFor;
  const input = document.getElementById(inputId);
  if (!input) return;

  calState.inputId = inputId;
  calState.clearable = trigger.dataset.clearable === "true";

  const current = parseLocalDate(input.value) || new Date();
  calState.year = current.getFullYear();
  calState.month = current.getMonth();

  document.getElementById("cal-clear").hidden = !calState.clearable;

  renderCalendar();

  const backdrop = document.getElementById("cal-picker");
  backdrop.classList.add("open");
  backdrop.setAttribute("aria-hidden", "false");
}

function closeCalendar() {
  const backdrop = document.getElementById("cal-picker");
  if (!backdrop) return;
  backdrop.classList.remove("open");
  backdrop.setAttribute("aria-hidden", "true");
}

function pickCalendarDate(key) {
  const input = document.getElementById(calState.inputId);
  if (!input) return;
  input.value = key;
  refreshDateTrigger(calState.inputId);
  if (navigator.vibrate) navigator.vibrate(10);
  closeCalendar();
}

function shiftCalendarMonth(step) {
  const d = new Date(calState.year, calState.month + step, 1);
  calState.year = d.getFullYear();
  calState.month = d.getMonth();
  renderCalendar();
}

function initializeCalendar() {
  const backdrop = document.getElementById("cal-picker");
  if (!backdrop || backdrop.dataset.initialized === "true") return;
  backdrop.dataset.initialized = "true";

  document.addEventListener("click", event => {
    const trigger = event.target.closest(".date-trigger");
    if (trigger) openCalendar(trigger);
  });

  backdrop.addEventListener("click", event => {
    if (event.target === backdrop) closeCalendar();
  });

  document.getElementById("cal-prev").addEventListener("click", () => shiftCalendarMonth(-1));
  document.getElementById("cal-next").addEventListener("click", () => shiftCalendarMonth(1));
  document.getElementById("cal-close").addEventListener("click", closeCalendar);

  document.getElementById("cal-clear").addEventListener("click", () => {
    pickCalendarDate("");
  });

  document.getElementById("cal-grid").addEventListener("click", event => {
    const button = event.target.closest("[data-cal-date]");
    if (button) pickCalendarDate(button.dataset.calDate);
  });

  document.getElementById("cal-quick").addEventListener("click", event => {
    const button = event.target.closest("[data-cal-add]");
    if (!button) return;
    const date = new Date();
    date.setDate(date.getDate() + Number(button.dataset.calAdd));
    pickCalendarDate(dateKey(date));
  });

  // Escape menutup kalender lebih dulu
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && backdrop.classList.contains("open")) {
      event.stopImmediatePropagation();
      closeCalendar();
    }
  }, true);

  refreshDateTrigger("task-date-input");
  refreshDateTrigger("fin-date-input");
}

/* =====================================
   PENGATURAN (notifikasi, Hyper Island, cadangan)
===================================== */

function androidName(sdk) {
  const names = { 36: "16", 35: "15", 34: "14", 33: "13", 32: "12L", 31: "12", 30: "11", 29: "10" };
  return names[sdk] || `API ${sdk}`;
}

function setStatusRow(label, value, tone) {
  return `<div class="set-status-row"><span>${escapeHTML(label)}</span><b class="${tone || ""}">${escapeHTML(value)}</b></div>`;
}

async function refreshSettingsStatus() {
  const box = document.getElementById("set-status");
  if (!box) return;

  const timer = Notifier.timer();
  if (!timer) {
    box.innerHTML = setStatusRow("Mode", "Browser (fitur native hanya di APK)", "warn");
    return;
  }

  try {
    const info = await timer.getInfo();
    const live = info.sdk >= 36
      ? (info.liveUpdates ? ["Aktif", "ok"] : ["Dimatikan di pengaturan", "warn"])
      : ["Perlu Android 16 / HyperOS 3", "warn"];

    box.innerHTML =
      setStatusRow("Perangkat", `${info.manufacturer} · Android ${androidName(info.sdk)}`) +
      setStatusRow("Live Updates / Hyper Island", live[0], live[1]) +
      setStatusRow("Alarm tepat waktu", info.exactAlarm ? "Aktif" : "Belum aktif", info.exactAlarm ? "ok" : "warn");
  } catch (error) {
    box.innerHTML = setStatusRow("Status", "Gagal membaca info perangkat", "warn");
  }
}

function canonicalBackupData(data) {
  return JSON.stringify(Object.keys(data).sort().map(key => [key, data[key]]));
}

async function backupChecksum(data) {
  if (!window.crypto || !window.crypto.subtle || typeof TextEncoder === "undefined") {
    throw new Error("Perangkat tidak mendukung pemeriksaan integritas SHA-256.");
  }
  const bytes = new TextEncoder().encode(canonicalBackupData(data));
  const digest = await window.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

async function collectBackup() {
  const data = window.OrbitDataCore
    ? window.OrbitDataCore.snapshot()
    : (() => {
        const out = {};
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.startsWith("schoolhub.")) out[key] = localStorage.getItem(key);
        }
        return out;
      })();
  const checksum = await backupChecksum(data);
  return {
    text: JSON.stringify({
      app: "orbit",
      version: 2,
      savedAt: new Date().toISOString(),
      checksum: { algorithm: "SHA-256", value: checksum },
      data
    }),
    count: Object.keys(data).length
  };
}

async function collectEncryptedBackup(passphrase) {
  if (!window.OrbitBackupCrypto) throw new Error("Modul enkripsi backup tidak tersedia.");
  const backup = await collectBackup();
  const envelope = await window.OrbitBackupCrypto.encrypt(backup.text, passphrase);
  return { text: JSON.stringify(envelope), count: backup.count };
}

function requestBackupPassphrase(confirmPassphrase = false) {
  return new Promise(resolve => {
    const existing = document.getElementById("backup-passphrase-modal");
    if (existing) existing.remove();
    const styleId = "backup-passphrase-style";
    if (!document.getElementById(styleId)) {
      const style = document.createElement("style");
      style.id = styleId;
      style.textContent = `
        .bp-backdrop{position:fixed;inset:0;z-index:700;display:flex;align-items:center;justify-content:center;padding:22px;background:rgba(0,0,0,.68);backdrop-filter:blur(14px);opacity:0;visibility:hidden;transition:opacity .2s ease,visibility .2s ease}
        .bp-backdrop.open{opacity:1;visibility:visible}
        .bp-panel{width:min(100%,380px);padding:22px;border:1px solid var(--border,rgba(255,255,255,.12));border-radius:24px;background:var(--raised,var(--card,#1c1c1e));box-shadow:0 24px 70px rgba(0,0,0,.45);transform:translateY(8px);transition:transform .2s ease}
        .bp-backdrop.open .bp-panel{transform:translateY(0)}
        .bp-panel h3{margin:0 0 8px;font-size:19px;letter-spacing:-.4px;color:var(--text)}
        .bp-panel p{margin:0 0 18px;color:var(--muted);font-size:13px;line-height:1.5}
        .bp-field{display:grid;gap:7px;margin:12px 0;text-align:left}
        .bp-field label{font-size:12px;font-weight:650;color:var(--muted)}
        .bp-field input{width:100%;min-height:48px;padding:0 14px;border:1px solid var(--border,rgba(255,255,255,.14));border-radius:14px;background:var(--card,#242426);color:var(--text);font:inherit;box-sizing:border-box}
        .bp-warning{padding:11px 12px;border-radius:13px;background:rgb(var(--ink) / .06);font-size:12px!important}
        .bp-error{min-height:18px;margin:4px 0 12px!important;color:#ff9a9a!important}
        .bp-actions{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:8px}
        .bp-actions button{min-height:46px;border:1px solid var(--border,rgba(255,255,255,.12));border-radius:14px;background:var(--card,#29292b);color:var(--text);font:inherit;font-size:13px;font-weight:700}
        .bp-actions .bp-primary{background:var(--accent,#f5f5f7);color:var(--on-accent,#111);border-color:transparent}
        .bp-actions button:focus-visible,.bp-field input:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
        @media(prefers-reduced-motion:reduce){.bp-backdrop,.bp-panel{transition:none}}
      `;
      document.head.append(style);
    }
    const backdrop = document.createElement("div");
    backdrop.id = "backup-passphrase-modal";
    backdrop.className = "bp-backdrop";
    backdrop.setAttribute("role", "presentation");
    const panel = document.createElement("section");
    panel.className = "bp-panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-labelledby", "bp-title");
    const title = document.createElement("h3");
    title.id = "bp-title";
    title.textContent = confirmPassphrase ? "Enkripsi cadangan" : "Buka cadangan terenkripsi";
    const description = document.createElement("p");
    description.textContent = confirmPassphrase
      ? "Buat passphrase minimal 12 karakter dan konfirmasi sebelum file dibuat."
      : "Masukkan passphrase yang digunakan saat membuat file cadangan ini.";
    panel.append(title, description);
    const makeField = (id, labelText, autocomplete) => {
      const wrap = document.createElement("div");
      wrap.className = "bp-field";
      const label = document.createElement("label");
      label.htmlFor = id;
      label.textContent = labelText;
      const input = document.createElement("input");
      input.id = id;
      input.type = "password";
      input.autocomplete = autocomplete;
      input.minLength = 12;
      input.maxLength = 1024;
      input.required = true;
      input.spellcheck = false;
      wrap.append(label, input);
      return { wrap, input };
    };
    const first = makeField("bp-passphrase", "Passphrase", confirmPassphrase ? "new-password" : "current-password");
    panel.append(first.wrap);
    let second = null;
    if (confirmPassphrase) {
      second = makeField("bp-passphrase-confirm", "Ulangi passphrase", "new-password");
      panel.append(second.wrap);
      const warning = document.createElement("p");
      warning.className = "bp-warning";
      warning.textContent = "Jika passphrase hilang, Orbit tidak dapat memulihkan isi backup. Passphrase tidak disimpan oleh aplikasi.";
      panel.append(warning);
    }
    const error = document.createElement("p");
    error.className = "bp-error";
    error.setAttribute("aria-live", "polite");
    panel.append(error);
    const actions = document.createElement("div");
    actions.className = "bp-actions";
    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.textContent = "Batal";
    const submit = document.createElement("button");
    submit.type = "submit";
    submit.className = "bp-primary";
    submit.textContent = confirmPassphrase ? "Enkripsi" : "Buka backup";
    actions.append(cancel, submit);
    const form = document.createElement("form");
    form.append(panel);
    panel.append(actions);
    backdrop.append(form);
    document.body.append(backdrop);
    let settled = false;
    const finish = value => {
      if (settled) return;
      settled = true;
      document.removeEventListener("keydown", onKey);
      backdrop.remove();
      resolve(value);
    };
    const onKey = event => { if (event.key === "Escape") finish(null); };
    cancel.addEventListener("click", () => finish(null));
    backdrop.addEventListener("click", event => { if (event.target === backdrop) finish(null); });
    form.addEventListener("submit", event => {
      event.preventDefault();
      const value = first.input.value;
      try {
        window.OrbitBackupCrypto.validatePassphrase(value);
      } catch (validationError) {
        error.textContent = validationError.message;
        first.input.focus();
        return;
      }
      if (second && value !== second.input.value) {
        error.textContent = "Konfirmasi passphrase tidak sama.";
        second.input.focus();
        return;
      }
      finish(value);
    });
    document.addEventListener("keydown", onKey);
    requestAnimationFrame(() => {
      backdrop.classList.add("open");
      first.input.focus();
    });
  });
}

function validateNativeBackupResult(result, filename) {
  return Boolean(
    result &&
    typeof result.uri === "string" &&
    result.uri.startsWith("content://") &&
    result.filename === filename &&
    result.directory === "Download/Orbit"
  );
}

async function downloadBackupFile() {
  const passphrase = await requestBackupPassphrase(true);
  if (passphrase === null) {
    showBackupMessage("Pembuatan cadangan dibatalkan. Data tidak berubah.");
    return;
  }
  let backup;
  try { backup = await collectEncryptedBackup(passphrase); }
  catch (error) {
    showBackupMessage(error.message || "Gagal mengenkripsi cadangan.");
    return;
  }

  const filename = "orbit-backup-encrypted-" + new Date().toISOString().slice(0, 10) + ".json";
  const cap = window.Capacitor;
  const nativeSaver = cap && cap.Plugins && cap.Plugins.OrbitFileSaver;
  const isNativeApp = Boolean(
    (cap && typeof cap.isNativePlatform === "function" && cap.isNativePlatform()) ||
    nativeSaver
  );

  // APK tidak boleh diam-diam jatuh ke unduhan browser jika plugin native hilang.
  if (isNativeApp) {
    if (!nativeSaver || typeof nativeSaver.saveBackup !== "function") {
      showBackupMessage("Penyimpan file Android tidak tersedia pada APK ini. Pasang APK hasil build terbaru, lalu coba lagi.");
      return;
    }

    try {
      const result = await nativeSaver.saveBackup({ filename, content: backup.text });
      if (!validateNativeBackupResult(result, filename)) {
        throw new Error("Android tidak mengembalikan konfirmasi file yang valid.");
      }
      showBackupMessage("Cadangan terverifikasi tersimpan di Download/Orbit/" + result.filename + " (" + backup.count + " data).");
      return;
    } catch (error) {
      showBackupMessage("Android gagal mengonfirmasi penyimpanan: " + (error && error.message ? error.message : "kesalahan tidak diketahui") + ". Tidak ada pesan sukses yang ditampilkan. Gunakan Salin cadangan sebagai alternatif.");
      return;
    }
  }

  // Browser: unduhan dimulai, tetapi browser/OS menentukan lokasi dan konfirmasinya.
  try {
    const blob = new Blob([backup.text], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.style.display = "none";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    showBackupMessage("Permintaan unduhan dikirim ke browser. Periksa notifikasi unduhan atau folder Download; Orbit tidak dapat memastikan lokasi penyimpanan browser.");
  } catch (error) {
    showBackupMessage("Unduhan file tidak didukung pada konteks ini. Gunakan Salin cadangan sebagai alternatif.");
  }
}

async function importBackupFile(file) {
  if (!file) return;
  if (file.size > 9 * 1024 * 1024) {
    showBackupMessage("File cadangan terlalu besar. Batasnya 9 MB.");
    return;
  }
  try {
    const raw = await file.text();
    document.getElementById("backup-text").value = raw;
    await restoreBackup(raw);
  } catch (error) {
    showBackupMessage("File tidak dapat dibaca. Data saat ini tetap aman.");
  }
}

function getDriveAuthPlugin() {
  const cap = window.Capacitor;
  if (!cap || typeof cap.isNativePlatform !== "function" || !cap.isNativePlatform()) return null;
  return cap.Plugins && cap.Plugins.OrbitDriveAuth ? cap.Plugins.OrbitDriveAuth : null;
}

function showDriveMessage(message) {
  const el = document.getElementById("drive-msg");
  if (!el) return;
  el.textContent = message;
  el.hidden = false;
}

function updateDriveUI() {
  const connected = Boolean(window.OrbitDriveClient && window.OrbitDriveClient.hasSession());
  const state = document.getElementById("drive-state");
  const connect = document.getElementById("drive-connect");
  const disconnect = document.getElementById("drive-disconnect");
  const actions = document.getElementById("drive-actions");
  if (!state || !connect || !disconnect || !actions) return;
  state.textContent = connected ? "Terhubung sementara" : "Belum terhubung";
  state.classList.toggle("is-connected", connected);
  connect.hidden = connected;
  disconnect.hidden = !connected;
  actions.hidden = !connected;
}

async function connectGoogleDrive() {
  const auth = getDriveAuthPlugin();
  if (!auth || typeof auth.authorize !== "function") {
    showDriveMessage("Fitur Google Drive hanya tersedia pada APK Orbit terbaru.");
    return;
  }
  const button = document.getElementById("drive-connect");
  button.disabled = true;
  button.textContent = "Menghubungkan...";
  try {
    const result = await auth.authorize();
    if (!result || typeof result.accessToken !== "string" || !window.OrbitDriveClient) {
      throw new Error("Respons otorisasi Google tidak valid.");
    }
    window.OrbitDriveClient.setAccessToken(result.accessToken, result.expiresInSeconds);
    updateDriveUI();
    showDriveMessage("Google Drive siap digunakan. Orbit hanya meminta izin drive.file; token tidak disimpan ke penyimpanan aplikasi.");
    await refreshDriveBackups();
  } catch (error) {
    showDriveMessage(error && error.message ? error.message : "Tidak dapat menghubungkan Google Drive.");
  } finally {
    button.disabled = false;
    button.textContent = "Hubungkan Google Drive";
    updateDriveUI();
  }
}

async function disconnectGoogleDrive() {
  const auth = getDriveAuthPlugin();
  const token = window.OrbitDriveClient?.takeAccessTokenForDisconnect();
  try {
    if (auth && typeof auth.disconnect === "function" && token) {
      await auth.disconnect({ accessToken: token });
    }
    window.OrbitDriveClient?.clearSession();
    document.getElementById("drive-backup-list").replaceChildren();
    showDriveMessage("Sesi Orbit diputus dan cache token dibersihkan. Izin aplikasi dapat tetap tercatat di Google sampai dicabut dari pengaturan Akun Google.");
  } catch (error) {
    window.OrbitDriveClient?.clearSession();
    showDriveMessage("Sesi lokal Orbit sudah dibersihkan, tetapi cache token Google belum terkonfirmasi terhapus. " +
      (error && error.message ? error.message : ""));
  }
  document.getElementById("drive-backup-list")?.replaceChildren();
  updateDriveUI();
}

async function refreshDriveBackups() {
  if (!window.OrbitDriveClient || !window.OrbitDriveClient.hasSession()) {
    updateDriveUI();
    return;
  }
  const list = document.getElementById("drive-backup-list");
  list.replaceChildren();
  const loading = document.createElement("p");
  loading.className = "fin-hint";
  loading.textContent = "Memuat cadangan...";
  list.append(loading);
  try {
    const files = await window.OrbitDriveClient.listBackups();
    list.replaceChildren();
    if (!files.length) {
      const empty = document.createElement("p");
      empty.className = "fin-hint";
      empty.textContent = "Belum ada cadangan Orbit di Drive.";
      list.append(empty);
      return;
    }
    files.forEach(file => {
      const row = document.createElement("div");
      row.className = "drive-backup-row";
      const info = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = file.name;
      const date = document.createElement("small");
      date.textContent = file.modifiedTime ? new Date(file.modifiedTime).toLocaleString("id-ID") : "Tanggal tidak tersedia";
      info.append(name, date);
      const restore = document.createElement("button");
      restore.type = "button";
      restore.className = "set-btn";
      restore.textContent = "Pulihkan";
      restore.addEventListener("click", async () => {
        restore.disabled = true;
        try {
          const encrypted = await window.OrbitDriveClient.downloadBackup(file.id);
          document.getElementById("backup-text").value = encrypted;
          await restoreBackup(encrypted);
        } catch (error) {
          showDriveMessage(error && error.message ? error.message : "Gagal mengunduh backup dari Drive.");
        } finally {
          restore.disabled = false;
        }
      });
      row.append(info, restore);
      list.append(row);
    });
  } catch (error) {
    list.replaceChildren();
    showDriveMessage(error && error.message ? error.message : "Gagal memuat daftar backup Drive.");
    updateDriveUI();
  }
}

async function uploadDriveBackup() {
  if (!window.OrbitDriveClient || !window.OrbitDriveClient.hasSession()) {
    showDriveMessage("Hubungkan Google Drive terlebih dahulu.");
    updateDriveUI();
    return;
  }
  const button = document.getElementById("drive-upload");
  button.disabled = true;
  button.textContent = "Mengenkripsi...";
  try {
    const passphrase = await requestBackupPassphrase(true);
    if (passphrase === null) {
      showDriveMessage("Pembuatan backup dibatalkan. Data tidak berubah.");
      return;
    }
    const backup = await collectEncryptedBackup(passphrase);
    button.textContent = "Mengunggah...";
    const uploaded = await window.OrbitDriveClient.uploadBackup(backup.text);
    showDriveMessage("Backup terenkripsi berhasil diunggah ke Google Drive (" + backup.count + " data).");
    await refreshDriveBackups();
  } catch (error) {
    showDriveMessage(error && error.message ? error.message : "Gagal mengunggah backup.");
    updateDriveUI();
  } finally {
    button.disabled = false;
    button.textContent = "Cadangkan sekarang";
  }
}

function showBackupMessage(text) {
  const el = document.getElementById("backup-msg");
  el.textContent = text;
  el.hidden = false;
}

async function copyBackup() {
  const area = document.getElementById("backup-text");
  const passphrase = await requestBackupPassphrase(true);
  if (passphrase === null) {
    showBackupMessage("Pembuatan cadangan dibatalkan. Data tidak berubah.");
    return;
  }
  let text, count;
  try {
    ({ text, count } = await collectEncryptedBackup(passphrase));
    area.value = text;
  } catch (error) {
    showBackupMessage(error.message || "Gagal mengenkripsi cadangan. Data tidak diubah.");
    return;
  }

  let copied = false;
  try {
    await navigator.clipboard.writeText(text);
    copied = true;
  } catch (error) {
    try {
      area.focus();
      area.select();
      copied = document.execCommand("copy");
    } catch (inner) {
      copied = false;
    }
  }

  showBackupMessage(copied
    ? `Cadangan disalin (${count} data). Tempel dan simpan di tempat aman, misalnya catatan atau chat ke diri sendiri.`
    : "Salin otomatis gagal. Teks cadangan sudah tampil di kotak, tekan lama lalu pilih Salin.");
}

function validateBackupData(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;

  const keys = Object.keys(data);
  if (!keys.length || keys.length > 100) return null;

  const entries = [];
  let totalBytes = 0;

  for (const key of keys) {
    const value = data[key];
    if (!/^schoolhub\.[a-zA-Z0-9._-]{1,100}$/.test(key) || typeof value !== "string") return null;
    if (value.length > 2 * 1024 * 1024) return null;

    try {
      JSON.parse(value);
    } catch {
      return null;
    }

    totalBytes += (key.length + value.length) * 2;
    if (totalBytes > 5 * 1024 * 1024) return null;
    entries.push([key, value]);
  }

  return entries;
}

function restoreStorageSnapshot(data) {
  const entries = validateBackupData(data);
  if (!entries) return false;

  if (window.OrbitDataCore) {
    const result = window.OrbitDataCore.restoreSnapshot(data);
    if (!result.ok) console.error("Pemulihan Orbit gagal:", result.reason, result.error || "");
    return result.ok;
  }

  // Fallback untuk build lama yang belum memuat Data Core.
  const previous = {};
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith("schoolhub.")) previous[key] = localStorage.getItem(key);
  }
  try {
    Object.keys(localStorage).filter(key => key.startsWith("schoolhub.")).forEach(key => localStorage.removeItem(key));
    entries.forEach(([key, value]) => localStorage.setItem(key, value));
    return true;
  } catch (error) {
    console.error("Pemulihan gagal; mengembalikan data sebelumnya.", error);
    try {
      Object.keys(localStorage).filter(key => key.startsWith("schoolhub.")).forEach(key => localStorage.removeItem(key));
      Object.entries(previous).forEach(([key, value]) => localStorage.setItem(key, value));
    } catch (rollbackError) {
      console.error("Rollback gagal; pemulihan otomatis akan dicoba saat aplikasi dibuka kembali.", rollbackError);
    }
    return false;
  }
}

window.orbitRestoreSnapshot = restoreStorageSnapshot;

async function restoreBackup(rawInput) {
  let raw = typeof rawInput === "string" ? rawInput.trim() : document.getElementById("backup-text").value.trim();
  let parsed = null;
  try {
    if (raw.length > 9 * 1024 * 1024) throw new Error("Cadangan terlalu besar");
    parsed = JSON.parse(raw);
  } catch (error) {
    parsed = null;
  }

  if (parsed && parsed.app === "orbit-encrypted-backup") {
    const passphrase = await requestBackupPassphrase(false);
    if (passphrase === null) {
      showBackupMessage("Pemulihan dibatalkan. Data saat ini tetap aman.");
      return;
    }
    try {
      raw = await window.OrbitBackupCrypto.decrypt(parsed, passphrase);
      parsed = JSON.parse(raw);
    } catch (error) {
      showBackupMessage(error.message || "Backup tidak dapat dibuka. Data saat ini tetap aman.");
      return;
    }
  }

  const supportedVersion = parsed && (parsed.version === undefined || parsed.version === 1 || parsed.version === 2);
  const entries = parsed && parsed.app === "orbit" && supportedVersion
    ? validateBackupData(parsed.data)
    : null;

  if (!entries) {
    showBackupMessage("Cadangan tidak valid, kosong, rusak, atau tidak didukung. Data saat ini tetap aman.");
    return;
  }

  if (parsed.version === 2) {
    let actual;
    try { actual = await backupChecksum(parsed.data); }
    catch (error) {
      showBackupMessage(error.message || "Tidak bisa memeriksa integritas cadangan.");
      return;
    }
    if (!parsed.checksum || parsed.checksum.algorithm !== "SHA-256" ||
        typeof parsed.checksum.value !== "string" || actual !== parsed.checksum.value) {
      showBackupMessage("Pemeriksaan integritas gagal. Cadangan mungkin berubah atau rusak; data saat ini tetap aman.");
      return;
    }
  }

  const ok = await showDialog({
    title: "Pulihkan data?",
    message: "Data Orbit saat ini akan diganti dengan isi cadangan yang sudah divalidasi.",
    confirmText: "Pulihkan",
    danger: true,
    icon: "alert"
  });
  if (!ok) return;

  if (!restoreStorageSnapshot(parsed.data)) {
    showBackupMessage("Pemulihan gagal. Data sebelumnya dipertahankan sejauh penyimpanan mengizinkan.");
    return;
  }
  location.reload();
}

async function runNotificationTest() {
  const timer = Notifier.timer();
  if (!timer) {
    showAlert("Uji notifikasi hanya bisa dijalankan di APK.", "Hanya di APK");
    return;
  }
  const allowed = await Notifier.ensurePermission(true);
  if (!allowed) {
    showAlert("Izin notifikasi belum diberikan. Aktifkan lewat pengaturan Android.", "Izin dibutuhkan");
    return;
  }
  const now = Date.now();
  try {
    await timer.schedule({
      phases: [{ label: "Uji hitung mundur", next: "cek notifikasi", startsAt: now, endsAt: now + 20000 }]
    });
  } catch (error) {
    showAlert("Gagal memulai uji notifikasi.");
  }
}

function initializeSettings() {
  const auto = document.getElementById("set-auto");
  if (!auto || auto.dataset.initialized === "true") return;
  auto.dataset.initialized = "true";

  auto.checked = autoContinueEnabled();
  auto.addEventListener("change", () => {
    saveSettings({ autoContinue: auto.checked });
    if (focusRunning) syncFocusNotifications(false);
  });

  const call = name => async () => {
    const timer = Notifier.timer();
    if (!timer) {
      showAlert("Pengaturan ini hanya tersedia di APK.", "Hanya di APK");
      return;
    }
    try {
      await timer[name]();
    } catch (error) {
      showAlert("Tidak bisa membuka pengaturan di perangkat ini.");
    }
  };

  document.getElementById("set-live").addEventListener("click", call("openLiveUpdateSettings"));
  document.getElementById("set-alarm").addEventListener("click", call("openExactAlarmSettings"));
  document.getElementById("set-test").addEventListener("click", runNotificationTest);
  document.getElementById("backup-copy").addEventListener("click", copyBackup);
  document.getElementById("backup-restore").addEventListener("click", restoreBackup);
  document.getElementById("backup-download").addEventListener("click", downloadBackupFile);
  document.getElementById("backup-import-open").addEventListener("click", () => document.getElementById("backup-file").click());
  document.getElementById("drive-connect").addEventListener("click", connectGoogleDrive);
  document.getElementById("drive-disconnect").addEventListener("click", disconnectGoogleDrive);
  document.getElementById("drive-upload").addEventListener("click", uploadDriveBackup);
  document.getElementById("drive-refresh").addEventListener("click", refreshDriveBackups);
  updateDriveUI();
  document.getElementById("backup-file").addEventListener("change", event => {
    const file = event.target.files && event.target.files[0];
    importBackupFile(file);
    event.target.value = "";
  });

  // status diperbarui setelah kembali dari layar pengaturan Android
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && currentPage === "settings") refreshSettingsStatus();
  });
}

/* =====================================
   UPDATE HOME
===================================== */

function updateHome() {

  updateGreeting();
  updateFocusSummary();
  updateTaskSummary();
  updateFinanceSummary();
  updateRoutineHome();
  updateMoreSummary();

}

/* =====================================
   INITIALIZATION
===================================== */

function initializeModalFocusManagement() {
  if (document.documentElement.dataset.modalFocusInitialized === "true") return;
  document.documentElement.dataset.modalFocusInitialized = "true";

  const dialogSelector = '[role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"]';
  const focusableSelector = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  const openerByDialog = new WeakMap();
  let activeDialog = null;

  const isVisible = element => {
    if (!element || !element.isConnected) return false;
    const style = window.getComputedStyle(element);
    return style.display !== "none" && style.visibility !== "hidden" && element.getClientRects().length > 0;
  };

  const getFocusables = dialog => Array.from(dialog.querySelectorAll(focusableSelector)).filter(element => {
    const style = window.getComputedStyle(element);
    return !element.disabled && style.display !== "none" &&
      style.visibility !== "hidden" && element.getClientRects().length > 0;
  });

  const focusInside = dialog => {
    const first = getFocusables(dialog)[0];
    if (first) {
      first.focus({ preventScroll: true });
    } else {
      dialog.setAttribute("tabindex", "-1");
      dialog.focus({ preventScroll: true });
    }
  };

  const syncDialog = () => {
    const visibleDialogs = Array.from(document.querySelectorAll(dialogSelector)).filter(isVisible);
    const nextDialog = visibleDialogs[visibleDialogs.length - 1] || null;
    if (nextDialog === activeDialog) return;

    const previousDialog = activeDialog;
    activeDialog = nextDialog;

    if (nextDialog && !openerByDialog.has(nextDialog)) {
      openerByDialog.set(nextDialog, document.activeElement);
    }

    if (previousDialog && !isVisible(previousDialog)) {
      const opener = openerByDialog.get(previousDialog);
      openerByDialog.delete(previousDialog);
      if (opener && opener.isConnected && !opener.disabled &&
          (!nextDialog || nextDialog.contains(opener))) {
        requestAnimationFrame(() => opener.focus({ preventScroll: true }));
        return;
      }
    }

    if (nextDialog && !nextDialog.contains(document.activeElement)) {
      focusInside(nextDialog);
    }
  };

  const observer = new MutationObserver(syncDialog);
  observer.observe(document.body, {
    subtree: true,
    attributes: true,
    attributeFilter: ["class", "aria-hidden", "style", "hidden"]
  });

  document.addEventListener("keydown", event => {
    if (event.key !== "Tab") return;
    const visibleDialogs = Array.from(document.querySelectorAll(dialogSelector)).filter(isVisible);
    const dialog = visibleDialogs[visibleDialogs.length - 1];
    if (!dialog) return;

    const focusables = getFocusables(dialog);
    if (!focusables.length) {
      event.preventDefault();
      dialog.setAttribute("tabindex", "-1");
      dialog.focus({ preventScroll: true });
      return;
    }

    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
      event.preventDefault();
      first.focus();
    }
  }, true);

  syncDialog();
}

function initializeApp() {

  updateHome();
  initializeTaskManager();
  initializeFocusTimer();
  initializeNotes();
  initializeFinance();
  initializeDialog();
  initializeModalFocusManagement();
  initializeSettings();
  initializeCalendar();
  initializeRoutine();

  const homeShortcuts = document.querySelector(".home-shortcuts");
  if (homeShortcuts && homeShortcuts.dataset.initialized !== "true") {
    homeShortcuts.dataset.initialized = "true";
    homeShortcuts.addEventListener("click", event => {
      const button = event.target.closest("[data-home-shortcut]");
      if (!button) return;
      const action = button.dataset.homeShortcut;
      if (action === "finance") {
        navigate("finance");
        requestAnimationFrame(() => document.getElementById("open-fin-form")?.click());
      } else if (action === "task") {
        navigate("tasks");
        requestAnimationFrame(() => document.getElementById("open-task-form")?.click());
      } else if (action === "focus") {
        navigate("focus");
      } else if (action === "search") {
        navigate("tasks");
        requestAnimationFrame(() => document.getElementById("task-search-input")?.focus({ preventScroll: true }));
      }
    });
  }

  // Tombol aksi hanya muncul pada halaman yang sesuai.
  const taskFab = document.getElementById("open-task-form");
  const notesFab = document.getElementById("open-note-form");
  if (taskFab) taskFab.classList.toggle("visible", currentPage === "tasks");
  if (notesFab) notesFab.classList.toggle("visible", currentPage === "notes");

  const finFab = document.getElementById("open-fin-form");
  if (finFab) finFab.classList.toggle("visible", currentPage === "finance");

  // Tab awal
  document.querySelectorAll(".tab").forEach(tab => {

    const active = tab.dataset.page === "home";

    tab.classList.toggle("active", active);

    tab.setAttribute(
      "aria-current",
      active ? "page" : "false"
    );

  });

  // Perbarui sapaan saat aplikasi kembali aktif
  document.addEventListener("visibilitychange", () => {

    if (!document.hidden) {
      updateHome();
    }

  });

  // Perbarui dashboard setiap menit
  setInterval(() => {

    if (currentPage === "home") {
      updateHome();
    }

  }, 60000);

}

// Efek kaca di tepi atas muncul hanya saat konten bergulir di bawah status bar
document.addEventListener("scroll", event => {
  const el = event.target;
  if (el && el.classList && el.classList.contains("page")) {
    document.body.classList.toggle("scrolled", el.scrollTop > 6);
  }
}, true);

// Tombol Kembali Android: tutup lapisan teratas -> kembali ke Home -> keluar app
(function setupBackButton() {
  const cap = window.Capacitor;
  const appPlugin = cap && cap.Plugins && cap.Plugins.App;
  if (!appPlugin || !cap.isNativePlatform || !cap.isNativePlatform()) return;

  const click = id => () => document.getElementById(id).click();
  const layers = [
    ["cal-picker", click("cal-close")],
    ["app-dialog", () => closeDialog(false)],
    ["task-modal", click("close-task-form")],
    ["note-modal", click("close-note-form")],
    ["fin-modal", click("close-fin-form")],
    ["fin-budget-modal", click("close-fin-budget")],
    ["rt-modal", click("close-rt-form")]
  ];

  appPlugin.addListener("backButton", () => {
    for (const [id, close] of layers) {
      const el = document.getElementById(id);
      if (el && el.classList.contains("open")) return close();
    }
    if (currentPage === "finance" || currentPage === "settings" || currentPage === "routine") return navigate("more");
    if (currentPage !== "home") return navigate("home");
    appPlugin.exitApp();
  });
})();

initializeApp();
