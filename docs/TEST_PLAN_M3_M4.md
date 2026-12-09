# Orbit M3/M4 — Manual Release Test Plan

Use this checklist on the newest signed APK. Automated tests do not replace these Android runtime checks.

## Before installing

- [ ] Confirm the APK is the latest build linked from the repository's `apk-downloads` branch.
- [ ] Install it **over the existing Orbit app**. Do not uninstall first; uninstalling can erase local app data.
- [ ] Confirm existing tasks, notes, routines, transactions, focus data, and settings are still present.
- [ ] Create a fresh encrypted local backup and keep its passphrase somewhere safe outside Orbit.
- [ ] Do not share the backup file or passphrase.

## M3 — encrypted local backup

- [ ] Create an encrypted backup using the copy action.
- [ ] Confirm the copied content is an encrypted envelope, not readable task/note JSON.
- [ ] Export an encrypted file and confirm it appears in `Download/Orbit/`.
- [ ] Import that file and confirm data is restored.
- [ ] Try a wrong passphrase; import must stop and existing data must remain unchanged.
- [ ] If available, test a modified/corrupted copy; it must be rejected before restore.
- [ ] Import an older plaintext backup to verify legacy compatibility (use a test copy, not the only backup).

## M3 — Google Drive

- [ ] Connect Google Drive through the native Google account/consent UI.
- [ ] Upload a new encrypted backup.
- [ ] Reload the backup list and confirm the new entry appears.
- [ ] Restore a selected backup using its passphrase.
- [ ] Enter a wrong passphrase; restore must stop and current data must remain unchanged.
- [ ] Disconnect; Orbit must show disconnected state and clear the visible backup list.
- [ ] Reconnect and reload; previously uploaded backup entries should still be available.
- [ ] With network disabled, confirm Drive actions fail clearly while local app data remains usable.

## M4 — unified search and relationships

- [ ] Open global search and find a task, note, transaction, routine, goal, and daily priority.
- [ ] Open the relationship panel from a search result.
- [ ] Create a `related` relationship between two stable records.
- [ ] Confirm the relationship appears from either endpoint.
- [ ] Try to add the same `related` relationship in reverse order; it must be rejected as a duplicate.
- [ ] Create one directed relationship such as `depends-on` or `supports`; verify its direction is shown consistently.
- [ ] Remove a relationship; both source records must remain unchanged.
- [ ] Create a relationship, export a backup, restore it, and confirm the relationship remains.
- [ ] Delete a source record through its original feature screen; confirm the relationship is reported as dangling.
- [ ] Use the explicit cleanup action; only the invalid relationship metadata should be removed.
- [ ] Confirm no unrelated task, note, finance, routine, or goal data was deleted.

## Release regression

- [ ] Force-close Orbit and reopen it; local records and relationships remain.
- [ ] Restart the device; local records remain.
- [ ] Confirm Focus Timer, native notifications, and other existing core screens still work.
- [ ] Confirm no Google account email/profile data is displayed or saved by Orbit.
- [ ] Record any failure with the exact screen, action, and expected/actual result.

## Safety notes

- Never uninstall Orbit during an in-place upgrade test.
- Never test destructive restore or delete flows using the only copy of important data.
- Keep the backup passphrase separate from the encrypted backup.
- A successful CI/build proves compilation and automated tests, not full Android runtime correctness.
