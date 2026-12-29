import { readStream, streamSummary, type Metric } from "../src/game3d/party/stats";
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

const candidate = { type: "local-candidate", address: "sensitive", candidateType: "host" };
const metrics = new Map<string, Metric>([
  ["transport", { type: "transport", selectedCandidatePairId: "pair" }],
  ["pair", { type: "candidate-pair", localCandidateId: "local", remoteCandidateId: "remote", currentRoundTripTime: 0.025 }],
  ["local", candidate],
  ["remote", { type: "remote-candidate", candidateType: "srflx" }],
  ["other", { type: "local-candidate", candidateType: "relay" }],
  ["video", { type: "inbound-rtp", kind: "video", framesDropped: 0, framesPerSecond: 29.99 }],
] as const);
assert.equal(streamSummary(metrics), "Direct · 25 ms RTT · 30 fps · 0 dropped");
candidate.candidateType = "relay";
assert.equal(streamSummary(metrics), "Relay · 25 ms RTT · 30 fps · 0 dropped");
assert.equal(streamSummary(new Map()), "Stats unavailable");
assert.equal(await readStream(), "Waiting for video");
assert.equal(await readStream({ getStats: async () => { throw Error("denied"); } } as unknown as RTCPeerConnection), "Stats unavailable");
console.log("PASS stream diagnostics, selected pair and unavailable stats");
