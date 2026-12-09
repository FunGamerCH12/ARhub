const test = require("node:test");
const assert = require("node:assert/strict");
const { webcrypto } = require("node:crypto");
const BackupCrypto = require("../www/backup-crypto.js");

const passphrase = "Orbit-backup-aman-2026!";
const backup = JSON.stringify({
  app: "orbit",
  version: 2,
  savedAt: "2026-12-09T00:00:00.000Z",
  checksum: { algorithm: "SHA-256", value: "a".repeat(64) },
  data: { "schoolhub.tasks": "[]" }
});

test("encrypted backup round-trips a valid Orbit JSON backup", async () => {
  const envelope = await BackupCrypto.encrypt(backup, passphrase, webcrypto);
  assert.equal(envelope.app, "orbit-encrypted-backup");
  assert.equal(envelope.version, 1);
  assert.equal(await BackupCrypto.decrypt(envelope, passphrase, webcrypto), backup);
});

test("each encryption uses a fresh salt and IV", async () => {
  const first = await BackupCrypto.encrypt(backup, passphrase, webcrypto);
  const second = await BackupCrypto.encrypt(backup, passphrase, webcrypto);
  assert.notEqual(first.kdf.salt, second.kdf.salt);
  assert.notEqual(first.cipher.iv, second.cipher.iv);
  assert.notEqual(first.ciphertext, second.ciphertext);
});

test("wrong passphrase is rejected without returning plaintext", async () => {
  const envelope = await BackupCrypto.encrypt(backup, passphrase, webcrypto);
  await assert.rejects(
    BackupCrypto.decrypt(envelope, "passphrase-yang-salah", webcrypto),
    /Passphrase salah atau file backup/
  );
});

test("tampered ciphertext is rejected by AES-GCM authentication", async () => {
  const envelope = await BackupCrypto.encrypt(backup, passphrase, webcrypto);
  const bytes = Buffer.from(envelope.ciphertext, "base64");
  bytes[0] ^= 1;
  envelope.ciphertext = bytes.toString("base64");
  await assert.rejects(
    BackupCrypto.decrypt(envelope, passphrase, webcrypto),
    /Passphrase salah atau file backup/
  );
});

test("unsupported KDF parameters are rejected before expensive derivation", async () => {
  const envelope = await BackupCrypto.encrypt(backup, passphrase, webcrypto);
  envelope.kdf.iterations = 1;
  await assert.rejects(
    BackupCrypto.decrypt(envelope, passphrase, webcrypto),
    /parameter backup terenkripsi tidak didukung/
  );
});

test("malformed salt and IV lengths are rejected", async () => {
  const envelope = await BackupCrypto.encrypt(backup, passphrase, webcrypto);
  envelope.kdf.salt = Buffer.alloc(8).toString("base64");
  await assert.rejects(BackupCrypto.decrypt(envelope, passphrase, webcrypto), /Panjang data backup/);
});

test("passphrases shorter than 12 characters are rejected", async () => {
  await assert.rejects(BackupCrypto.encrypt(backup, "short", webcrypto), /minimal 12 karakter/);
});

test("non-Orbit payloads and unsupported backup versions are rejected", async () => {
  await assert.rejects(
    BackupCrypto.encrypt(JSON.stringify({ app: "other", data: {} }), passphrase, webcrypto),
    /Struktur file backup Orbit tidak valid/
  );
  await assert.rejects(
    BackupCrypto.encrypt(JSON.stringify({ app: "orbit", version: 99, data: {} }), passphrase, webcrypto),
    /Versi backup Orbit tidak didukung/
  );
});

test("legacy Orbit backup without an explicit version remains encryptable", async () => {
  const legacy = JSON.stringify({ app: "orbit", data: { "schoolhub.tasks": "[]" } });
  const envelope = await BackupCrypto.encrypt(legacy, passphrase, webcrypto);
  assert.equal(await BackupCrypto.decrypt(envelope, passphrase, webcrypto), legacy);
});

test("envelope with an unknown version is rejected", async () => {
  const envelope = await BackupCrypto.encrypt(backup, passphrase, webcrypto);
  envelope.version = 99;
  await assert.rejects(
    BackupCrypto.decrypt(envelope, passphrase, webcrypto),
    /parameter backup terenkripsi tidak didukung/
  );
});
