import assert from "node:assert/strict";
import * as THREE from "three";
import { ACTS, BOSS_DEFS, ENEMY_DEFS, mulberry32, slotKey } from "../src/game3d/content";
import { buildArena } from "../src/game3d/arena";
import { buildEnemyBody } from "../src/game3d/entities";
import { useRiftStore } from "../src/game3d/store";
import { PartyCombat, idleInput } from "../src/game3d/party-combat";
import { Stride } from "../src/game3d/stride";
import type { RiftEngine } from "../src/game3d/engine";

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
