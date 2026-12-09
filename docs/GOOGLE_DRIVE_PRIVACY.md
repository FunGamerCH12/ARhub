# Orbit Google Drive privacy and security contract

## User-data boundary

- Orbit never requests Google profile, email, contacts, calendar, or People API scopes.
- Native authorization requests only `https://www.googleapis.com/auth/drive.file`.
- Backups are encrypted locally with the Orbit AES-256-GCM envelope before upload. Plaintext backup JSON is rejected by the Drive client.
- Orbit stores the access token only in the Drive client's private JavaScript memory. It does not write access or refresh tokens, account identifiers, email addresses, profile names, or photos to localStorage, IndexedDB, cookies, files, or Orbit data.
- The native Google Identity Services SDK may maintain its own authorization/token cache in Google Play Services. Orbit does not copy that cache into its own storage.
- Disconnect clears Orbit's in-memory token and asks the SDK to clear the current access token from its cache. This is not the same as revoking the user's consent grant; the user can revoke the app's access from their Google Account security settings.
- After Orbit closes or restarts, the in-memory Drive session is gone. Pressing Connect asks the SDK for authorization again; if the grant is still valid, Google may return a token without showing consent UI.
- No background sync, refresh token, backend, or silent upload is implemented.

## Drive file handling

- Orbit backup files are tagged with the private Drive `appProperties` marker `orbitBackup=v1`.
- Listing requests only this marker and requests only file metadata needed for the backup list.
- Downloads are read as a bounded stream (maximum 9 MiB) and validated as Orbit encrypted-backup envelopes before being returned to the restore flow.
- Envelope validation fixes the KDF/cipher parameters and bounds salt, IV, ciphertext, and total size.
- Drive API JSON responses are size-bounded; listing follows pagination with a 5,000-file safety cap.
- Download and delete verify the file ID, JSON MIME type, and Orbit app marker before proceeding.
- Requests omit browser credentials, disable caching, and reject redirects.
- Upload creates a metadata record and then uploads the already encrypted JSON. If the content upload fails, Orbit attempts to remove the empty metadata record.
- Backup and restore remain manual and user initiated.

## Native authorization

- Android uses Google Identity Services `AuthorizationClient`, not a WebView login form or custom OAuth page.
- Google-owned account selection and consent screens are native platform UI. Orbit cannot restyle those screens; its surrounding settings card and actions use Orbit's monochrome interface.
- The authorization response is used only for the Drive access token and expiry handoff. Orbit does not request user profile data.
- The Android package is `com.schoolhub.app`. The release signing SHA-1 configured in Google Cloud must match the certificate used to sign the installed APK.
- The consent configuration remains in the Google Cloud project. While the OAuth app is in Testing, only configured test users can authorize it.

## Current limitations and release gate

The project owner previously reported the core physical-device flows passing: authorization, upload, listing, restore, wrong-passphrase rejection without data mutation, disconnect, and reconnect. The hardened M3/M4 release APK build succeeded and was published as Orbit v1.0.0 build 105. Those flows still need a focused retest on that APK because the earlier device test predates the hardening changes. Automated tests and a dependency audit are not a formal penetration test or a guarantee of zero vulnerabilities.
