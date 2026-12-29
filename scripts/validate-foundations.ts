import assert from "node:assert/strict";
import * as THREE from "three";
import { ACTS, BOSS_DEFS, ENEMY_DEFS, mulberry32, slotKey } from "../src/game3d/content";
import { buildArena } from "../src/game3d/arena";
import { buildEnemyBody } from "../src/game3d/entities";
import { useRiftStore } from "../src/game3d/store";
import { PartyCombat, idleInput } from "../src/game3d/party-combat";
import { Stride } from "../src/game3d/stride";
import { QualityGovernor, RiftEngine } from "../src/game3d/engine";

// Geometry should differ between seeds and remain identical across graphics settings.
function inlays(seed: number, quality: number) {
  const arena = buildArena(ACTS[0], mulberry32(seed), { quality });
  try {
    const mesh = arena.group.getObjectByName("Arena inlays") as THREE.Mesh;
    return Array.from(mesh.geometry.getAttribute("position").array);
  } finally {
    arena.dispose();
  }
}
assert.deepEqual(inlays(42, 1), inlays(42, 0.5));
assert.notDeepEqual(inlays(42, 1), inlays(43, 1));
const silhouettes = new Set<number>();
for (const boss of BOSS_DEFS) {
  const body = buildEnemyBody(ENEMY_DEFS.boss, 0xff9933, null, true, null, boss.brain);
  const crown = body.group.getObjectByName("Tyrant crown") as THREE.Mesh;
  silhouettes.add(crown.geometry.getAttribute("position").count);
  body.sprite.dispose();
}
assert.equal(silhouettes.size, BOSS_DEFS.length);

const stride = new Stride();
stride.steer(1, 0, 1 / 60);
assert.ok(stride.x > 0 && stride.x < 1);
for (let i = 0; i < 30; i++) stride.steer(1, 1, 1 / 60);
assert.ok(Math.hypot(stride.x, stride.z) <= 1 && stride.x > 0.7);
stride.steer(-1, 0, 1 / 60);
assert.equal(stride.x, -1);
stride.steer(0, 0, 1 / 60);
assert.equal(Math.hypot(stride.x, stride.z), 0);

// Synthetic seat avoids a DOM, media and renderer while exercising actual input latches.
const engine = { ctx: {}, phase: "playing", countdownT: 0 };
const party = new PartyCombat(engine as unknown as RiftEngine);
const ally = { input: idleInput(), stride, castPulse: false };
party.allies.set(2, ally as Parameters<typeof party.allies.set>[1]);
const tap = { ...idleInput(), cast: true, blink: true };
party.receive(2, tap);
assert.ok(ally.castPulse && ally.input.blink);
engine.phase = "paused";
party.suspend();
party.receive(2, tap);
party.receive(2, idleInput());
engine.phase = "playing";
engine.countdownT = 2;
party.receive(2, tap);
engine.countdownT = 0;
party.receive(2, tap, 0);
assert.ok(!ally.castPulse && !ally.input.blink);
party.receive(2, tap, party.revision);
assert.ok(ally.castPulse && ally.input.blink);

const data = new Map<string, string>();
let failure = "all";
const localStorage = {
  getItem(key: string) { return data.get(key) ?? null; },
  setItem(key: string, value: string) {
    if (failure === "all" || (failure === "pointer" && key.endsWith("active-slot"))) {
      throw new DOMException("full", "QuotaExceededError");
    }
    data.set(key, value);
  },
};
Object.defineProperty(globalThis, "window", { value: { localStorage }, configurable: true });
const store = useRiftStore.getState;
useRiftStore.setState({ meta: { ...store().meta, shards: 123 } });
assert.equal(store().overwriteSlot(1), false);
assert.equal(data.has(slotKey(1)), false);
assert.equal(store().switchSlot(1), false);
assert.equal(store().meta.shards, 123);
failure = "pointer";
assert.equal(store().switchSlot(1), false);
assert.equal(store().activeSlot, 0);
failure = "";
assert.ok(store().overwriteSlot(1));
assert.ok(store().switchSlot(1));
assert.equal(store().meta.shards, 123);
assert.ok(store().switchSlot(0));
assert.equal(store().meta.shards, 123);
store().clearBanner();
console.log("PASS terrain inlays, five crown silhouettes, stride, party suspension and save recovery");

