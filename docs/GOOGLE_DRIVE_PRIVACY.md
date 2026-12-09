# Orbit Google Drive privacy and security contract

## User-data boundary

- Orbit never requests Google profile, email, contacts, calendar, or People API scopes.
- Drive access uses only `https://www.googleapis.com/auth/drive.file`, which is limited to files created by Orbit or explicitly opened/shared with Orbit.
- Backups must be encrypted locally with the existing Orbit AES-256-GCM envelope before upload. Plaintext backup JSON is rejected by the Drive client.
- The Drive client stores an access token only in a private in-memory variable. It does not write access or refresh tokens, account identifiers, email addresses, profile names, or photos to localStorage, IndexedDB, cookies, files, or Orbit data.
- The client does not call Google userinfo or People endpoints.
- Disconnect clears the in-memory token. Closing or restarting Orbit also clears it. The user must authorize again after the session is lost or expires.
- No background sync is possible under this no-persistent-token policy.

## Drive file handling

- Orbit backup files are tagged with the private Drive `appProperties` marker `orbitBackup=v1`.
- Listing requests only this marker and requests only file metadata needed for the backup list.
- Downloads are validated as Orbit encrypted-backup envelopes before being returned to the restore flow.
- Delete checks the app marker before deleting a file.
- Upload creates a metadata record and then uploads the already encrypted JSON. If the content upload fails, Orbit attempts to remove the empty metadata record.

## Authentication integration status

The Drive REST client is deliberately separate from OAuth. The external-browser OAuth adapter must supply a short-lived access token through `OrbitDriveClient.setAccessToken(token, expiresInSeconds)`. The browser callback must validate OAuth state and PKCE, must not ask for profile scopes, and must not persist tokens. The Android integration must use a full external browser, not the embedded WebView.

A Google OAuth client must be created and configured in Google Cloud Console for the actual Android package/signing certificate. Google requires a platform-appropriate OAuth client and prohibits embedded WebView authorization. OAuth client creation and consent configuration cannot be automated by repository code.

## Limitations

This module does not implement OAuth or expose a login UI yet. Do not describe Google Drive as connected until the browser OAuth callback, token lifecycle, Android deep link, and device tests are complete.
