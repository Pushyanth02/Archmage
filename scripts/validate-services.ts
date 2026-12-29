import { RunTimings } from "../src/game3d/diagnostics";
import assert from "node:assert/strict";
import { relayServer, fetchRelay, invite } from "../src/game3d/party/services";
const now = Date.now();
const server = {
  username: "test",
  credential: "temporary",
  urls: ["turns:example.org:443?transport=tcp"],
  expiresAt: now + 60000,
};
assert.equal(relayServer(server, now).username, "test");
for (const v of [
  null,
  {},
  { ...server, urls: ["https://example.org"] },
  { ...server, expiresAt: now },
  { ...server, credential: "" },
])
  assert.throws(() => relayServer(v, now));
const prev = globalThis.fetch;
Object.defineProperty(globalThis, "fetch", {
  configurable: true,
  value: async () => new Response("", { status: 429 }),
});
await assert.rejects(
  fetchRelay("https://example.org", new AbortController().signal),
  /unavailable/,
);
Object.defineProperty(globalThis, "fetch", { configurable: true, value: prev });
let copied = "";
Object.defineProperty(globalThis, "location", {
  configurable: true,
  value: new URL("https://example.org/Archmage/?private=1"),
});
const mock = {
  share: async () => {
    throw new DOMException("", "AbortError");
  },
  clipboard: {
    writeText: async (s: string) => {
      copied = s;
    },
  },
};
Object.defineProperty(globalThis, "navigator", {
  configurable: true,
  value: mock,
});
assert.equal(await invite("ABCDEFG", true), "cancelled");
assert.equal(copied, "");
mock.share = async () => {
  throw new DOMException("", "NotAllowedError");
};
assert.equal(await invite("ABCDEFG", true), "copied");
assert.equal(copied, "https://example.org/Archmage/?room=ABCDEFG");
console.log(
  "PASS invite cancellation, permission fallback, relay expiry, malformed responses and rate limiting",
);

const sample = new RunTimings("training");
sample.frame(4500, true);
sample.frame(2200, false);
sample.frame(3400, true);
assert.equal(sample.report(false, false).samples, 0);
sample.frame(999, true);
for (let i = 1; i <= 240; i++) sample.frame(i, true);
const snapshot = sample.report(true, false);
assert.equal(snapshot.samples, 240);
assert.equal(snapshot.medianMs, 120);
assert.equal(snapshot.p95Ms, 228);
assert.equal(snapshot.worstMs, 240);
assert.equal(snapshot.mode, "training");
const invalid = new RunTimings("private-invite" as never);
assert.equal(invalid.report(false, true).mode, "unknown");
assert.deepEqual(Object.keys(snapshot).sort(), [
  "input", "medianMs", "mode", "p95Ms", "samples", "version", "viewport", "worstMs",
]);
console.log("PASS bounded local diagnostics and field allowlist");