import { levelProgress } from "../src/game3d/progression";
const fresh = { totalKills: 0, bestWave: 0, combosFound: [], victories: 0, runs: 0 };
assert.deepEqual(levelProgress(fresh), { level: 1, percent: 0, remaining: 1000 });
assert.deepEqual(levelProgress({ ...fresh, victories: 1, runs: 2, combosFound: ["fire+ice"] }),
  { level: 2, percent: 0, remaining: 1000 });

// A deliberate 30 fps limit (including battery mode) is not a slow GPU.
for (const fps of [30, 60]) {
  const governor = new QualityGovernor();
  const period = 1000 / fps;
  governor.arm();
  for (let i = 0; i < fps * 20; i++) {
    governor.observe(period + (i % 2 ? 0.5 : -0.5), period, true, true);
  }
  assert.equal(governor.scale, 1);
  for (let i = 0; i < 3 * fps; i++) governor.observe(period * 1.6, period, true, true);
  const reduced = governor.scale;
  assert.ok(reduced < 1 && reduced >= QualityGovernor.MIN_SCALE);
  for (let i = 0; i < 30; i++) governor.observe(500, period, true, false);
  assert.equal(governor.scale, reduced, "pause preserves resolution");
  governor.arm();
  governor.observe(5000, period, true, true);
  assert.equal(governor.scale, reduced, "resume frame does not lower quality");
  const manual = new QualityGovernor();
  manual.scale = reduced;
  assert.equal(manual.observe(period, period, false, true), true);
  assert.equal(manual.scale, 1);
  for (let i = 0; i < fps * 65; i++) governor.observe(period, period, true, true);
  assert.equal(governor.scale, 1);
}
const struggling = new QualityGovernor();
struggling.arm();
for (let i = 0; i < 20; i++) struggling.observe(250, 0, true, true);
assert.ok(struggling.scale < 1, "slow hardware must react within 20 frames");
for (let i = 0; i < 240; i++) struggling.observe(250, 0, true, true);
assert.equal(struggling.scale, QualityGovernor.MIN_SCALE);
for (let i = 0; i < 8000; i++) struggling.observe(8, 0, true, true);
assert.equal(struggling.scale, 1, "fast frames restore quality gradually");
const power = Object.assign(Object.create(RiftEngine.prototype), {
  opts: { settings: { autoQuality: true, quality: 1 } },
  batteryLow: true,
  governor: { scale: 0.8 },
});
assert.ok(Math.abs(power.effectiveQuality() - 0.56) < 1e-9);
power.opts.settings.quality = 0.5;
assert.equal(power.effectiveQuality(), 0.4);
console.log("PASS frame caps, battery scaling, pause, slow hardware and resolution recovery");

power.batteryLow = false;
power.governor = new QualityGovernor();
power.battery = { charging: false, level: 0.21 };
power.syncSettingsDerived();
assert.equal(power.batteryLow, false);
power.battery.level = 0.2;
power.syncSettingsDerived();
assert.equal(power.fpsCapMs, 1000 / 30);
power.battery.level = 0.22;
power.syncSettingsDerived();
assert.equal(power.batteryLow, true);
power.opts.settings.batterySaver = false;
power.syncSettingsDerived();
assert.equal(power.fpsCapMs, 0);
power.opts.settings.batterySaver = true;
power.battery.level = 0.1;
power.syncSettingsDerived();
assert.equal(power.batteryLow, true);
power.battery.charging = true;
power.syncSettingsDerived();
assert.equal(power.batteryLow, false);
console.log("PASS battery threshold, settings toggle and charger release");
