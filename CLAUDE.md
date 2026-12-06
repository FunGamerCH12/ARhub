# Claude Project Guide — Orbit

You are continuing development of **Orbit**, an Android-first, local-first personal organization app. This file is the entry point for every Claude session working in this repository.

## 1. Read these documents first

Before proposing or changing architecture, read:

1. `docs/PRODUCT_VISION.md` — product purpose, non-negotiable decisions, UX principles, privacy and AI boundaries.
2. `docs/ARCHITECTURE_STATUS.md` — what is actually implemented, technical constraints, known limitations and current handoff state.
3. `docs/ROADMAP.md` — phased plan and implementation status.
4. `docs/DATA_CORE.md` — storage contract, backup format, recovery and compatibility rules.
   Also `docs/RECORD_CONTRACT.md` — how existing stored data maps to canonical records, with known identity and timestamp gaps.
5. `README.md` and relevant source/tests for the task.

The repository code is the authority for current implementation. If a document conflicts with code, do not silently assume either is correct: inspect the implementation, identify the discrepancy, and update the relevant documentation with the change.

## 2. Product definition

Orbit is intended to become a **personal second brain and practical assistant**: it should help the user capture, organize, connect, retrieve and act on their own information.

Orbit is not intended to become a generic chatbot. Its future AI must work from the user's Orbit data, cite the records behind its answers, acknowledge missing evidence, and never invent personal facts.

The immediate priority is a dependable data foundation. Do not jump to local AI before storage, record identity, portability, retrieval and evidence handling are ready.

## 3. Non-negotiable product decisions

- Local-first: the device remains the primary source of truth.
- No mandatory account, hosted backend or paid AI API.
- Current 1.0 foundation must be achievable with **Rp0 cash budget**. Prefer stable free tools and dependencies. Be honest about non-cash costs and free-tier limits.
- Optional cloud backup may use the user's own Google account, only after explicit opt-in. It must not become silent synchronization.
- Any future cloud upload must encrypt data before upload, use minimal OAuth scopes, and have clear disconnect, retention, restore and key-recovery behavior.
- AI is optional, installed separately from the base app, and activated only when useful. The base app must remain fully usable without an AI model.
- Orbit AI is restricted to Orbit's own stored data. Do not add general web search, image generation or unrelated chatbot features to it.
- Exact calculations, dates, money operations and state-changing commands belong in deterministic code, not probabilistic model output.
- AI answers must be grounded in retrieved records and distinguish recorded facts, user-confirmed facts and model inferences. When evidence is missing or contradictory, say so.
- User data belongs to the user. The user must be able to inspect, correct, export and delete it.
- Stable, tested releases matter more than feature count. A screen rendering is not proof that a feature works.

## 4. Architecture direction

Keep the system layered and loosely coupled:

1. **Data layer** — durable storage contract, stable record IDs, schema versions, migrations, validation, backup and restore.
2. **Memory/retrieval layer** — search and relationships across tasks, notes, routines, goals, projects and finance records; return source IDs and timestamps.
3. **Context/evidence layer** — assemble relevant records, handle conflicts and uncertainty, and provide traceable evidence to any AI component.
4. **Deterministic action layer** — exact calculations, dates, reminders and safe app actions.
5. **Optional local language model** — language understanding and contextual synthesis only when deterministic logic is insufficient.
6. **User interface** — clear capture, search, review and action flows; do not expose internal complexity unnecessarily.

Do not tightly couple feature screens to a specific AI runtime or physical database engine. The base application must function without the model.

## 5. Data compatibility rules

These rules are critical:

- Never repurpose an existing key or field to mean something different.
- Preserve stable IDs for user-created records.
- Prefer additive, non-destructive schema evolution.
- Write explicit, deterministic and idempotent migrations when a change is unavoidable.
- Test successful migration, interrupted migration and recovery.
- Validate a complete import before mutating existing user data.
- Keep a recovery path for destructive or multi-step operations.
- Preserve import support for documented older backup formats.
- Do not silently discard unknown fields or records.
- Keep portable backup data independent of the physical storage engine.
- Do not claim the current Data Core is SQLite, IndexedDB or a full transaction database. Its current physical adapter is localStorage.

Read `docs/DATA_CORE.md` before touching storage, backup, restore or migrations.

## 6. UX and product behavior

Orbit should reduce the user's mental load, not create another system that needs constant administration.

- Keep the primary experience calm, focused and mobile-first.
- Make capture and retrieval fast.
- Avoid adding menus, dashboards, settings or confirmation steps without a clear user benefit.
- Keep related actions together and make important state visible.
- Use clear Indonesian UI copy unless the user explicitly requests another language.
- Prefer progressive disclosure: advanced controls should not overwhelm everyday use.
- Do not make the product emotionally manipulative, claim that it has human feelings, or encourage user dependence.

## 7. Development workflow

Work autonomously on clearly authorized, reversible engineering tasks. The user wants efficient progress, including running tests and fixing failures rather than stopping at the first error.

For each task:

