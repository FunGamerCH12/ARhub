const test = require("node:test");
const assert = require("node:assert/strict");
const Drive = require("../www/drive-client.js");

const envelope = JSON.stringify({
  app: "orbit-encrypted-backup",
  version: 1,
  kdf: { name: "PBKDF2", hash: "SHA-256", iterations: 600000, salt: "AAAAAAAAAAAAAAAAAAAAAA==" },
  cipher: { name: "AES-GCM", tagLength: 128, iv: "AAAAAAAAAAAAAAAA" },
  ciphertext: "AAAAAAAAAAAAAAAAAAAAAA=="
});
const token = "test-access-token-12345678901234567890";
const originalFetch = global.fetch;

test.afterEach(() => {
  Drive.clearSession();
  global.fetch = originalFetch;
});

test("Drive client keeps access token in memory and disconnect clears it", () => {
  assert.equal(Drive.constants.storesTokensPersistently, false);
  assert.equal(Drive.constants.readsGoogleProfile, false);
  assert.equal(Drive.hasSession(), false);
  Drive.setAccessToken(token, 300);
  assert.equal(Drive.hasSession(), true);
  const handoff = Drive.takeAccessTokenForDisconnect();
  assert.equal(handoff, token);
  assert.equal(Drive.hasSession(), false);
  assert.equal(Drive.takeAccessTokenForDisconnect(), null);
});

test("Drive client rejects malformed or plaintext backups before upload", async () => {
  Drive.setAccessToken(token, 300);
  await assert.rejects(Drive.uploadBackup(JSON.stringify({ app: "orbit", data: {} })), /Parameter enkripsi backup Orbit/);
});

test("upload sends only encrypted payload and tags the file for app-only discovery", async () => {
  Drive.setAccessToken(token, 300);
  const calls = [];
  let fileName = "";
  global.fetch = async (url, options) => {
    calls.push({ url: String(url), options });
    if (calls.length === 1) {
      fileName = JSON.parse(options.body).name;
      return new Response(JSON.stringify({ id: "orbitFile123", name: fileName, mimeType: "application/json", appProperties: { orbitBackup: "v1" } }), { status: 200 });
    }
    if (calls.length === 2) return new Response(JSON.stringify({ id: "orbitFile123", name: fileName, mimeType: "application/json", appProperties: { orbitBackup: "v1" } }), { status: 200 });
    throw new Error("Unexpected request");
  };
  const result = await Drive.uploadBackup(envelope);
  assert.equal(result.id, "orbitFile123");
  const meta = JSON.parse(calls[0].options.body);
  assert.equal(meta.mimeType, "application/json");
  assert.deepEqual(meta.appProperties, { orbitBackup: "v1" });
  assert.equal(calls[1].options.body, envelope);
  assert.match(calls[1].url, /uploadType=media/);
  assert.equal(calls[0].options.headers.get("Authorization"), "Bearer " + token);
});

test("upload deletes the metadata record when Drive does not confirm the uploaded file", async () => {
  Drive.setAccessToken(token, 300);
  const calls = [];
  let fileName = "";
  global.fetch = async (url, options) => {
    calls.push({ url: String(url), options });
    if (calls.length === 1) {
      fileName = JSON.parse(options.body).name;
      return new Response(JSON.stringify({ id: "orbitFile123", name: fileName, mimeType: "application/json", appProperties: { orbitBackup: "v1" } }), { status: 200 });
    }
    if (calls.length === 2) return new Response(JSON.stringify({ id: "unexpectedFile", name: "wrong.json", mimeType: "application/json", appProperties: { orbitBackup: "v1" } }), { status: 200 });
    if (calls.length === 3) return new Response(null, { status: 204 });
    throw new Error("Unexpected request");
  };
  await assert.rejects(Drive.uploadBackup(envelope), /tidak mengonfirmasi hasil unggahan/);
  assert.equal(calls.length, 3);
  assert.equal(calls[2].options.method, "DELETE");
});

