# Orbit Record Contract

Last reviewed: 2026-12-05

This document defines how Orbit's existing feature data maps to a canonical record envelope. Projection is read-only. An additive start-up migration assigns durable IDs to daily priority items and persists a monotonic allocator; the Data Core schema version remains `1`.

`www/records.js` implements the projection and is covered by `tests/records.test.cjs`. `www/memory.js` stores local typed relationships between stable records, while `www/native.js` exposes search and relationship management. Source records remain owned by their feature modules; the relationship layer never edits their content. Relationship metadata is stored under `schoolhub.memoryLinks`, so existing Data Core snapshot, backup, restore, and export flows include it without depending on a physical database engine.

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

## Relationships

Relationships are separate metadata records; they do not mutate either endpoint. Each relationship contains an ID, directed `from` and `to` canonical refs, a type, and ISO-8601 creation/update timestamps. Only `stable: true` records may be connected.

Supported types: `related`, `depends-on`, `supports`, `part-of`, and `follow-up`.

The store is local-first at `schoolhub.memoryLinks`, has a 2,000-link safety cap, and rejects self-links and duplicates. It reports malformed or dangling links instead of silently discarding them. Users can inspect and explicitly clean invalid links. Removing a relationship does not delete either source record; source content remains controlled by its original feature.

Because relationships use the `schoolhub.*` namespace, Data Core snapshots and backup import/export carry them with the rest of app data. The store uses the Data Core adapter, so it is independent of the physical database engine.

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

## Explicit boundaries

- A `project` record type does not exist in the current product model; the relationship engine supports the record types that actually exist instead of inventing project records.
- Import-time deep validation of every feature record is not implemented. Backup import validates key names, JSON syntax, size, and integrity; record projection reports shape issues without rewriting or dropping source data.
- Semantic retrieval, evidence citations, AI-generated conclusions, and source-backed answers belong to Roadmap phase 5, not this memory layer.
