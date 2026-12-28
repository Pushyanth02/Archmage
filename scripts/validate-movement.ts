import assert from "node:assert/strict";
import { makePadSource, readGamepad } from "../src/game3d/engine";
import { Stride, stickScale } from "../src/game3d/stride";
import { ARENA_RADIUS, PLAYER_MARGIN } from "../src/game3d/arena-config";
import { idleInput, validInput } from "../src/game3d/party-combat";

const pad = makePadSource();
readGamepad({ axes: [0.1, 0], buttons: [] }, pad);
assert.equal(pad.moveActive, false);
readGamepad({ axes: [0.59, 0], buttons: [] }, pad);
assert.ok(Math.abs(pad.moveX - 0.5) < 1e-6);
assert.equal(stickScale(0.05, 0.075), 0);
const thumb = 0.5375 * stickScale(0.5375, 0.075);
const remote = { ...idleInput(), x: 0.6, z: 0.8 };
assert.ok(validInput(remote));
function replay(hz: number) {
  const stride = new Stride(),
    p = { x: 0, z: 0 };
  const trace = [
    [1, 1],
    [-1, 0],
    [pad.moveX, 0],
    [0, thumb],
    [remote.x, remote.z],
    [0, 0],
  ];
  let tick = 0;
  for (let frame = 1; frame <= hz * trace.length; frame++) {
    while (tick < Math.floor((frame * 60) / hz)) {
      const [x, z] = trace[Math.floor(tick / 60)];
      const before = { ...p };
      stride.steer(x, z, 1 / 60);
      stride.advance(p, 8 / 60, [{ x: 3, z: 4, r: 1 }]);
      assert.ok(Math.hypot(p.x - 3, p.z - 4) >= 1.55 - 1e-8);
      if (tick === 0) assert.ok(stride.pace > 0.4);
      if (tick === 60) assert.ok(stride.x < 0);
      if (!x && !z) assert.deepEqual(p, before);
      tick++;
    }
  }
  return p;
}
assert.deepEqual(replay(30), replay(60));
assert.deepEqual(replay(120), replay(60));
const stride = new Stride();
const p = { x: 1.55, z: 0 };
stride.steer(-0.8, 0.6, 1);
stride.advance(p, 0.1, [{ x: 0, z: 0, r: 1 }]);
assert.ok(Math.abs(p.z - 0.06) < 1e-6);
p.x = ARENA_RADIUS - PLAYER_MARGIN;
stride.steer(1, 0, 1);
stride.advance(p, 0.1, []);
assert.ok(Math.hypot(p.x, p.z) <= ARENA_RADIUS - PLAYER_MARGIN + 1e-6);
stride.stop();
assert.equal(stride.pace, 0);
console.log(
  "PASS input traces across 30/60/120 Hz, immediate stop and tangential travel",
);
