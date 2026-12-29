import { ENEMY_DEFS, type EnemyBrain, type EnemyType } from "./content";
import type { BossState } from "./sim";

const roles: Record<EnemyBrain, string> = {
  chaser: "Pursuit", fast: "Pursuit", flyer: "Pursuit",
  orbit: "Crossfire", ranged: "Crossfire",
  charger: "Burst", bomber: "Burst", healer: "Support", tank: "Blocker",
};

export function roleOf(type: EnemyType) {
  const foe = ENEMY_DEFS[type];
  return foe.shootsEvery && foe.brain === "flyer" ? roles.ranged : roles[foe.brain];
}

// Keep the first encounter, roster, affixes and RNG stream. Break up runs of
// three similar threats by moving the next different role forward, stably.
export function spreadRoles<T extends { type: EnemyType }>(queue: T[]) {
  for (let i = 2; i < queue.length; i++) {
    const role = roleOf(queue[i].type);
    if (roleOf(queue[i-1].type) !== role || roleOf(queue[i-2].type) !== role) continue;
    let j = i+1;
    while (j < queue.length && roleOf(queue[j].type) === role) j++;
    if (j === queue.length) break;
    const [next] = queue.splice(j, 1);
    queue.splice(i, 0, next);
  }
}

// Use the simulation's attack state for the HUD. Never count down on a
// second clock that can drift during slow motion, pause or reduced effects.
export function bossCue(b: BossState): string {
  const fan = "Fan · move sideways";
  const dash = "Dash · leave the lane";
  const spiral = "Spiral · follow the gap";
  switch (b.brain) {
    case "charger":
      if (b.state === 1) return fan;
      if (b.state === 2 || b.state === 3) return dash;
      if (b.state === 4) return "Recovering · strike now";
      break;
    case "juggernaut":
      if (b.state === 1) return b.phase === 2 ? "Double slam · back away" : "Slam · back away";
      break;
    case "dancer":
      if (b.state === 1 || b.state === 2) return "Lunge · sidestep";
      if (b.flag) return fan;
      break;
    case "fortress":
      if (b.state === 1) return "Teleport · keep moving";
      if (b.ringR > 0) return spiral;
      break;
    case "storm":
      if (b.state === 0 && !b.flag) return fan;
      if (b.state === 1) return "Double dash · sidestep";
      if (b.state === 2) return spiral;
      if (b.state === 3) return "Rift · leave the circle";
  }
  return "";
}
