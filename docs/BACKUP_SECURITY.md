# Orbit Encrypted Backup — M3.1

## Scope and status

M3.1 introduced the standalone encryption primitive. M3.2 integrates encrypted-by-default local export/import, and M3.3 uses the same envelope for manual Google Drive backup. Plaintext legacy imports remain supported; Drive upload rejects plaintext payloads.

- Browser/Android runtime: Web Crypto API (crypto.subtle).
- Encryption: AES-256-GCM with a 128-bit authentication tag.
- Key derivation: PBKDF2-HMAC-SHA-256, 600,000 iterations.
- Salt: 16 cryptographically random bytes per backup.
- IV: 12 cryptographically random bytes per backup.
- Additional authenticated data: fixed domain separator orbit-backup-envelope:v1.
- Passphrase: minimum 12 Unicode code points, maximum 1,024 UTF-8 bytes.
- No third-party crypto dependency.
- No passphrase or derived key is persisted by this module.

## API

The browser loads www/backup-crypto.js before application modules and exposes window.OrbitBackupCrypto.

- encrypt(backupJsonText, passphrase) returns a JSON-serializable encrypted envelope.
- decrypt(envelope, passphrase) returns the original validated Orbit backup JSON text.
- Both methods are asynchronous and require Web Crypto support.

The module accepts Orbit backup payloads with app: orbit and an object-valued data field. It supports backup versions 1, 2, and legacy payloads without an explicit version.

## Envelope

The envelope includes an application marker, envelope version, fixed KDF parameters, random salt, cipher parameters, random IV, and Base64 ciphertext. KDF parameters are fixed and validated before key derivation; untrusted envelopes cannot request arbitrary iteration counts.

AES-GCM authenticates both the ciphertext and the fixed additional authenticated data. Wrong passphrases, modified ciphertext, and invalid authentication tags fail closed with a generic decryption error.

## Passphrase handling

- Do not store the passphrase in localStorage, Preferences, logs, analytics, crash reports, or backup metadata.
- Do not send the passphrase to Google Drive or any server.
- Keep it only in memory for the duration of the user-initiated encrypt/decrypt operation, then release references.
- Do not trim or silently normalize it; users must enter the same exact passphrase when restoring.
- Orbit cannot recover the backup if the user forgets the passphrase. The UI must explain this before creating an encrypted backup.
- Encourage a unique, long passphrase and a password manager. Do not log the user's passphrase.

## Compatibility and migration

Existing plaintext JSON backup v1/v2 files remain importable through the existing flow. M3.1 does not rewrite, encrypt in place, delete, or silently migrate old backups. The encrypted envelope is a distinct format and must be detected explicitly by the future import flow.

## Remaining work

1. Add user-facing passphrase creation and confirmation.
2. Integrate encrypted export while retaining explicit legacy plaintext import.
3. Integrate encrypted import and passphrase retry without mutating app data before decryption and existing backup validation complete.
4. Test Android WebView Web Crypto availability and performance on target devices.
5. Add Google OAuth, minimal Drive scope, upload/download, retention, disconnect, and restore flows in later M3 stages.

Do not describe M3 as complete until those integrations, security review, automated tests, APK build, and on-device restore tests pass.

## M3.2 — UI integration

The manual copy and file-download export actions now create encrypted envelopes by default. Both ask for a passphrase and confirmation; the passphrase is held only in the active operation and is not persisted. Import detects the encrypted envelope, requests the passphrase, decrypts and validates it, then continues through the existing checksum, schema validation, confirmation, and transactional restore flow. Legacy plaintext Orbit v1/v2 backups remain importable. A failed decryption exits before the restore confirmation and before any storage mutation.

The encrypted export filename includes `encrypted`. The text area may contain an encrypted envelope after the copy action; it does not contain the plaintext snapshot.
