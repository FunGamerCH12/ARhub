/* Orbit × Anytype — Connected Knowledge card */
(() => {
  "use strict";

  const STORAGE_KEY = "schoolhub.anytype.connectedKnowledge";
  const $ = (selector, root = document) => root.querySelector(selector);

  function readLink() {
    try {
      const value = window.OrbitDataCore
        ? window.OrbitDataCore.read(STORAGE_KEY, null)
        : JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      return value && typeof value === "object" ? value : null;
    } catch (error) {
      console.warn("Anytype reference could not be read.", error);
      return null;
    }
  }

  function writeLink(value) {
    try {
      if (window.OrbitDataCore) return window.OrbitDataCore.write(STORAGE_KEY, value);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
      return true;
    } catch (error) {
      console.warn("Anytype reference could not be saved.", error);
      return false;
    }
  }

  function validateUrl(raw) {
    try {
      const url = new URL(String(raw || "").trim());
      return url.protocol === "https:" && Boolean(url.hostname) &&
        !url.username && !url.password;
    } catch {
      return false;
    }
  }

  function createCard() {
    const home = $("#home");
    if (!home || $("#connected-knowledge")) return;

    const finance = $(".finance-section", home);
    const section = document.createElement("section");
    section.className = "home-section knowledge-section";
    section.id = "connected-knowledge";
    section.innerHTML = `
      <div class="home-label">
        <span>Connected Knowledge</span>
        <span class="knowledge-provider"><span class="knowledge-provider-dot"></span> ANYTYPE</span>
      </div>
      <article class="knowledge-card">
        <div class="knowledge-card-top">
          <div class="knowledge-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M5 4.5A2.5 2.5 0 0 1 7.5 2H20v17H7.5A2.5 2.5 0 0 0 5 21.5z"/><path d="M5 4.5v17M9 7h7M9 11h7"/></svg>
          </div>
          <div class="knowledge-copy">
            <strong id="knowledge-title">Knowledge Base</strong>
            <span id="knowledge-description">Catatan dan dokumentasi di Anytype</span>
          </div>
          <span class="knowledge-status" id="knowledge-status">Belum terhubung</span>
        </div>
        <div class="knowledge-card-actions">
          <button type="button" class="knowledge-open" id="knowledge-open" disabled>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3h7v7M21 3l-9 9"/><path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5"/></svg>
            Open in Anytype
          </button>
          <button type="button" class="knowledge-manage" id="knowledge-manage">Atur tautan</button>
        </div>
        <form class="knowledge-editor" id="knowledge-editor" hidden>
          <label>
            <span>Nama catatan</span>
            <input id="knowledge-title-input" type="text" maxlength="80" placeholder="Contoh: JavaScript Fundamentals" autocomplete="off">
          </label>
          <label>
            <span>Anytype object link</span>
            <input id="knowledge-url-input" type="url" inputmode="url" placeholder="https://..." autocomplete="url" required>
          </label>
          <p class="knowledge-hint">Salin tautan objek dari Anytype, lalu tempel di sini. Hanya tautan HTTPS yang diterima.</p>
          <div class="knowledge-editor-actions">
            <button type="button" class="knowledge-cancel" id="knowledge-cancel">Batal</button>
            <button type="submit" class="knowledge-save">Simpan tautan</button>
          </div>
          <button type="button" class="knowledge-remove" id="knowledge-remove" hidden>Hapus tautan tersimpan</button>
        </form>
        <p class="knowledge-feedback" id="knowledge-feedback" role="status" aria-live="polite"></p>
      </article>`;

    if (finance) home.insertBefore(section, finance);
    else home.append(section);

    const editor = $("#knowledge-editor", section);
    const titleInput = $("#knowledge-title-input", section);
    const urlInput = $("#knowledge-url-input", section);
    const removeButton = $("#knowledge-remove", section);

    function render() {
      const saved = readLink();
      $("#knowledge-title", section).textContent = saved?.title || "Knowledge Base";
      $("#knowledge-description", section).textContent = saved
        ? "Catatan tersambung dari Anytype"
        : "Simpan tautan catatan atau dokumentasi Anytype";
      $("#knowledge-status", section).textContent = saved ? "Linked" : "Belum terhubung";
      $("#knowledge-status", section).classList.toggle("is-linked", Boolean(saved));
      $("#knowledge-open", section).disabled = !saved?.url;
      $("#knowledge-manage", section).textContent = saved ? "Kelola" : "Atur tautan";
      removeButton.hidden = !saved;
    }

    function setFeedback(message, isError = false) {
      const feedback = $("#knowledge-feedback", section);
      feedback.textContent = message;
      feedback.classList.toggle("is-error", isError);
    }

    $("#knowledge-manage", section).addEventListener("click", () => {
      const saved = readLink();
      titleInput.value = saved?.title || "";
      urlInput.value = saved?.url || "";
      editor.hidden = !editor.hidden;
      if (!editor.hidden) titleInput.focus();
      setFeedback("");
    });

    $("#knowledge-cancel", section).addEventListener("click", () => {
      editor.hidden = true;
      setFeedback("");
    });

    editor.addEventListener("submit", event => {
      event.preventDefault();
      const title = titleInput.value.trim() || "Knowledge Base";
      const url = urlInput.value.trim();

      if (!validateUrl(url)) {
        setFeedback("Masukkan object link Anytype yang valid dengan HTTPS.", true);
        urlInput.focus();
        return;
      }

      const saved = writeLink({
        title,
        url,
        provider: "anytype",
        updatedAt: Date.now()
      });

      if (!saved) {
        setFeedback("Tautan gagal disimpan. Periksa penyimpanan Orbit.", true);
        return;
      }

      editor.hidden = true;
      render();
      setFeedback("Tautan Anytype tersimpan.");
    });

    removeButton.addEventListener("click", () => {
      if (!writeLink(null)) {
        setFeedback("Tautan gagal dihapus.", true);
        return;
      }
      editor.hidden = true;
      render();
      setFeedback("Tautan dilepas dari Orbit.");
    });

    $("#knowledge-open", section).addEventListener("click", async () => {
      const saved = readLink();
      if (!saved?.url || !validateUrl(saved.url)) {
        setFeedback("Tautan tidak valid. Atur ulang tautan Anytype.", true);
        return;
      }

      const button = $("#knowledge-open", section);
      button.disabled = true;
      setFeedback("Membuka tautan...");

      try {
        const plugin = window.Capacitor?.Plugins?.OrbitExternalLink;
        if (window.Capacitor?.isNativePlatform?.() && plugin?.open) {
          await plugin.open({ url: saved.url });
        } else {
          const opened = window.open(saved.url, "_blank", "noopener,noreferrer");
          if (!opened) window.location.assign(saved.url);
        }
        setFeedback("Tautan diserahkan ke Android untuk dibuka. Jika Anytype tidak tersedia, Android dapat membukanya di browser.");
      } catch (error) {
        setFeedback("Tidak dapat membuka tautan. Periksa apakah ada aplikasi atau browser yang bisa membukanya.", true);
      } finally {
        button.disabled = !readLink()?.url;
      }
    });

    render();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", createCard, { once: true });
  } else {
    createCard();
  }
})();