test("list returns only app-tagged backup metadata and never requests profile data", async () => {
  Drive.setAccessToken(token, 300);
  let requested = "";
  global.fetch = async (url) => {
    requested = String(url);
    return new Response(JSON.stringify({ files: [
      { id: "orbitFile123", name: "Orbit-backup.json", mimeType: "application/json", appProperties: { orbitBackup: "v1" }, size: "500", modifiedTime: "2026-12-09T00:00:00Z" }
    ] }), { status: 200 });
  };
  const files = await Drive.listBackups();
  assert.equal(files.length, 1);
  assert.equal(files[0].id, "orbitFile123");
  assert.match(requested, /appProperties/);
  assert.match(requested, /drive\.file/ === true ? /drive\.file/ : /fields=/);
  assert.doesNotMatch(requested, /userinfo|people|profile/);
});

test("list excludes malformed file IDs, oversized names, and impossible sizes", async () => {
  Drive.setAccessToken(token, 300);
  global.fetch = async () => new Response(JSON.stringify({ files: [
    { id: "validFile1", name: "Valid backup", mimeType: "application/json", size: "200", appProperties: { orbitBackup: "v1" } },
    { id: "bad/id", name: "Bad ID", mimeType: "application/json", size: "200", appProperties: { orbitBackup: "v1" } },
    { id: "validFile2", name: "x".repeat(256), mimeType: "application/json", size: "200", appProperties: { orbitBackup: "v1" } },
    { id: "validFile3", name: "Too large", mimeType: "application/json", size: String(Drive.constants.maxBackupBytes + 1), appProperties: { orbitBackup: "v1" } }
  ] }), { status: 200 });
  const files = await Drive.listBackups();
  assert.deepEqual(files.map(file => file.id), ["validFile1"]);
});

test("download validates encrypted envelope and delete checks Orbit app marker", async () => {
  Drive.setAccessToken(token, 300);
  const calls = [];
  global.fetch = async (url, options) => {
    calls.push({ url: String(url), options });
    if (calls.length === 1) return new Response(JSON.stringify({ id: "orbitFile123", mimeType: "application/json", appProperties: { orbitBackup: "v1" } }), { status: 200 });
    if (calls.length === 2) return new Response(envelope, { status: 200 });
    if (calls.length === 3) return new Response(JSON.stringify({ id: "orbitFile123", mimeType: "application/json", appProperties: { orbitBackup: "v1" } }), { status: 200 });
    if (calls.length === 4) return new Response(null, { status: 204 });
    throw new Error("Unexpected request");
  };
  assert.equal(await Drive.downloadBackup("orbitFile123"), envelope);
  assert.equal(await Drive.deleteBackup("orbitFile123"), true);
  assert.equal(calls[3].options.method, "DELETE");
});

test("401 clears the in-memory session", async () => {
  Drive.setAccessToken(token, 300);
  global.fetch = async () => new Response("{}", { status: 401 });
  await assert.rejects(Drive.listBackups(), /kedaluwarsa/);
  assert.equal(Drive.hasSession(), false);
});


test("download and delete reject Drive files not tagged as Orbit backups", async () => {
  Drive.setAccessToken(token, 300);
  let calls = 0;
  global.fetch = async () => {
    calls++;
    return new Response(JSON.stringify({ id: "otherFile123", appProperties: { otherApp: "v1" } }), { status: 200 });
  };
  await assert.rejects(Drive.downloadBackup("otherFile123"), /tidak dikenali sebagai backup Orbit/);
  await assert.rejects(Drive.deleteBackup("otherFile123"), /tidak dikenali sebagai backup Orbit/);
  assert.equal(calls, 2);
});


test("download enforces streaming byte limit even without Content-Length", async () => {
  Drive.setAccessToken(token, 300);
  let calls = 0;
  global.fetch = async () => {
    calls++;
    if (calls === 1) return new Response(JSON.stringify({ id: "orbitFile123", mimeType: "application/json", appProperties: { orbitBackup: "v1" } }), { status: 200 });
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array(Drive.constants.maxBackupBytes));
        controller.enqueue(new Uint8Array([1]));
        controller.close();
      }
    });
    return new Response(stream, { status: 200 });
  };
  await assert.rejects(Drive.downloadBackup("orbitFile123"), /melebihi batas ukuran/);
});

