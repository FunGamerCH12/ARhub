# Orbit Record Contract

Last reviewed: 2026-12-05

This document describes how Orbit's **existing** stored data maps to one canonical record envelope. The projection itself is read-only. An additive start-up migration adds priority item IDs and a monotonic allocator; the Data Core schema version stays `1`.

The projection is implemented by `www/records.js` (`OrbitRecords.project`) and covered by `tests/records.test.cjs`. It remains read-only. The priority migration helper in the same module returns a new value for the caller to persist. The unified search in `www/native.js` uses the projection; nothing else does yet. It is groundwork for cross-feature retrieval with evidence (Roadmap phase 4).

## Canonical envelope

```json
{
  "ref": "task:task-1764547200000-ab12c",
  "type": "task",
  "id": "task-1764547200000-ab12c",
  "stable": true,
  "title": "…",
  "text": "…",
  "createdAt": "2026-12-01T03:00:00.000Z",
  "updatedAt": null,
  "sourceKey": "schoolhub.tasks"
}
```

- `ref` is `type:id` and is unique within one projection.
- `stable` is `false` when the record has no durable stored identity (see below). Such a `ref` must not be persisted as a relationship target.
- `createdAt` / `updatedAt` are ISO-8601 UTC strings, a date-only `YYYY-MM-DD` key when the source only stores a date, or `null` when absent or invalid. Date-only values are never converted, so the result does not depend on the device time zone.
- `title` and `text` are plain strings derived from stored fields for display and retrieval. They are not stored.

## Current storage shapes

| Type | Storage key | Stored ID | Timestamps in storage | Notes |
| --- | --- | --- | --- | --- |
| `task` | `schoolhub.tasks` (array) | `id` (`task-<ms>-<rand>`) | `createdAt`: ISO string | |
| `note` | `schoolhub.notes` (array) | `id` (`note-<ms>-<rand>`) | `createdAt`, `updatedAt`: epoch ms | |
| `transaction` | `schoolhub.transactions` (array) | `id` (`fin-<ms>-<rand>`) | `createdAt`: epoch ms | Date of the transaction is the separate `date` field. |
| `routine` | `schoolhub.routines` (array) | `id` (`r<base36><rand>`) | `created`: `YYYY-MM-DD` | `nid` is a legacy sequential display number, not the canonical ID. |
| `goal` | `schoolhub.goal` (object) | none (singleton, ID `current`) | `start`: `YYYY-MM-DD` | The stored field named `id` holds the **identity statement**, not a record ID. Do not repurpose or rename it. |
| `priority` | `schoolhub.top3` (`{ d, items[], nextId }`) | `id` (`pri-<d>-<n>`) | `d`: `YYYY-MM-DD` | IDs are added by the start-up migration; `nextId` is a global monotonic allocator. Older un-migrated entries remain positional and unstable. |

Not projected yet: routine completion log (`schoolhub.routineLog`), focus statistics and session (`schoolhub.focus`, `schoolhub.focusSession`), budget, settings, preferences and the legacy `schoolhub.expenses` key. They stay in the backup and are untouched.

## Timestamp inconsistency

Tasks use ISO strings, notes and transactions use epoch milliseconds, routines and goals use date keys. The projection normalizes on read only. Changing stored formats would be a migration and requires the compatibility rules in `DATA_CORE.md`.

## Integrity issues

`project()` returns `{ records, issues }`. Records that break the contract are still projected; nothing is dropped or rewritten.

| Code | Meaning |
| --- | --- |
| `not-array` / `not-object` | A key holds a value of the wrong container type; no records are produced from it. |
| `invalid-record` | A list entry is not an object; it cannot be projected. |
| `missing-id` | Entry has no usable ID; projected as `legacy:<index>` with `stable: false`. |
| `duplicate-id` | An ID repeats inside one list; later entries get a `#dupN` suffix and `stable: false`. |
| `invalid-timestamp` | A timestamp field cannot be parsed; the value is reported as `null`. |
| `invalid-json` | (`projectSnapshot` only) A snapshot value is not valid JSON. |

## Rules for future changes

1. A stored ID, once written, is never reused for a different record and never changes.
2. New fields are additive. Existing fields keep their meaning (see the `goal.id` trap above).
3. Anything that persists relationships must reference only `stable: true` records.
4. Giving priority items or other ID-less records real IDs is a migration: it must be deterministic, idempotent, tested for interruption, and keep older backups importable.
5. Unknown fields and unknown keys must be preserved by import, restore and any migration.

## Not implemented

- Persisted relationships between records.
- Import-time enforcement of record shapes. Priority IDs are migrated additively at app start.
- A `project` record type.
- Use of the projection by anything other than unified search (for example evidence citations or relationships).
- Validation of record shapes during backup import. Import still validates keys, JSON syntax and size limits only (`DATA_CORE.md`).
