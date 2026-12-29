import assert from "node:assert/strict";
import { ACTS, BOSS_DEFS, hashSeed, layoutForAct, mulberry32, routeForAct, terrainForAct } from "../src/game3d/content";
import { ARENA_RADIUS, PLAYER_MARGIN } from "../src/game3d/arena-config";
import { buildArena } from "../src/game3d/arena";
import { safeSpawnSweep, planBlinkLanding } from "../src/game3d/engine";
import { routeNames, type RoutePlan } from "../src/game3d/routes";

const bossRadius = Math.max(...BOSS_DEFS.map(b => b.radius));
const width = 2 * ARENA_RADIUS + 1;
const index = (x: number, z: number) => (Math.round(z) + ARENA_RADIUS) * width + Math.round(x) + ARENA_RADIUS;

// Independent of the route graph. Rasterize the actual collision circles
// and flood only orthogonal neighbors so a diagonal cannot cut a corner.
function reachable(plan: RoutePlan, radius: number) {
  const grid = new Uint8Array(width * width);
  const queue = new Int32Array(grid.length);
  const limit = Math.floor(ARENA_RADIUS - radius);
  for (let z = -limit; z <= limit; z++) {
    for (let x = -limit; x <= limit; x++) {
      if (x*x + z*z > (ARENA_RADIUS - radius) ** 2) continue;
      if (plan.obstacles.every(o => (x-o.x)**2 + (z-o.z)**2 >= (o.r + radius)**2)) {
        grid[index(x, z)] = 1;
      }
    }
  }
  const steps = [-1, 1, -width, width];
  let end = 1;
  queue[0] = index(0, 0);
  assert.equal(grid[queue[0]], 1);
  grid[queue[0]] = 2;
  for (let i = 0; i < end; i++) {
    for (const offset of steps) {
      const next = queue[i] + offset;
      if (grid[next] !== 1) continue;
      grid[next] = 2;
      queue[end++] = next;
    }
  }
  assert.ok(!grid.includes(1), "isolated walkable region");
  return grid;
}

function generate(seed: string, act: number, quality: number) {
  const terrain = terrainForAct(seed, act);
  const rng = mulberry32(hashSeed(`${seed}:act${act}`));
  const arena = buildArena(ACTS[act - 1], rng, {
    quality, terrain, layout: layoutForAct(seed, act, terrain), route: routeForAct(seed, act), extendedRoutes: seed.startsWith("v3-"),
  });
  assert.equal(!!arena.group.getObjectByName("Route paving"), !!arena.routes);
  if (arena.routes) assert.equal(arena.obstacles, arena.routes.obstacles);
  arena.dispose();
  return arena;
}

const classic = generate("rune-1234", 1, 1);
assert.equal(classic.routes, undefined);
assert.deepEqual(classic.obstacles.map(o => [o.x, o.z, o.r].map(n => +n.toFixed(3))), [
  [24.859, -20.736, 1.488], [-1.054, 27.918, 1.823], [-24.048, -18.819, 1.294],
  [-13, -6, 1.45], [13, 5, 1.45], [12, -8, 1.45], [-12, 7, 1.45],
]);

for (const [version, size] of [["v2", 100], ["v3", 1000]] as const) {
  const counts = { causeway: 0, courts: 0, grove: 0 };
  for (let n = 0; n < size; n++) {
    const seed = version + "-rune-" + (1000 + n);
    assert.equal(new Set([1, 2, 3].map(a => routeForAct(seed, a))).size, 3);
    for (let act = 1; act <= 3; act++) {
      const plan = generate(seed, act, 1).routes!;
      const label = `${seed} act ${act} · ${routeNames[plan.kind]}`;
      counts[plan.kind]++;
      if (n < 100) assert.deepEqual(generate(seed, act, 0.5).routes, plan, label);
      const lengths = version === "v2" ? { causeway: 4, courts: 5, grove: 6 } : { causeway: 6, courts: 9, grove: 8 };
      assert.equal(plan.paths.length, lengths[plan.kind], label);
      assert.ok(plan.obstacles.length >= 6 && plan.obstacles.length <= 9, label);
      const player = reachable(plan, PLAYER_MARGIN);
      const boss = reachable(plan, bossRadius);
      const clear = (x: number, z: number, radius: number) =>
        plan.obstacles.every(o => Math.hypot(x - o.x, z - o.z) >= radius + o.r - 1e-6);
      for (const path of plan.paths) {
        for (let i = 1; i < path.length; i++) {
          const a = path[i - 1], b = path[i];
          for (let j = 0; j <= 64; j++) {
            const x = a.x + (b.x-a.x)*j/64, z = a.z + (b.z-a.z)*j/64;
            assert.ok(clear(x, z, bossRadius + 0.5), label);
            assert.equal(player[index(x, z)], 2, label);
          }
        }
      }
      const rng = mulberry32(hashSeed(label));
      for (const large of [false, true]) {
        const radius = large ? bossRadius + 0.15 : 1;
        const spawn = safeSpawnSweep(0, 0, large, (x: number, z: number) => clear(x, z, radius), rng.next);
        assert.ok(spawn, label);
        assert.ok(clear(spawn.x, spawn.z, radius), label);
        // Rounding a safe fractional spawn can put its nearest grid cell inside
        // a ruin. Require a collision-free segment to a reachable cell.
        const grid = large ? boss : player;
        const connected = [Math.floor(spawn.x), Math.ceil(spawn.x)].some(x =>
          [Math.floor(spawn.z), Math.ceil(spawn.z)].some(z => {
            if (grid[index(x, z)] !== 2) return false;
            const dx = x - spawn.x, dz = z - spawn.z;
            return plan.obstacles.every(o => {
              const u = ((o.x - spawn.x) * dx + (o.z - spawn.z) * dz) / (dx*dx + dz*dz || 1);
              const t = Math.min(1, Math.max(0, u));
              return Math.hypot(spawn.x + dx*t - o.x, spawn.z + dz*t - o.z) >= o.r + (large ? bossRadius : PLAYER_MARGIN);
            });
          }));
        assert.ok(connected, label);
      }
      for (const ob of plan.obstacles) {
        const d = Math.hypot(ob.x, ob.z);
        assert.ok(d - ob.r >= 9, label);
        // Aim into the obstacle from inside blink range to force a fallback.
        const scale = 1 - 6 / d;
        assert.ok(clear(ob.x * scale, ob.z * scale, PLAYER_MARGIN), label);
        const landing = planBlinkLanding(ob.x * scale, ob.z * scale, ob.x, ob.z, 0, 0, plan.obstacles, ARENA_RADIUS);
        assert.ok(landing && clear(landing.x, landing.z, 0.55), label);
      }
    }
  }
  assert.deepEqual(counts, { causeway: size, courts: size, grove: size });
  console.log("PASS connected maps, spawns, blinks and boss clearance", version, counts);
}
