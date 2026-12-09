# Orbit 1.0 Roadmap

This roadmap is the implementation record, not a promise that every planned capability already exists.

## Product constraints

- Target cash budget for the current 1.0 foundation: Rp0.
- Local-first: primary user data remains on the device.
- No mandatory Orbit account, hosted backend, or paid AI API.
- Google Drive is an optional user-owned backup destination, not the primary database.
- AI is optional, activated only when needed, and limited to information stored in Orbit.
- AI conclusions must be grounded in retrieved Orbit records. Missing evidence must produce an explicit uncertainty response.
- Stable releases only. A feature is not complete because its UI renders; it must pass data and regression tests.

## Current implementation status

| Phase | Scope | Status |
| --- | --- | --- |
| 0 | Repository audit and product/architecture decisions | Static audit completed; not a formal security audit or full device test |
| 1 | Data Core foundation | Implemented: version metadata, shared adapter, restore journal, fail-closed recovery |
| 2 | Local backup and portability | Implemented: JSON v2, SHA-256 integrity check, v1 import compatibility, file import/export |
| 3 | Google Drive backup | Implemented: encrypted local export/import, native manual Drive transfer, bounded downloads and API responses, strict envelope validation; latest signed APK build passed, hardened on-device retest pending |
| 4 | Unified Memory | Implemented: canonical read-only record projection, stable priority IDs, cross-feature search, typed local relationships, relationship management, explicit dangling-link cleanup, and backup-compatible metadata |
| 5 | Context and Evidence Engine | Not implemented |
| 6 | Adaptive Local AI | Not implemented; runtime and optional model packages require device testing |
| 7 | Personal Companion | Not implemented |
| 8 | Integration and stabilization | In progress; Android manual tests are still required |

## Phase 1 — Data Core foundation

Implemented in the current code:

- A small synchronous storage contract used by primary application modules.
- Stable `schoolhub.*` key namespace.
- Internal format and schema version metadata.
- JSON validation and size limits.
- Restore journal with rollback and startup recovery.
- Fail-closed behavior if recovery cannot complete.
- Regression tests for invalid data, interrupted restore, rollback, clean-install restore, and journal cleanup failure.

Important boundary: the physical adapter still uses localStorage to preserve compatibility with existing installations. This is not yet a move to IndexedDB or SQLite, and ordinary writes across multiple keys are not a general transaction.

## Phase 2 — Local backup and portability

Implemented:

- Backup JSON v2 with SHA-256 integrity checksum and legacy v1 import compatibility.
- Encrypted-by-default manual copy and file export using the Orbit AES-256-GCM envelope.
- Encrypted import with passphrase verification before restore; legacy plaintext import remains available.
- Android MediaStore export verification before the UI reports a successful save.

Boundaries:

- Encryption applies to exported backup envelopes; it is not encryption-at-rest for the app's local database.
- Automatic recovery across app uninstall/device loss is not provided.
- A forgotten passphrase cannot be recovered by Orbit. A checksum is not a substitute for encryption.

## Phase 3 — Google Drive

### M3.1 — Passphrase encryption core (implemented and tested)

- Added standalone Web Crypto module at `www/backup-crypto.js`.
- AES-256-GCM with 128-bit authentication tag.
- PBKDF2-HMAC-SHA-256 with fixed 600,000 iterations.
- Fresh 16-byte random salt and 12-byte random IV for every encryption.
- Minimum 12-character passphrase; no passphrase or derived key is persisted.
- Versioned encrypted envelope; wrong passphrases and tampering fail closed.
- Legacy plaintext backup files remain unchanged and importable through the existing path.
- Automated tests cover round-trip, randomized parameters, wrong passphrase, tampering, malformed envelope, unsupported parameters, and legacy payload compatibility.

M3.2 is integrated into the settings UI. The project owner reported the encrypted backup device tests passing. The latest hardening changes still require a fresh signed APK and focused retest. See `BACKUP_SECURITY.md`.

Planned behavior:

- User explicitly connects their own Google account.
- Backup is optional and user-controlled.
- Encrypt data before upload.
- Keep local data as the source of truth.
- Version backups and provide integrity checks.
- Support disconnect, disable, and manual restore.
- Never silently synchronize user data.

Implementation prerequisites:

- Decide the supported OAuth client setup for Android and web.
- Configure a Google Cloud project and OAuth consent/client details.
- Select minimal Drive scope and verify current quota/policy requirements.
- Finalize key recovery and retention policy before enabling encrypted cloud backup.

## Phase 4 — Unified Memory

The unified memory foundation is implemented for the record types that exist in Orbit today:

