import assert from "node:assert/strict";
import * as THREE from "three";
import { roleOf, spreadRoles } from "../src/game3d/encounters";
import { creatures, fans, type CreatureId } from "../src/game3d/bestiary";
import { ENEMY_ORDER, availableTypes, mulberry32 } from "../src/game3d/content";
import { EnemySystem } from "../src/game3d/entities";
import { V31_ENEMY_BY_TYPE } from "../src/game3d/v31sheets";
import { ENEMY_PREVIEW } from "../src/game3d/palette";
import type { SimContext } from "../src/game3d/sim";

assert.equal(ENEMY_ORDER.length, 35);
for (const id of ENEMY_ORDER)
  assert.equal(V31_ENEMY_BY_TYPE[id], "enemy_" + ENEMY_PREVIEW[id]);
const scene = new THREE.Scene();
const system = new EnemySystem(scene);
const voices = new Set<string>();
let bolts = 0,
  wounds = 0;
const ctx = {
  scene,
  arenaRadius: 48,
  time: 0,
  wave: 35,
  rng: mulberry32(221),
  player: { x: 0, z: 0, hp: 5000, dead: false },
  enemies: system.enemies,
  hazards: [],
  vfx: {
    slashArc() {},
    ring() {},
    burst() {},
    explosion() {},
    muzzleFlash() {},
  },
  sfx: { play: (key: string) => voices.add(key) },
  quality: 1,
  damageNumbers: false,
  mercyF: 0,
  attunementMult: 1,
  damagePlayer() {
    wounds++;
  },
  spawnEnemyBolt(...args: number[]) {
    assert.ok(args.every(Number.isFinite));
    bolts++;
  },
  damageEnemy() {},
  killEnemy() {},
  shake() {},
  hitStop() {},
  slowmo() {},
  banner() {},
} as unknown as SimContext;
for (const id of Object.keys(creatures) as CreatureId[]) {
  const def = creatures[id];
  assert.ok(
    !availableTypes(def.unlockWave - 1).includes(id) &&
      availableTypes(def.unlockWave).includes(id),
  );
  const e = system.spawn(id, 7, 0, null, ctx);
  const patient =
    def.brain === "healer" ? system.spawn("tank", 9, 0, null, ctx) : null;
  if (patient) patient.hp = 1;
  bolts = wounds = 0;
  const stepCount = def.brain === "healer" ? 310 : 480;
  for (let i = 0; i < stepCount; i++) {
    ctx.time += 1 / 60;
    system.update(1 / 60, ctx);
    assert.ok(Number.isFinite(e.x + e.z + e.hp) && e.hp > 0, id);
    if (
      (patient && patient.hp > 1) ||
      bolts ||
      (wounds && !patient && !def.shootsEvery)
    )
      break;
  }
  if (patient) assert.ok(patient.hp > 1, id);
  else if (def.shootsEvery) assert.equal(bolts, fans[def.pattern].length, id);
  else assert.ok(wounds > 0, id);
  assert.ok(voices.has("foe." + id), id);
  system.clear();
  assert.equal(scene.children.length, 0);
}
console.log(
  "PASS 35 species, 20 arrivals, attack patterns, healing, sound and cleanup",
);

for (const type of ENEMY_ORDER) {
  const other = ENEMY_ORDER.find(id => roleOf(id) !== roleOf(type))!;
  const roster = [type, type, type, type, other, other].map((id, i) => ({ type: id, elite: i }));
  const first = roster[0];
  const original = [...roster];
  spreadRoles(roster);
  assert.ok(roleOf(type));
  assert.equal(roster[0], first);
  assert.equal(roster[2].type, other);
  assert.deepEqual(roster.map(row => row.elite), [0, 1, 4, 2, 3, 5]);
  assert.deepEqual(roster.sort((a,b) => a.elite - b.elite), original);
}
console.log("PASS encounter role spacing and original roster across all 35 opponents");
