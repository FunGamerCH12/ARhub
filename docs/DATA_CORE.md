# Orbit Data Core

## Status

This document describes the implementation currently shipped in the Orbit 1.0 foundation.

- Data Core format version: `1`
- Data schema version: `1`
- Physical adapter: browser `localStorage`
- Primary data namespace: `schoolhub.*`
- Cloud backup: not implemented
- Encrypted backup primitive: implemented in `www/backup-crypto.js` (M3.1); not yet integrated into user-facing export/import
- Existing manual JSON export: still plaintext

The Data Core is a stable application-facing contract, not a claim that the current physical database is permanent. A later release may replace the adapter with IndexedDB, SQLite, or another store without changing feature modules' data contract.

## Storage contract

The browser adapter exposes synchronous operations:

- `read(key, fallback)`: read and parse one JSON value.
- `write(key, value)`: JSON-serialize and store a value.
- `remove(key)`: remove one key in the Orbit namespace.
- `snapshot()`: capture all `schoolhub.*` keys as their original JSON strings.
- `restoreSnapshot(data)`: validate and replace the complete Orbit namespace.
- `metadata()`: report the current format and schema versions.
- `isReady()`: indicate whether recovery completed successfully.

Feature modules should use this contract for primary Orbit data. Keys outside `schoolhub.*` are not part of the portable user-data snapshot.

## Version metadata

The adapter stores internal metadata at `orbit.core.meta`:

```json
{
  "formatVersion": 1,
  "schemaVersion": 1,
  "createdAt": "ISO-8601 timestamp",
  "updatedAt": "ISO-8601 timestamp"
}
```

This metadata is internal and is not included in user backup files. Version 1 keeps the existing application keys and record shapes unchanged. No destructive data migration is performed by this release.

## Backup formats

### Legacy version 1

The application continues to accept legacy backups using:

- `app: "orbit"`
- `version: 1` (or an omitted version from older exports)
- `data`: a map of `schoolhub.*` keys to JSON strings

### Version 2

New manual backups use:

- `app: "orbit"`
- `version: 2`
- `savedAt`: export timestamp
- `checksum.algorithm: "SHA-256"`
- `checksum.value`: lowercase hexadecimal SHA-256 digest
- `data`: a map of `schoolhub.*` keys to JSON strings

The checksum is calculated over a canonical array of sorted key/value pairs. It detects accidental corruption or modification. It is **not encryption**, does not hide personal information, and is not a cryptographic signature against a malicious editor.

Current validation limits are 100 keys, 2 MiB of characters per value, and 5 MiB estimated total payload. The manual JSON export is plaintext. Users should store it privately.

## Restore safety

Restore validates the entire payload before changing existing data. It then:

1. Captures the current `schoolhub.*` snapshot.
2. Writes a recovery journal to `orbit.core.restoreJournal`.
3. Replaces the Orbit namespace with the validated backup.
4. Marks the journal as completed.
5. Removes the journal when possible.

The journal uses two states:

- `apply`: if the app restarts before commit, restore the previous snapshot.
- `done`: the new snapshot is committed; a leftover journal can be cleaned up safely.

If recovery cannot be completed, Data Core fails closed: primary reads return their fallback values and writes/removals/restores are blocked. The app displays a warning rather than treating potentially partial data as normal.

This journal protects the multi-key restore operation. Ordinary writes to separate keys are still individual localStorage operations; this version does not provide general multi-record transactions.

## Compatibility policy

Future changes must follow these rules:

1. Never repurpose an existing key for a different meaning.
2. Keep stable identifiers for user-created records.
3. Add schema changes non-destructively where possible.
4. Provide explicit, deterministic migrations for any changed record shape.
5. Keep migrations idempotent and test both successful and interrupted execution.
6. Preserve the ability to import supported older backup formats.
7. Validate before mutation and retain a recovery path.
8. Keep portable backup data independent of the physical storage engine.

A newer Orbit version must not silently discard fields it does not understand. If a future release cannot safely migrate data, it should preserve the original backup and explain the limitation.

## Applied record migrations

Version 1 of the Data Core schema is unchanged. The following additive migration runs at app start:

- **Priority item IDs** (`schoolhub.top3`): each object item without a usable `id` receives `pri-<YYYY-MM-DD>-<n>`. The same object stores a global monotonic `nextId` counter. New IDs use that counter across date changes and advance it in the same single-key write as the item list, so deleting an item or moving to another day does not make its ID available again.
- Migration preserves existing IDs (including duplicates and non-string values), unknown fields, and non-object entries. It seeds the counter above the highest matching ID still present in legacy data. Historical deleted IDs cannot be recovered because older versions did not store a counter.
- The migration is idempotent, skips unknown structures or invalid dates, and leaves the old value intact if its single Data Core write fails. Older app versions ignore the added fields; older backups remain importable and migrate on next start.

## Known limitations and next work

- localStorage remains the physical store for compatibility with existing Orbit installations.
- Browser storage can be cleared by uninstalling the app, clearing app data, or browser/site-data cleanup. A local snapshot is not a substitute for an external backup.
- Existing manual JSON backups are still plaintext. The M3.1 encryption primitive is separate and is not yet used by the current export/import UI.
- Google Drive OAuth, encrypted cloud backup integration, retention policy, and user-facing passphrase flow are not implemented yet. M3.1 supplies only the tested encryption primitive; forgotten passphrases cannot be recovered.
- `RECORD_CONTRACT.md` documents how current records map to a canonical envelope (read-only, no migration).
- Data Core currently versions the adapter and data contract; a full canonical record model and cross-key transaction engine remain future work.
- Device-level restore, low-storage, abrupt process termination, and WebView-specific download behavior still require real Android testing.

Do not describe Orbit 1.0 as having cloud synchronization, encrypted backup, a full database migration engine, or local AI until those features are implemented and verified.
