# Orbit — Architecture and Implementation Status

Last reviewed: 2026-12-05

This document separates the current implementation from the target architecture. Update it whenever a meaningful architectural change is merged.

## 1. Current application shape

- Android-first app built from web technologies and Capacitor.
- Main web application lives under `www/`.
- Android native Java sources are kept under `android-native/` and copied into the generated Capacitor project by `scripts/patch-android.js`.
- The Android project is generated during GitHub Actions builds; do not assume a checked-in generated `android/` directory is the source of truth.
- Capacitor dependencies are managed in `package.json`.
- Application ID is currently `com.schoolhub.app`; preserve it to support in-place updates.
- User-facing app version is currently managed in `package.json`.

## 2. Data Core currently implemented

The Data Core was added as a compatibility layer around the existing data model.

Implemented:
- Shared storage contract for primary `schoolhub.*` keys.
- Internal format/schema version metadata.
- Validation and size limits.
- Snapshot and restore support.
- Restore journal with rollback and startup recovery.
- Fail-closed behavior when recovery is corrupt or incomplete.
- Backup JSON v2 with SHA-256 checksum.
- Import support for legacy v1 backup format.
- Regression tests for restore, rollback and recovery behavior.

Important limitations:
- Physical storage is still browser `localStorage`.
- This is not IndexedDB, SQLite or a full database engine.
- Restore journaling protects the multi-key restore process, not arbitrary multi-key writes.
- Browser/app data can be lost when app data is cleared or the app is uninstalled.
- The checksum is an integrity check, not encryption or a trusted digital signature.
- Backup JSON is plaintext.

See `DATA_CORE.md` for the complete contract.

## 3. Current retrieval capabilities

Unified search has been extended across:
- Tasks
- Notes
- Transactions
- Routines
- Goals
- Top priorities

`www/records.js` provides a read-only projection of the same six data types into one record envelope, with integrity reporting (see `RECORD_CONTRACT.md`). It is covered by tests and is now the data source for unified search (`www/native.js`). Search results still open the source page; evidence citations and relationships are not implemented. This is a search feature, not yet a canonical memory graph. It does not yet provide a complete relationship model, semantic retrieval, evidence ranking or source-backed AI responses.

## 4. Native Android and release build

The release workflow is `.github/workflows/build-apk.yml`.

Current behavior:
1. Checks out the repository.
2. Installs Node and Java.
3. Installs npm dependencies.
4. Runs JavaScript checks, regression tests and production dependency audit.
5. Minifies selected web assets.
6. Requires release signing secrets.
7. Generates the Capacitor Android project.
8. Copies native Java source files through `scripts/patch-android.js`.
9. Syncs web assets.
10. Builds a signed release APK.
11. Publishes direct APK files to the `apk-downloads` branch.

The workflow currently expects these GitHub Actions secrets:
- `KEYSTORE_BASE64`
- `KEYSTORE_PASSWORD`
- `KEY_ALIAS`
- `KEY_PASSWORD`

Never print or expose their values.

The publish step updates the generated `apk-downloads` branch. Treat it as a distribution branch, not a source branch. Inspect the workflow before changing its publication behavior.

## 5. CI coverage boundaries

`.github/workflows/orbit-ci.yml` checks JavaScript syntax, runs `npm test` and audits production dependencies.

It does not compile generated Android project files or native Java plugins.

For native Android changes, a successful APK build is mandatory before calling the change build-verified. Real-device testing is still required for storage visibility, permissions, notifications, lifecycle behavior and other Android runtime behavior.

## 6. Current backup export handoff

A known issue was that the app displayed a success message after triggering a browser Blob download, even though Android WebView might not have saved the file.

PR #3 is intended to fix this:
https://github.com/FunGamerCH12/ARhub/pull/3

Proposed behavior:
- Capacitor native plugin `OrbitFileSaver` writes JSON via Android MediaStore.
- Expected location: `Download/Orbit/`.
- The UI reports success only after the native plugin resolves.
- A browser fallback must not claim that a file has been saved if it cannot verify that outcome.

Status at the time this document was written:
- PR #3 was open.
- Its Orbit CI check had passed.
- The PR had not yet been merged.
- Native Java compilation through the release APK workflow and physical-device confirmation were still pending.

Re-check the PR and Actions status before continuing. Review failure handling for MediaStore pending-file finalization. Never claim the export fix is shipped until the APK build succeeds and the user confirms the file is visible on-device.

## 7. Planned systems not yet implemented

- Google Drive OAuth and optional backup.
- Encryption for backup files and cloud uploads.
- Key recovery and retention policy.
- Full canonical record model with stable IDs and typed entities.
- Relationship graph between records.
- Context retrieval and evidence engine.
- Optional local LLM runtime and adaptive model selection.
- AI answer validation against source records.
- Personal assistant workflows built on those foundations.

Do not add UI that implies these systems already exist.

## 8. Suggested next engineering sequence

1. Complete and verify PR #3.
2. Perform Android device tests for backup export/import and restore safety.
3. Define canonical record contracts and stable identifiers. (Contract documented; priority items receive stored IDs and a global monotonic allocation counter through an additive start-up migration. Import-time shape validation remains open.)
4. Add migrations and compatibility tests before changing existing data shapes.
5. Implement cross-feature relationships and evidence-bearing retrieval.
6. Add context assembly and uncertainty handling.
7. Evaluate local model runtimes against device memory, storage, latency, battery, ABI and license constraints.
8. Only then implement AI-assisted workflows.
9. Design encrypted Google Drive backup as a separate, opt-in system after threat model, OAuth scopes, key recovery and retention are settled.

## 9. Engineering principles

- Preserve existing data by default.
- Prefer small, reviewable changes.
- Test migrations and recovery paths, not only happy paths.
- Do not weaken tests to obtain green CI.
- Separate what is implemented, build-verified, device-tested and merely planned.
- Keep documentation synchronized with actual code.