- Canonical read-only record projection with source storage key, normalized timestamps, stable-ID flag, and integrity issue reporting.
- Durable priority IDs through an additive, idempotent start-up migration.
- Unified cross-feature search across tasks, notes, transactions, routines, goals, and priorities.
- Typed local relationships (`related`, `depends-on`, `supports`, `part-of`, `follow-up`) between stable records.
- Relationship listing, duplicate/self-link rejection, removal, and explicit cleanup of dangling or malformed links.
- Relationship metadata stored in the `schoolhub.*` namespace, so existing snapshots and backup import/export carry it without binding to a physical database engine.
- Source records remain edited/deleted in their original feature screens; removing a relationship never deletes source data.

Boundaries: no project record type exists yet; semantic retrieval, evidence citations, AI inference, and source-grounded answers are Phase 5. Import still validates JSON/key/size/integrity and preserves unknown data; it does not deep-rewrite every feature record.

## Phase 5 — Context and Evidence Engine

Planned behavior:

- Retrieve relevant records before generating an answer.
- Attach source record IDs to conclusions.
- Distinguish recorded facts, user-confirmed facts, and AI inferences.
- Represent uncertainty and conflicting information.
- Refuse to invent personal facts when Orbit has insufficient data.

## Phase 6 — Adaptive Local AI

Planned constraints:

- AI models are optional and installed separately from the base APK.
- The base app remains useful without a model.
- Simple commands and exact calculations use deterministic code.
- Local models activate only when a request needs language understanding or contextual synthesis.
- The user can disable AI or choose a model compatible with their device.
- No general-purpose chatbot, image generation, or unrelated web answers in Orbit's personal-data assistant.
- No personal conclusion without retrieved evidence.

Before implementation, test memory use, storage size, battery impact, latency, supported Android ABIs, model licenses, and device capability tiers.

## Phase 7 — Personal Companion

This phase depends on the previous memory and evidence systems. It should adapt to user communication preferences without pretending to feel, manipulating users, or encouraging dependence. The user must be able to inspect and correct what Orbit believes it knows.

## Phase 8 — Integration and release gates

A stable release must pass:

1. Existing user data remains visible after an in-place update.
2. Legacy backup can be imported.
3. A new backup can be exported and imported on a clean installation.
4. Corrupt or tampered backup is rejected before mutation.
5. Failed restore does not destroy the previous data.
6. Interrupted restore recovers safely or blocks access.
7. Low-storage behavior is safe and clearly reported.
8. Android offline use works.
9. Native notifications and app lifecycle behavior are tested on-device.
10. Release APK is signed and its build/test results are recorded.

## Explicitly not complete yet

Do not describe manual Google Drive backup as automatic synchronization. Phase 5 evidence-grounded retrieval, Phase 6 adaptive local inference, and Phase 7 personal companion remain unimplemented.


### M3.2 — encrypted local backup integration

- [x] Encrypted-by-default manual copy and file export.
- [x] Passphrase creation and confirmation; no passphrase persistence.
- [x] Encrypted import detection and decryption before validation/restore.
- [x] Legacy plaintext v1/v2 import compatibility.
- [x] Android WebView device test for export, copy, import, wrong passphrase, and legacy restore (reported passing before the latest hardening changes).


### M3.3 — Google Drive native authorization and transfer (prior device verification passed; hardened APK retest pending)

- [x] In-memory-only access-token holder; no persistent token or account-profile storage.
- [x] Drive API client for listing Orbit-tagged backups, uploading, downloading, and guarded deletion.
- [x] Rejects plaintext backup payloads; upload accepts only Orbit encrypted-envelope JSON.
- [x] Uses the narrow `drive.file` scope; no profile, email, contacts, or People API calls.
- [x] Unit tests for token lifecycle, encrypted-only upload, list, download, delete, and HTTP 401.
- [x] Native Google Identity Services AuthorizationClient integration; no embedded WebView or custom OAuth screen.
- [x] Native authorization activity-result handoff and Capacitor plugin registration.
- [x] Settings UI for connect/disconnect, manual encrypted upload, backup listing, and restore.
- [x] Release signing SHA-1 output for Google Cloud Android OAuth client setup.
- [x] Prior physical-device verification of authorization, upload, listing, restore, wrong-passphrase rejection, disconnect, and reconnect (reported passing by the project owner).
- [x] Hardened M3 signed APK built and published; repeat critical Drive/restore tests on the latest APK remains a device-test gate.

**M3 hardening:** Drive downloads are bounded to 9 MiB, Drive API JSON responses are bounded, pagination is capped at 5,000 files, metadata and MIME type are checked, and requests omit browser credentials, disable caching, and reject redirects. The latest integrated M3/M4 source passed 82/82 automated tests, production dependency audit found 0 vulnerabilities, and signed APK build 105 completed and was published. These checks are not a formal security audit.

**Privacy trade-off:** Orbit keeps the token only in memory; Google Play Services may maintain its own authorization cache. Reopening Orbit requires pressing Connect again, after which the SDK may silently return a token if the grant remains valid. Disconnect clears Orbit memory and asks the SDK to clear the current token, but does not claim to revoke the underlying consent grant. No background sync or refresh token is offered.
