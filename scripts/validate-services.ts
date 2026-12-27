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
