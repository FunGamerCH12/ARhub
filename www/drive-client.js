/* Orbit Google Drive REST client.
 * Access tokens exist only in this module's memory. No profile endpoints,
 * localStorage, cookies, refresh tokens, or account identifiers are used.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.OrbitDriveClient = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const API = "https://www.googleapis.com/drive/v3/files";
  const UPLOAD_API = "https://www.googleapis.com/upload/drive/v3/files";
  const APP_PROPERTY = "orbitBackup";
  const APP_PROPERTY_VALUE = "v1";
  const MAX_BACKUP_BYTES = 9 * 1024 * 1024;
  const MAX_CIPHERTEXT_BYTES = 6 * 1024 * 1024 + 16;
  const MAX_LIST_FILES = 5000;
  const MAX_API_JSON_BYTES = 1024 * 1024;
  let accessToken = null;
  let expiresAt = 0;

  function clearSession() { accessToken = null; expiresAt = 0; }

  function setAccessToken(token, expiresInSeconds) {
    if (typeof token !== "string" || token.length < 20 || token.length > 8192) throw new Error("Token akses Google tidak valid.");
    const seconds = Number(expiresInSeconds);
    if (!Number.isFinite(seconds) || seconds < 1 || seconds > 3600) throw new Error("Masa berlaku token Google tidak valid.");
    accessToken = token;
    expiresAt = Date.now() + seconds * 1000;
    return true;
  }

  function takeAccessTokenForDisconnect() {
    const token = hasSession() ? accessToken : null;
    clearSession();
    return token;
  }

  function hasSession() {
    if (!accessToken || Date.now() >= expiresAt) { clearSession(); return false; }
    return true;
  }

  function requireToken() {
    if (!hasSession()) throw new Error("Sesi Google berakhir. Hubungkan ulang untuk melanjutkan.");
    return accessToken;
  }

  function decodeBase64(value, expectedLength, maxLength) {
    if (typeof value !== "string" || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value)) throw new Error("Parameter envelope tidak valid.");
    let bytes;
    try {
      const binary = atob(value);
      bytes = binary.length;
      if (expectedLength != null && bytes !== expectedLength) throw new Error("Panjang parameter tidak valid.");
      if (maxLength != null && bytes > maxLength) throw new Error("Parameter melebihi batas.");
    } catch (error) { throw new Error(error.message || "Parameter envelope tidak valid."); }
    return bytes;
  }

  function validateEncryptedEnvelopeText(text) {
    if (typeof text !== "string" || !text.length || new TextEncoder().encode(text).length > MAX_BACKUP_BYTES) throw new Error("Ukuran backup terenkripsi tidak valid atau melebihi batas.");
    let e;
    try { e = JSON.parse(text); } catch { throw new Error("Konten bukan envelope backup Orbit yang valid."); }
    if (!e || typeof e !== "object" || Array.isArray(e) || e.app !== "orbit-encrypted-backup" || e.version !== 1 ||
        !e.kdf || e.kdf.name !== "PBKDF2" || e.kdf.hash !== "SHA-256" || e.kdf.iterations !== 600000 ||
        !e.cipher || e.cipher.name !== "AES-GCM" || e.cipher.tagLength !== 128) {
      throw new Error("Parameter enkripsi backup Orbit tidak didukung.");
    }
    decodeBase64(e.kdf.salt, 16);
    decodeBase64(e.cipher.iv, 12);
    decodeBase64(e.ciphertext, null, MAX_CIPHERTEXT_BYTES);
    if (decodeBase64(e.ciphertext, null, MAX_CIPHERTEXT_BYTES) < 16) throw new Error("Ciphertext backup tidak lengkap.");
    return e;
  }

  async function apiRequest(url, options = {}) {
    const headers = new Headers(options.headers || {});
    headers.set("Authorization", "Bearer " + requireToken());
    const response = await fetch(url, { ...options, headers, credentials: "omit", cache: "no-store", redirect: "error" });
    if (response.status === 401) { clearSession(); throw new Error("Sesi Google kedaluwarsa atau dicabut. Hubungkan ulang."); }
    if (!response.ok) {
      let detail = "";
      try { detail = (JSON.parse(await readBoundedText(response, 64 * 1024))).error?.message || ""; } catch {}
      throw new Error(detail ? "Google Drive: " + detail : "Permintaan Google Drive gagal (" + response.status + ").");
    }
    return response;
  }

  async function readBoundedText(response, limit) {
    const declared = response.headers.get("content-length");
    if (declared && (!/^\d+$/.test(declared) || Number(declared) > limit)) {
      try { await response.body?.cancel(); } catch {}
      throw new Error("Backup Drive melebihi batas ukuran.");
    }
    if (!response.body || typeof response.body.getReader !== "function") {
      throw new Error("Perangkat tidak mendukung pembacaan backup secara aman.");
    }
    const reader = response.body.getReader();
    const chunks = [];
    let total = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > limit) {
          await reader.cancel();
          throw new Error("Backup Drive melebihi batas ukuran.");
        }
        chunks.push(value);
      }
    } catch (error) {
      try { await reader.cancel(); } catch {}
      throw error;
    }
    const merged = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) { merged.set(chunk, offset); offset += chunk.byteLength; }
    return new TextDecoder("utf-8", { fatal: true }).decode(merged);
  }

  async function listBackups() {
    const files = [];
    let pageToken = null;
    const seenTokens = new Set();
    do {
      const params = new URLSearchParams({
        q: "trashed = false and appProperties has { key='" + APP_PROPERTY + "' and value='" + APP_PROPERTY_VALUE + "' }",
        pageSize: "100", orderBy: "modifiedTime desc",
        fields: "nextPageToken,files(id,name,mimeType,size,createdTime,modifiedTime,appProperties)"
      });
      if (pageToken) params.set("pageToken", pageToken);
      const response = await apiRequest(API + "?" + params.toString());
      const body = JSON.parse(await readBoundedText(response, MAX_API_JSON_BYTES));
      if (!body || typeof body !== "object" || !Array.isArray(body.files) || body.files.length > 100) throw new Error("Respons daftar backup Google Drive tidak valid.");
      for (const file of body.files) {
        const size = file && file.size != null ? Number(file.size) : 0;
        if (file && typeof file.id === "string" && /^[A-Za-z0-9_-]{5,256}$/.test(file.id) &&
            typeof file.name === "string" && file.name.length > 0 && file.name.length <= 255 &&
            Number.isSafeInteger(size) && size >= 0 && size <= MAX_BACKUP_BYTES &&
            file.appProperties?.[APP_PROPERTY] === APP_PROPERTY_VALUE && file.mimeType === "application/json") {
          if (files.length >= MAX_LIST_FILES) throw new Error("Daftar backup melewati batas keamanan 5.000 file.");
          files.push({ id: file.id, name: file.name, size, createdTime: file.createdTime || null, modifiedTime: file.modifiedTime || null });
        }
      }
      if (body.nextPageToken != null && (typeof body.nextPageToken !== "string" || !body.nextPageToken.length || body.nextPageToken.length > 4096)) throw new Error("Token halaman Google Drive tidak valid.");
      pageToken = body.nextPageToken || null;
      if (pageToken && seenTokens.has(pageToken)) throw new Error("Pagination Google Drive tidak valid.");
      if (pageToken && files.length >= MAX_LIST_FILES) throw new Error("Daftar backup terlalu besar; hapus backup lama atau persempit daftar.");
      if (pageToken) seenTokens.add(pageToken);
    } while (pageToken);
    return files;
  }

  async function uploadBackup(envelopeText) {
    validateEncryptedEnvelopeText(envelopeText);
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const metadata = { name: "Orbit-backup-" + stamp + ".json", mimeType: "application/json", appProperties: { [APP_PROPERTY]: APP_PROPERTY_VALUE } };
    const createdResponse = await apiRequest(API + "?fields=id,name,mimeType,appProperties", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(metadata)
    });
    const created = JSON.parse(await readBoundedText(createdResponse, MAX_API_JSON_BYTES));
    if (!created || typeof created.id !== "string" || !/^[A-Za-z0-9_-]{5,256}$/.test(created.id)) {
      throw new Error("Google Drive tidak mengembalikan ID file backup yang valid.");
    }
    try {
      if (created.name !== metadata.name || created.mimeType !== "application/json" ||
          created.appProperties?.[APP_PROPERTY] !== APP_PROPERTY_VALUE) {
        throw new Error("Google Drive tidak mengonfirmasi metadata backup Orbit.");
      }
      const uploadedResponse = await apiRequest(
        UPLOAD_API + "/" + encodeURIComponent(created.id) + "?uploadType=media&fields=id,name,mimeType,appProperties",
        { method: "PATCH", headers: { "Content-Type": "application/json; charset=UTF-8" }, body: envelopeText }
      );
      const uploaded = JSON.parse(await readBoundedText(uploadedResponse, MAX_API_JSON_BYTES));
      if (!uploaded || uploaded.id !== created.id || uploaded.name !== metadata.name ||
          uploaded.mimeType !== "application/json" || uploaded.appProperties?.[APP_PROPERTY] !== APP_PROPERTY_VALUE) {
        throw new Error("Google Drive tidak mengonfirmasi hasil unggahan backup Orbit.");
      }
    } catch (error) {
      // Best-effort cleanup: never leave an incomplete or unverified backup listed as successful.
      try { await apiRequest(API + "/" + encodeURIComponent(created.id), { method: "DELETE" }); } catch {}
      throw error;
    }
    return { id: created.id, name: metadata.name };
  }

  async function getOwnedBackupMetadata(fileId) {
    const response = await apiRequest(API + "/" + encodeURIComponent(fileId) + "?fields=id,mimeType,appProperties");
    const metadata = JSON.parse(await readBoundedText(response, MAX_API_JSON_BYTES));
    if (!metadata || metadata.id !== fileId || metadata.mimeType !== "application/json" || metadata.appProperties?.[APP_PROPERTY] !== APP_PROPERTY_VALUE) throw new Error("File tidak dikenali sebagai backup Orbit.");
    return metadata;
  }

  async function downloadBackup(fileId) {
    if (typeof fileId !== "string" || !/^[A-Za-z0-9_-]{5,256}$/.test(fileId)) throw new Error("ID file backup tidak valid.");
    await getOwnedBackupMetadata(fileId);
    const response = await apiRequest(API + "/" + encodeURIComponent(fileId) + "?alt=media");
    const text = await readBoundedText(response, MAX_BACKUP_BYTES);
    validateEncryptedEnvelopeText(text);
    return text;
  }

  async function deleteBackup(fileId) {
    if (typeof fileId !== "string" || !/^[A-Za-z0-9_-]{5,256}$/.test(fileId)) throw new Error("ID file backup tidak valid.");
    await getOwnedBackupMetadata(fileId);
    await apiRequest(API + "/" + encodeURIComponent(fileId), { method: "DELETE" });
    return true;
  }

  return Object.freeze({
    setAccessToken, hasSession, clearSession, takeAccessTokenForDisconnect,
    listBackups, uploadBackup, downloadBackup, deleteBackup,
    constants: Object.freeze({ scope: "https://www.googleapis.com/auth/drive.file", maxBackupBytes: MAX_BACKUP_BYTES, storesTokensPersistently: false, readsGoogleProfile: false, maxListedBackups: MAX_LIST_FILES })
  });
});
