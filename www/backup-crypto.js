/* Orbit encrypted backup envelope.
 * Web Crypto only: no third-party crypto and no passphrase persistence.
 * The caller must keep the passphrase only for the active operation.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.OrbitBackupCrypto = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const ENVELOPE_APP = "orbit-encrypted-backup";
  const ENVELOPE_VERSION = 1;
  const ITERATIONS = 600000;
  const SALT_BYTES = 16;
  const IV_BYTES = 12;
  const TAG_BITS = 128;
  const MAX_CIPHERTEXT_BYTES = 6 * 1024 * 1024;
  const AAD = new TextEncoder().encode("orbit-backup-envelope:v1");
  const encoder = new TextEncoder();
  const decoder = new TextDecoder("utf-8", { fatal: true });

  function cryptoApi(provider) {
    const api = provider || (typeof globalThis !== "undefined" && globalThis.crypto);
    if (!api || !api.subtle || typeof api.getRandomValues !== "function") {
      throw new Error("Web Crypto tidak tersedia pada perangkat ini.");
    }
    return api;
  }

  function validatePassphrase(passphrase) {
    if (typeof passphrase !== "string") throw new Error("Passphrase wajib berupa teks.");
    const length = Array.from(passphrase).length;
    const bytes = encoder.encode(passphrase);
    if (length < 12) throw new Error("Passphrase minimal 12 karakter.");
    if (bytes.length > 1024) throw new Error("Passphrase terlalu panjang.");
    return bytes;
  }

  function toBase64(bytes) {
    let binary = "";
    for (let i = 0; i < bytes.length; i += 0x8000) {
      binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }
    if (typeof btoa === "function") return btoa(binary);
    if (typeof Buffer !== "undefined") return Buffer.from(bytes).toString("base64");
    throw new Error("Encoder Base64 tidak tersedia.");
  }

  function fromBase64(value, expectedLength, maxLength) {
    if (typeof value !== "string" || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value)) {
      throw new Error("Format backup terenkripsi tidak valid.");
    }
    let bytes;
    try {
      if (typeof atob === "function") {
        const binary = atob(value);
        bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
      } else if (typeof Buffer !== "undefined") {
        bytes = new Uint8Array(Buffer.from(value, "base64"));
      } else {
        throw new Error("Decoder Base64 tidak tersedia.");
      }
    } catch {
      throw new Error("Format backup terenkripsi tidak valid.");
    }
    if (expectedLength != null && bytes.length !== expectedLength) throw new Error("Panjang data backup tidak valid.");
    if (maxLength != null && bytes.length > maxLength) throw new Error("Ukuran backup melebihi batas.");
    return bytes;
  }

  function validateBackupText(text) {
    if (typeof text !== "string" || !text.length || encoder.encode(text).length > MAX_CIPHERTEXT_BYTES) {
      throw new Error("Data backup kosong atau terlalu besar.");
    }
    let backup;
    try { backup = JSON.parse(text); }
    catch { throw new Error("Data bukan file backup Orbit yang valid."); }
    if (!backup || backup.app !== "orbit" || !backup.data || typeof backup.data !== "object" || Array.isArray(backup.data)) {
      throw new Error("Struktur file backup Orbit tidak valid.");
    }
    if (backup.version != null && ![1, 2].includes(backup.version)) {
      throw new Error("Versi backup Orbit tidak didukung.");
    }
    return text;
  }

  async function deriveKey(provider, passphraseBytes, salt) {
    const material = await provider.subtle.importKey("raw", passphraseBytes, "PBKDF2", false, ["deriveKey"]);
    return provider.subtle.deriveKey(
      { name: "PBKDF2", hash: "SHA-256", salt, iterations: ITERATIONS },
      material,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
  }

  async function encrypt(backupText, passphrase, provider) {
    const plaintext = encoder.encode(validateBackupText(backupText));
    const passwordBytes = validatePassphrase(passphrase);
    const api = cryptoApi(provider);
    const salt = api.getRandomValues(new Uint8Array(SALT_BYTES));
    const iv = api.getRandomValues(new Uint8Array(IV_BYTES));
    const key = await deriveKey(api, passwordBytes, salt);
    const encrypted = await api.subtle.encrypt(
      { name: "AES-GCM", iv, additionalData: AAD, tagLength: TAG_BITS },
      key,
      plaintext
    );
    return {
      app: ENVELOPE_APP,
      version: ENVELOPE_VERSION,
      kdf: { name: "PBKDF2", hash: "SHA-256", iterations: ITERATIONS, salt: toBase64(salt) },
      cipher: { name: "AES-GCM", tagLength: TAG_BITS, iv: toBase64(iv) },
      ciphertext: toBase64(new Uint8Array(encrypted))
    };
  }

  function validateEnvelope(envelope) {
    if (!envelope || typeof envelope !== "object" || Array.isArray(envelope) ||
        envelope.app !== ENVELOPE_APP || envelope.version !== ENVELOPE_VERSION ||
        !envelope.kdf || envelope.kdf.name !== "PBKDF2" || envelope.kdf.hash !== "SHA-256" ||
        envelope.kdf.iterations !== ITERATIONS ||
        !envelope.cipher || envelope.cipher.name !== "AES-GCM" || envelope.cipher.tagLength !== TAG_BITS) {
      throw new Error("Versi atau parameter backup terenkripsi tidak didukung.");
    }
    return {
      salt: fromBase64(envelope.kdf.salt, SALT_BYTES),
      iv: fromBase64(envelope.cipher.iv, IV_BYTES),
      ciphertext: fromBase64(envelope.ciphertext, null, MAX_CIPHERTEXT_BYTES + TAG_BITS / 8)
    };
  }

  async function decrypt(envelope, passphrase, provider) {
    const passwordBytes = validatePassphrase(passphrase);
    const parts = validateEnvelope(envelope);
    const api = cryptoApi(provider);
    try {
      const key = await deriveKey(api, passwordBytes, parts.salt);
      const plaintext = await api.subtle.decrypt(
        { name: "AES-GCM", iv: parts.iv, additionalData: AAD, tagLength: TAG_BITS },
        key,
        parts.ciphertext
      );
      return validateBackupText(decoder.decode(plaintext));
    } catch {
      throw new Error("Passphrase salah atau file backup telah rusak/diubah.");
    }
  }

  return Object.freeze({
    encrypt,
    decrypt,
    validatePassphrase,
    validateBackupText,
    constants: Object.freeze({
      envelopeApp: ENVELOPE_APP,
      envelopeVersion: ENVELOPE_VERSION,
      iterations: ITERATIONS,
      saltBytes: SALT_BYTES,
      ivBytes: IV_BYTES,
      tagBits: TAG_BITS,
      maxCiphertextBytes: MAX_CIPHERTEXT_BYTES
    })
  });
});
