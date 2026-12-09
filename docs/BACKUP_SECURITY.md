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

## Current verification and remaining gates

- [x] Encrypted local export/import and legacy plaintext import are integrated.
- [x] Google Drive manual upload, list, download/restore, disconnect, and reconnect are integrated using the narrow drive.file scope.
- [x] Physical-device flows were reported passing by the project owner before the latest hardening changes.
- [x] Latest integrated CI: 83/83 regression tests passed; production dependency audit reported 0 vulnerabilities.
- [x] Signed release APK build succeeded; Orbit v1.0.0 build 107 was published to the `apk-downloads` branch.
- [ ] Repeat critical Drive and restore flows on-device using the latest signed APK. The earlier device test predates the hardening changes.

The latest hardening adds bounded streaming downloads (9 MiB envelope limit), strict encrypted-envelope parameter checks, bounded Drive API JSON responses (1 MiB; 64 KiB for API error details), pagination with a 5,000-file safety cap, metadata/MIME verification before download or delete, credentials: omit, cache: no-store, redirect rejection, and cleanup of incomplete upload records where possible. The native plugin avoids forwarding raw Google SDK exception objects to JavaScript.

These controls reduce specific resource-exhaustion, malformed-response, and accidental data-exposure risks. They are not a formal third-party security audit and do not establish zero vulnerabilities.

## M3.2 — UI integration

The manual copy and file-download export actions now create encrypted envelopes by default. Both ask for a passphrase and confirmation; the passphrase is held only in the active operation and is not persisted. Import detects the encrypted envelope, requests the passphrase, decrypts and validates it, then continues through the existing checksum, schema validation, confirmation, and transactional restore flow. Legacy plaintext Orbit v1/v2 backups remain importable. A failed decryption exits before the restore confirmation and before any storage mutation.

The encrypted export filename includes `encrypted`. The text area may contain an encrypted envelope after the copy action; it does not contain the plaintext snapshot.
