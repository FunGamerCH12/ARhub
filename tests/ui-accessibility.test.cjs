const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "www/index.html"), "utf8");
const theme = fs.readFileSync(path.join(root, "www/theme.css"), "utf8");
const app = fs.readFileSync(path.join(root, "www/app.js"), "utf8");

test("mobile viewport keeps user zoom enabled", () => {
  const viewport = html.match(/<meta name="viewport"\s+content="([^"]+)"/s);
  assert.ok(viewport, "viewport meta tag must exist");
  assert.match(viewport[1], /width=device-width/);
  assert.match(viewport[1], /viewport-fit=cover/);
  assert.doesNotMatch(viewport[1], /maximum-scale|user-scalable\s*=\s*no/i);
});

test("all eight Orbit pages remain available", () => {
  const ids = [...html.matchAll(/<div class="page[^"]*" id="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(ids, ["home", "tasks", "focus", "notes", "more", "settings", "routine", "finance"]);
});

test("primary tabs have explicit button semantics and visible labels", () => {
  const nav = html.match(/<nav class="tab-bar"[\s\S]*?<\/nav>/);
  assert.ok(nav, "primary tab bar must exist");
  const buttons = [...nav[0].matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)];
  assert.equal(buttons.length, 5);
  for (const [, attrs, content] of buttons) {
    assert.match(attrs, /type="button"/);
    assert.match(attrs, /data-page="/);
    assert.match(content, /<span>[^<]+<\/span>/);
    assert.match(content, /<svg[^>]*aria-hidden="true"/);
  }
});

test("search and backup fields expose accessible names", () => {
  assert.match(html, /id="task-search-input"[^>]*aria-label="Cari tugas atau mata pelajaran"/);
  assert.match(html, /id="notes-search"[^>]*aria-label="Cari catatan"/);
  assert.match(html, /id="backup-text"[^>]*aria-label="Isi cadangan JSON"/);
});

test("all interactive static buttons declare a type", () => {
  const buttons = [...html.matchAll(/<button\b([^>]*)>/g)];
  for (const [, attrs] of buttons) assert.match(attrs, /\btype="(?:button|submit|reset)"/);
});

test("navigation moves focus to the destination heading", () => {
  assert.match(app, /pageHeading\.setAttribute\("tabindex", "-1"\)/);
  assert.match(app, /pageHeading\.focus\(\{ preventScroll: true \}\)/);
});

test("modal focus is trapped and returned to its opener", () => {
  assert.match(app, /function initializeModalFocusManagement\(\)/);
  assert.match(app, /event\.key !== "Tab"/);
  assert.match(app, /opener\.focus\(\{ preventScroll: true \}\)/);
  assert.match(app, /initializeModalFocusManagement\(\);/);
});

test("monochrome themes retain contrast tokens and accessible touch sizing", () => {
  assert.match(theme, /--accent:\s*#F5F5F7/i);
  assert.match(theme, /--accent:\s*#17171A/i);
  assert.match(theme, /--muted:\s*#A0A0A8/i);
  assert.match(theme, /--muted:\s*#66666E/i);
  assert.match(theme, /min-height:\s*48px/);
  assert.match(theme, /:focus-visible/);
  assert.match(theme, /prefers-reduced-motion:\s*reduce/);
  assert.doesNotMatch(theme, /@import\s+url\(/i);
  assert.doesNotMatch(theme, /linear-gradient|radial-gradient/i);
});


test("native home shortcuts are styled at their dynamic source and wired to actions", () => {
  const native = fs.readFileSync(path.join(root, "www/native.js"), "utf8");
  const index = fs.readFileSync(path.join(root, "www/index.html"), "utf8");
  assert.match(native, /className: "nv-q"/);
  assert.match(native, /function renderQuick\(\)/);
  assert.match(native, /nvStyle\.textContent\s*=\s*`[\s\S]*?\.nv-q\{/);
  assert.match(native, /document\.head\.append\(nvStyle\)/);
  assert.match(native, /function openSearch|const openSearch/);
  for (const label of ["Catat uang", "Tambah tugas", "Mulai fokus", "Cari"]) {
    assert.ok(native.includes(label), "missing shortcut: " + label);
  }
  assert.doesNotMatch(index, /class="home-shortcuts"/);
});

test("completed tasks show Selesai instead of an overdue deadline", () => {
  assert.match(app, /const deadline = task\.completed \? "Selesai"/);
  assert.match(app, /const dueClass = task\.completed \? ""/);
  assert.match(app, /task\.completed[\s\S]*?Selesai/);
});

test("WebView search inputs remain transparent inside a single search surface", () => {
  assert.match(theme, /input\[type="search"\][\s\S]*?background: transparent !important/);
  assert.match(theme, /min-height: 0/);
  assert.match(theme, /-webkit-appearance: none/);
});

test("native dynamic components carry their own styles", () => {
  const native = fs.readFileSync(path.join(root, "www/native.js"), "utf8");
  const index = fs.readFileSync(path.join(root, "www/index.html"), "utf8");
  assert.match(native, /nvStyle\.textContent\s*=\s*`[\s\S]*?\.nv-q\{/);
  assert.match(native, /document\.head\.append\(nvStyle\)/);
  assert.match(native, /\.nv-toast\{/);
  assert.match(native, /\.nv-search\{/);
  assert.doesNotMatch(index, /class="home-shortcuts"/);
});

test("home inline add controls override generic input and empty-card surfaces", () => {
  assert.match(theme, /#home \.dl-add input[\s\S]*?background: transparent !important/);
  assert.match(theme, /#home \.dl-add input[\s\S]*?border: 0 !important/);
  assert.match(theme, /#home \.dl-add \.dl-plus[\s\S]*?min-height: 44px/);
  assert.match(theme, /#home \.upcoming-list \.empty-state[\s\S]*?border: 0 !important/);
  assert.match(theme, /#home \.upcoming-list \.empty-state[\s\S]*?background: transparent !important/);
  assert.match(theme, /#home \.upcoming-list \.small-action[\s\S]*?min-height: 44px !important/);
});


test("backup UI defaults to encrypted export and preserves legacy import", () => {
  assert.match(html, /Cadangan baru dienkripsi dengan AES-256-GCM/);
  assert.match(app, /collectEncryptedBackup\(passphrase\)/);
  assert.match(app, /await window\.OrbitBackupCrypto\.decrypt\(parsed, passphrase\)/);
  assert.match(app, /parsed\.app === "orbit-encrypted-backup"/);
  assert.match(app, /parsed\.app === "orbit" && supportedVersion/);
  assert.match(app, /requestBackupPassphrase\(true\)/);
  assert.match(app, /requestBackupPassphrase\(false\)/);
});

test("encrypted backup passphrases are transient and confirmed before export", () => {
  assert.match(app, /value !== second\.input\.value/);
  assert.match(app, /Passphrase tidak disimpan oleh aplikasi/);
  assert.doesNotMatch(app, /localStorage\.(?:setItem|getItem)\([^\n]*passphrase/i);
});
