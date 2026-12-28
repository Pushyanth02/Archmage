import assert from "node:assert/strict";
import { StreamWatch } from "../src/game3d/party/watch";
const monitor = new StreamWatch(0);
assert.equal(monitor.sample(17999, null, false), "wait");
assert.equal(monitor.sample(18000, null, false), "retry");
assert.equal(monitor.sample(21000, 1, false), "live");
assert.equal(monitor.sample(56000, 1, true), "wait");
assert.equal(monitor.sample(65500, 1, false), "retry");
assert.equal(monitor.sample(75000, 1, false), "retry");
assert.equal(monitor.sample(84500, 1, false), "stalled");
assert.equal(monitor.sample(85500, 2, false), "live");
console.log(
  "PASS first frame, intentional freezes, bounded stream retries and resumed delivery",
);
