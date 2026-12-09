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
- Backup JSON v2 with SHA-256 checksum and legacy v1 import compatibility.
- Encrypted-by-default manual copy/file export and encrypted import using Web Crypto.
- Manual encrypted Google Drive transfer using native Google Identity Services authorization and the narrow `drive.file` scope.
- Unified memory relationship metadata included automatically because it uses the `schoolhub.*` namespace.
- Regression tests for restore, rollback, recovery, encryption, Drive validation, and relationship storage.

Important limitations:
- Physical storage is still browser `localStorage`.
- This is not IndexedDB, SQLite or a full database engine.
- Restore journaling protects the multi-key restore process, not arbitrary multi-key writes.
- Browser/app data can be lost when app data is cleared or the app is uninstalled.
- The checksum is an integrity check, not encryption or a trusted digital signature.
- New manual copy/file exports and Drive uploads are encrypted with the Orbit envelope. Legacy plaintext backups remain importable for compatibility.
- Google Drive is manual and user-initiated; this is not automatic synchronization.

See `DATA_CORE.md` for the complete contract.

## 3. Current retrieval capabilities

Unified search covers tasks, notes, transactions, routines, goals, and top priorities.

`www/records.js` provides a read-only canonical projection with source-key metadata, normalized timestamps, stable-ID flags, and integrity issue reporting. `www/memory.js` stores typed local relationships between stable records under `schoolhub.memoryLinks`. Search results in `www/native.js` can open their source feature or manage relationships. The relationship layer rejects self-links and duplicates, has a 2,000-link cap, reports dangling/malformed entries, and only removes invalid links after explicit user action.

Relationship metadata is stored through the Data Core adapter and is included in existing snapshot/backup/restore flows. The relationship layer never edits or deletes source records. Semantic retrieval, evidence citations, ranking, and source-backed AI answers remain Phase 5 work.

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

## 6. Native backup file export

The Capacitor plugin `OrbitFileSaver` writes encrypted backup JSON through Android MediaStore to `Download/Orbit/`.

- Android API 29+ is required for this direct MediaStore path; older Android versions receive a clear failure rather than a false success.
- The plugin writes to a pending MediaStore item, finalizes it, then reads metadata back and verifies filename, byte size, and pending state before resolving success.
- On failure, it attempts to delete the partial item.
- The web UI does not claim that Android saved the file unless the native plugin returns a validated content URI, filename, and directory.
- Browser fallback reports that a download was requested, not that a file was definitely saved.

The signed APK build compiles this plugin. Device-level visibility and failure-path behavior still require manual verification.

## 7. Planned systems not yet implemented

- Phase 5 context retrieval and evidence citations grounded in source record IDs.
- Semantic retrieval and evidence ranking.
- Phase 6 optional local LLM runtime and adaptive model selection.
- Context retrieval and evidence engine.
- Optional local LLM runtime and adaptive model selection.
- AI answer validation against source records.
- Personal assistant workflows built on those foundations.

Do not add UI that implies these systems already exist.

## 8. Suggested next engineering sequence

1. Repeat M3 encrypted local/Drive backup tests on the latest signed APK.
2. Exercise M4 relationship creation, removal, backup/restore persistence, and dangling-link cleanup on-device.
3. Design Phase 5 retrieval with explicit source IDs, uncertainty, and conflict handling before adding any AI-generated personal conclusions.
4. Evaluate optional local model runtimes only after device memory, storage, latency, battery, ABI, and license tests.

## 9. Engineering principles

- Preserve existing data by default.
- Prefer small, reviewable changes.
- Test migrations and recovery paths, not only happy paths.
- Do not weaken tests to obtain green CI.
- Separate what is implemented, build-verified, device-tested and merely planned.
- Keep documentation synchronized with actual code.
