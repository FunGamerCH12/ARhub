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
  let accessToken = null;
  let expiresAt = 0;

  function clearSession() {
    accessToken = null;
    expiresAt = 0;
  }

  function setAccessToken(token, expiresInSeconds) {
    if (typeof token !== "string" || token.length < 20 || token.length > 8192) {
      throw new Error("Token akses Google tidak valid.");
    }
    const seconds = Number(expiresInSeconds);
    if (!Number.isFinite(seconds) || seconds < 1 || seconds > 3600) {
      throw new Error("Masa berlaku token Google tidak valid.");
    }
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
    if (!accessToken || Date.now() >= expiresAt) {
      clearSession();
      return false;
    }
    return true;
  }

  function requireToken() {
    if (!hasSession()) throw new Error("Sesi Google berakhir. Hubungkan ulang untuk melanjutkan.");
    return accessToken;
  }

  function validateEncryptedEnvelopeText(text) {
    if (typeof text !== "string" || !text.length || new TextEncoder().encode(text).length > MAX_BACKUP_BYTES) {
      throw new Error("Ukuran backup terenkripsi tidak valid atau melebihi batas.");
    }
    let envelope;
    try { envelope = JSON.parse(text); }
    catch { throw new Error("Konten bukan envelope backup Orbit yang valid."); }
    if (!envelope || envelope.app !== "orbit-encrypted-backup" || envelope.version !== 1 ||
        !envelope.kdf || envelope.kdf.name !== "PBKDF2" ||
        !envelope.cipher || envelope.cipher.name !== "AES-GCM" ||
        typeof envelope.ciphertext !== "string" || !envelope.ciphertext) {
      throw new Error("Hanya backup Orbit terenkripsi yang boleh dikirim ke Google Drive.");
    }
    return envelope;
  }

  async function apiRequest(url, options = {}) {
    const headers = new Headers(options.headers || {});
    headers.set("Authorization", "Bearer " + requireToken());
    const response = await fetch(url, { ...options, headers });
    if (response.status === 401) {
      clearSession();
      throw new Error("Sesi Google kedaluwarsa atau dicabut. Hubungkan ulang.");
    }
    if (!response.ok) {
      let detail = "";
      try { detail = (await response.json()).error?.message || ""; } catch {}
      throw new Error(detail ? "Google Drive: " + detail : "Permintaan Google Drive gagal (" + response.status + ").");
    }
    return response;
  }

  async function listBackups() {
    const params = new URLSearchParams({
      q: "trashed = false and appProperties has { key='" + APP_PROPERTY + "' and value='" + APP_PROPERTY_VALUE + "' }",
      pageSize: "100",
      orderBy: "modifiedTime desc",
      fields: "nextPageToken,files(id,name,mimeType,size,createdTime,modifiedTime,appProperties)"
    });
    const response = await apiRequest(API + "?" + params.toString());
    const body = await response.json();
    return Array.isArray(body.files) ? body.files.map(file => ({
      id: file.id,
      name: file.name,
      size: Number(file.size || 0),
      createdTime: file.createdTime || null,
      modifiedTime: file.modifiedTime || null
    })).filter(file => typeof file.id === "string" && typeof file.name === "string") : [];
  }

  async function uploadBackup(envelopeText) {
    validateEncryptedEnvelopeText(envelopeText);
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const metadata = {
      name: "Orbit-backup-" + stamp + ".json",
      mimeType: "application/json",
      appProperties: { [APP_PROPERTY]: APP_PROPERTY_VALUE }
    };
    const createdResponse = await apiRequest(API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(metadata)
    });
    const created = await createdResponse.json();
    if (!created || typeof created.id !== "string" || !created.id) {
      throw new Error("Google Drive tidak mengembalikan ID file backup.");
    }
    try {
      await apiRequest(UPLOAD_API + "/" + encodeURIComponent(created.id) + "?uploadType=media", {
        method: "PATCH",
        headers: { "Content-Type": "application/json; charset=UTF-8" },
        body: envelopeText
      });
    } catch (error) {
      try {
        await apiRequest(API + "/" + encodeURIComponent(created.id), { method: "DELETE" });
      } catch {}
      throw error;
    }
    return { id: created.id, name: metadata.name };
  }

  async function getOwnedBackupMetadata(fileId) {
    const response = await apiRequest(API + "/" + encodeURIComponent(fileId) + "?fields=id,appProperties");
    const metadata = await response.json();
    if (!metadata || metadata.id !== fileId || metadata.appProperties?.[APP_PROPERTY] !== APP_PROPERTY_VALUE) {
      throw new Error("File tidak dikenali sebagai backup Orbit.");
    }
    return metadata;
  }

  async function downloadBackup(fileId) {
    if (typeof fileId !== "string" || !/^[A-Za-z0-9_-]{5,256}$/.test(fileId)) {
      throw new Error("ID file backup tidak valid.");
    }
    await getOwnedBackupMetadata(fileId);
    const response = await apiRequest(API + "/" + encodeURIComponent(fileId) + "?alt=media");
    const declaredSize = Number(response.headers.get("content-length") || 0);
    if (declaredSize > MAX_BACKUP_BYTES) throw new Error("Backup Drive melebihi batas ukuran.");
    const text = await response.text();
    validateEncryptedEnvelopeText(text);
    return text;
  }

  async function deleteBackup(fileId) {
    if (typeof fileId !== "string" || !/^[A-Za-z0-9_-]{5,256}$/.test(fileId)) {
      throw new Error("ID file backup tidak valid.");
    }
    await getOwnedBackupMetadata(fileId);
    await apiRequest(API + "/" + encodeURIComponent(fileId), { method: "DELETE" });
    return true;
  }

  return Object.freeze({
    setAccessToken,
    hasSession,
    clearSession,
    takeAccessTokenForDisconnect,
    listBackups,
    uploadBackup,
    downloadBackup,
    deleteBackup,
    constants: Object.freeze({
      scope: "https://www.googleapis.com/auth/drive.file",
      maxBackupBytes: MAX_BACKUP_BYTES,
      storesTokensPersistently: false,
      readsGoogleProfile: false
    })
  });
});