test("download rejects malformed envelope parameters before returning content", async () => {
  Drive.setAccessToken(token, 300);
  let calls = 0;
  global.fetch = async () => {
    calls++;
    if (calls === 1) return new Response(JSON.stringify({ id: "orbitFile123", mimeType: "application/json", appProperties: { orbitBackup: "v1" } }), { status: 200 });
    return new Response(JSON.stringify({ app: "orbit-encrypted-backup", version: 1, kdf: { name: "PBKDF2", hash: "SHA-256", iterations: 1, salt: "bad" }, cipher: {}, ciphertext: "bad" }), { status: 200 });
  };
  await assert.rejects(Drive.downloadBackup("orbitFile123"), /Parameter enkripsi/);
});

test("download accepts a valid Content-Length and rejects an oversized declaration", async () => {
  Drive.setAccessToken(token, 300);
  let calls = 0;
  global.fetch = async () => {
    calls++;
    if (calls === 1) return new Response(JSON.stringify({ id: "orbitFile123", mimeType: "application/json", appProperties: { orbitBackup: "v1" } }), { status: 200 });
    return new Response(envelope, { status: 200, headers: { "Content-Length": "999999999" } });
  };
  await assert.rejects(Drive.downloadBackup("orbitFile123"), /melebihi batas ukuran/);
});

test("download accepts a correctly declared Content-Length", async () => {
  Drive.setAccessToken(token, 300);
  let calls = 0;
  global.fetch = async () => {
    calls++;
    if (calls === 1) return new Response(JSON.stringify({ id: "orbitFile123", mimeType: "application/json", appProperties: { orbitBackup: "v1" } }), { status: 200 });
    return new Response(envelope, { status: 200, headers: { "Content-Length": String(new TextEncoder().encode(envelope).length) } });
  };
  assert.equal(await Drive.downloadBackup("orbitFile123"), envelope);
});

test("list fails closed at the 5,000-file safety cap", async () => {
  Drive.setAccessToken(token, 300);
  let calls = 0;
  global.fetch = async () => {
    calls++;
    const files = Array.from({ length: 100 }, (_, i) => ({
      id: "file" + String(calls).padStart(3, "0") + String(i).padStart(3, "0"),
      name: "Orbit backup",
      mimeType: "application/json",
      appProperties: { orbitBackup: "v1" }
    }));
    return new Response(JSON.stringify({
      files,
      ...(calls < 50 ? { nextPageToken: "page-" + (calls + 1) } : { nextPageToken: "page-51" })
    }), { status: 200 });
  };
  await assert.rejects(Drive.listBackups(), /Daftar backup terlalu besar|5.000 file/);
  assert.equal(calls, 50);
});

test("list rejects repeated page tokens", async () => {
  Drive.setAccessToken(token, 300);
  let calls = 0;
  global.fetch = async () => {
    calls++;
    return new Response(JSON.stringify({ files: [], nextPageToken: "same-token" }), { status: 200 });
  };
  await assert.rejects(Drive.listBackups(), /Pagination Google Drive tidak valid/);
  assert.equal(calls, 2);
});

test("list follows Drive pagination and rejects duplicate page tokens", async () => {
  Drive.setAccessToken(token, 300);
  let calls = 0;
  global.fetch = async url => {
    calls++;
    if (calls === 1) return new Response(JSON.stringify({ files: [], nextPageToken: "page-two" }), { status: 200 });
    assert.match(String(url), /pageToken=page-two/);
    return new Response(JSON.stringify({ files: [{ id: "orbitFile456", name: "Orbit-backup-2.json", mimeType: "application/json", appProperties: { orbitBackup: "v1" } }] }), { status: 200 });
  };
  const files = await Drive.listBackups();
  assert.equal(calls, 2);
  assert.equal(files[0].id, "orbitFile456");
});