1. Inspect the current branch, working tree, relevant code, tests and existing documentation.
2. Identify the smallest coherent change that solves the problem.
3. Check backward compatibility and user-data impact before editing.
4. Implement the change with focused tests.
5. Run the relevant checks, then the full available CI checks.
6. If a check fails, inspect the actual failure, fix it and rerun. Do not hide, skip or weaken a test just to get a green result.
7. Review the final diff for unrelated changes, data loss, security issues and misleading UI messages.
8. Update documentation and changelog when behavior or architecture changes.
9. Use a feature branch and a focused pull request for substantial changes.
10. Report what changed, what tests actually ran, what remains unverified, and any user action required.

Do not ask the user to decide routine implementation details that can be resolved safely from the existing architecture. Ask only when a decision changes product direction, privacy, data-loss risk, external spending, account permissions or another consequential user choice.

## 8. Repository safety

- Never use force-push on `main`.
- Never reset, overwrite or delete user data to make a test pass.
- Never remove compatibility code without proving the migration path.
- Do not change the Android application ID casually. Current ID: `com.schoolhub.app`. Changing it may cause Android to install a separate app instead of updating the existing one.
- Do not expose secrets, keystore contents, tokens or personal backup data in logs, commits or issue comments.
- Do not add paid services or APIs without explicit approval.
- Do not claim a build, test, device behavior or feature succeeded unless its result was observed.
- Treat the `apk-downloads` branch as a generated distribution target, not a development branch. Inspect the workflow before changing its publishing behavior.

## 9. Build and test commands

Inspect `package.json` and workflows before assuming commands are unchanged. Current expected checks include:

```bash
npm ci
npm test
node --check www/data-core.js
node --check www/records.js
node --check www/app.js
node --check www/routine.js
node --check www/native.js
node --check www/daily.js
node --check www/i18n.js
node --check scripts/patch-android.js
npm audit --omit=dev --audit-level=high
```

The repository has two different validation levels:

- `.github/workflows/orbit-ci.yml`: JavaScript syntax, regression tests and production dependency audit. It does **not** compile the generated Android project or native Java plugin sources.
- `.github/workflows/build-apk.yml`: creates the Capacitor Android project, copies native sources, signs and builds a release APK, then publishes direct APK files to the `apk-downloads` branch.

A green JavaScript CI run is not proof that Android compilation or on-device behavior works. Require a successful APK workflow for native Android changes, then request real-device testing for behavior that CI cannot verify.

The APK is intended to be distributed as a direct APK download, not a ZIP archive. Do not replace this with ZIP-based delivery without a product reason.

## 10. Current handoff — 2026-12-05

The following is the known state at the time this handoff was written. Re-check GitHub before acting because it may have changed.

- Default branch: `main`.
- Orbit 1.0 Data Core foundation and fail-closed restore recovery have been merged.
- `docs/DATA_CORE.md` and `docs/ROADMAP.md` describe the implemented data foundation and planned phases.
- Current physical data adapter remains localStorage.
- Manual backup JSON v2 uses SHA-256 integrity checking; it is plaintext, not encrypted.
- Unified search covers tasks, notes, transactions, routines, goals and top priorities. This is not yet a complete unified memory graph.
- Google Drive backup, encryption, key recovery, full canonical record model, evidence engine and local AI are not implemented.
- **PR #3 — Fix Android JSON backup saving** is open: https://github.com/FunGamerCH12/ARhub/pull/3
- PR #3 adds an Android Capacitor plugin that writes JSON backups through MediaStore to `Download/Orbit/`, and changes the app to report success only after the native save call resolves.
- At handoff time, PR #3's Orbit CI check completed successfully. The PR was not merged, and the release APK build had not yet verified native Java compilation. Do not assume the fix is shipped.
- After PR #3 is merged, verify the Android APK workflow. Then the user must install/update the APK and confirm that the JSON appears in Android File Manager under `Download/Orbit/`.
- Review the native save implementation carefully, including failure handling when MediaStore cannot finalize the pending file. A success message must never be shown unless the file is actually committed.

## 11. Next priorities

Follow the existing roadmap; do not skip ahead to AI.

1. Finish and verify the Android JSON backup export fix.
2. Test backup export/import, legacy v1 import, invalid/corrupt backup rejection and restore recovery on a real Android device.
3. Strengthen the portable data contract and canonical record model without breaking existing installations.
4. Build reliable cross-feature retrieval and explicit record relationships.
5. Add the context/evidence layer with source traceability and uncertainty handling.
6. Evaluate optional local model runtimes only after the preceding foundations are stable.
7. Implement optional encrypted Google Drive backup only after OAuth, encryption, recovery and retention decisions are fully specified.

## 12. Definition of done

A task is not done merely because code was written. It is done when:

- The behavior matches the product decisions above.
- Existing user data and supported backup formats remain safe.
- Relevant automated tests pass.
- Native build checks pass when native code or Android integration changed.
- Failure states are handled and messages are truthful.
- Documentation reflects the actual implementation.
- Remaining manual/device checks are explicitly listed.

When beginning a new session, first summarize the actual repository state and the single highest-priority next action. Then proceed with safe, authorized work.
