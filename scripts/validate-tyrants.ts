import { bossBar, validBar } from "../src/game3d/party/boss";
import assert from "node:assert/strict";
import * as THREE from "three";
import { BOSS_DEFS, mulberry32 } from "../src/game3d/content";
import { EnemySystem } from "../src/game3d/entities";
import { bossCue } from "../src/game3d/encounters";
import { Tyrant } from "../src/game3d/tyrant";
import { SpellSystem } from "../src/game3d/spells";
import type { SimContext } from "../src/game3d/sim";

const scene = new THREE.Scene(),
  sys = new EnemySystem(scene);
const ctx = {
  wave: 50,
  quality: 1,
  attunementMult: 1,
  rng: mulberry32(53),
  vfx: { ring() {}, burst() {} },
} as unknown as SimContext;
for (const def of BOSS_DEFS) {
  const e = sys.spawnBoss(def, 0, 0, ctx);
  assert.ok(
    e.sprite?.mesh.visible,
    "missing pack must use the sprite fallback",
  );
  const b = e.boss!,
    crown = e.group.getObjectByName("Tyrant crown")!;
  const test = new Tyrant();
  for (const phase of [1, 2] as const) {
    b.phase = phase;
    b.state = { charger: 2, juggernaut: 1, dancer: 1, fortress: 0, storm: 1 }[
      b.brain
    ]!;
    b.stateT = 0.2;
    b.lockedDx = 1;
    b.lockedDz = 0;
    b.ringR = 1;
    for (const reduced of [false, true]) {
      assert.ok(bossCue(b));
      const guest = bossBar(e);
      assert.ok(validBar(guest));
      assert.equal(guest.cue, bossCue(b));
      assert.equal(guest.percent, 100);
      assert.ok(!validBar({ ...guest, percent: Infinity }));
      assert.ok(!validBar({ ...guest, name: "x".repeat(49) }));
      assert.equal(bossBar({ ...e, hp: 0 }), undefined);
      test.update(b, 0, 0, reduced, crown);
      assert.ok(test.floor.visible);
      const rays = test.floor.children.filter((r) => r.visible);
      if (b.brain === "fortress") assert.equal(rays.length, phase + 1);
      else if (b.brain === "juggernaut") {
        assert.equal(rays[0].scale.x, 16.5);
        assert.equal(rays.length, reduced ? 1 : phase + 1);
        if (!reduced) assert.ok(rays[1].scale.x < rays[0].scale.x);
      }
      else {
        assert.equal(rays[0].rotation.y, Math.PI / 2);
        assert.equal(rays[0].scale.x, (def.radius + 0.55) * 2);
      }
    }
  }
  const floor = e.group.getObjectByName("Boss warning")!;
  floor.visible = true;
  sys.beginDeath(e);
  assert.equal(floor.visible, false);
  sys.updateDying(3);
  assert.equal(scene.children.length, 0);
}
const projectiles = [
  { life: 2, fromBoss: true },
  { life: 2, fromBoss: false },
];
const hazards = ["rift", "shockring", "cloud", "ward"].map((kind) => ({
  life: 2,
  kind,
}));
SpellSystem.prototype.cancelBossAttacks.call({
  projectiles,
  hazards,
} as unknown as SpellSystem);
assert.deepEqual(
  projectiles.map((p) => p.life),
  [0, 2],
);
assert.deepEqual(
  hazards.map((h) => h.life),
  [0, 0, 2, 2],
);
console.log(
  "PASS five boss rigs, warning geometry in both phases, death cancellation and ally fields",
);
