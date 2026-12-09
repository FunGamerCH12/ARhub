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
