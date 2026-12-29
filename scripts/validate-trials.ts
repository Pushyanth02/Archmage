import { roleOf } from "../src/game3d/encounters";
import { catalog } from "../src/game3d/trial-language";
import assert from "node:assert/strict";
import { RiftEngine } from "../src/game3d/engine";
import { BOSS_DEFS, SPELLS, STARTER_SPELLS } from "../src/game3d/content";
import {
  practiceTarget,
  allowedElements,
  readPack,
  trialDefaults,
  weeklySeed,
  scoreKey,
  prefs,
  mapKey,
  recordBest,
  records,
  slotStats,
  loadPrefs,
} from "../src/game3d/trials";
const monday = "v2-week-2025-12-29";
assert.equal(weeklySeed(new Date("2026-01-04T23:59:59Z")), monday);
assert.equal(
  weeklySeed(new Date("2026-01-05T00:00:00Z")),
  "v2-week-2026-01-05",
);
assert.equal(scoreKey("standard", monday), monday);
assert.equal(scoreKey("glass", monday), "glass");
const pack = { version: 1, health: 0.5, speed: 1, damage: 2 };
assert.deepEqual(readPack(JSON.stringify(pack)), pack);
for (const obj of [
  { ...pack, speed: 0 },
  { ...pack, version: 2 },
  { ...pack, damage: 2.01 },
  { ...pack, script: "run" },
  { ...pack, health: "1" },
  null,
  [],
]) {
  assert.throws(() => readPack(JSON.stringify(obj)));
}
assert.throws(() => readPack(" ".repeat(2048) + JSON.stringify(pack)));
const data = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", {
  value: {
    getItem: (k: string) => data.get(k),
    setItem: (k: string, v: string) => data.set(k, v),
  },
  configurable: true,
});
recordBest(0, "training", 800);
recordBest(0, "custom", 400);
recordBest(0, monday, 70);
recordBest(0, monday, 30);
assert.deepEqual(records(0), { [monday]: 70 });
assert.deepEqual(records(1), {});
data.set(
  "archmage.controls.v1",
  JSON.stringify({ deadzone: 5, keys: { ...prefs.keys, w: "m" } }),
);
assert.equal(loadPrefs().deadzone, 0.5);
assert.equal(loadPrefs().keys.w, "w");
const remap = { ...prefs, keys: { ...prefs.keys, " ": "x" } };
assert.equal(mapKey("x", remap), " ");
assert.equal(mapKey(" ", remap), "");
const [a, b] = STARTER_SPELLS;
assert.equal(allowedElements([], "training").length, 13);
assert.equal(allowedElements([], "standard").length, 3);
const merged = slotStats({ merged: [a, b] });
assert.equal(merged.mana, (SPELLS[a].manaCost + SPELLS[b].manaCost) * 0.72);
assert.equal(merged.cd, Math.max(SPELLS[a].cooldown, SPELLS[b].cooldown) * 0.8);
const game = Object.assign(Object.create(RiftEngine.prototype), {
  phase: "paused",
  trial: trialDefaults(),
  equipped: [a, b, null],
  selected: 0,
  cooldowns: [0.3, 0.1, 0],
  cooldownDurations: [0.7, 0.5, 0],
  updateStaffColor() {},
  pushHud() {},
  input: {},
  preferences: { ...prefs, toggle: true },
  heldRewards: { power: 1, haste: 1 },
  ctx: {},
  currentActId: 1,
});
game.swapSlots(0, 1);
assert.equal(game.selected, 1);
assert.equal(game.cooldowns[1], 0.3);
assert.equal(game.cooldownDurations[1], 0.7);
for (const surge of [0, 1]) {
  const fired: string[] = [];
  const caster = Object.assign(Object.create(RiftEngine.prototype), {
    player: { aether: 100, surgeActive: surge, cdMult: .9 },
    opts: { settings: { aimAssist: false } },
    cooldowns: [0,0,0], cooldownDurations: [0,0,0], equipped: [{merged: [a,b]}],
    selected: 0, pendingCasts: [], evolved: {}, executeCast(el: string) { fired.push(el); },
  });
  caster.tryCast();
  caster.tryCast();
  assert.deepEqual(fired, [a]);
  assert.deepEqual(caster.pendingCasts, [{element: b, t: .14}]);
  assert.equal(caster.player.aether, 100 - (surge ? 0 : merged.mana));
  assert.equal(caster.cooldowns[0], merged.cd * .9 * (surge ? .55 : 1));
  assert.equal(caster.cooldownDurations[0], caster.cooldowns[0]);
}
game.chooseLink("ember");
assert.equal(game.activeLink, "ember");
game.chooseLink("oak");
assert.equal(game.activeLink, "ember");
game.phase = "playing";
game.pressCast();
assert.equal(game.castLocked, true);
game.pressCast();
assert.equal(game.castLocked, false);
game.trial.mode = "resonance";
const enemy = { hp: 30 };
game.damageEnemy(enemy, 100, { isSpell: true });
assert.equal(enemy.hp, 30);
game.trial.mode = "training";
game.trial.target = "juggernaut";
game.time = 0;
game.timeline = [];
game.startWave(1);
assert.equal(game.waveQueue[0].type, "juggernaut");
game.rng = { next: () => 0 };
game.player = { x: 44, z: 0 };
game.obstacles = [{ x: 44, z: 9.5, r: 2 }];
const target = game.spawnPosition();
assert.ok(Math.hypot(target.x, target.z) < 49);
assert.ok(Math.abs(Math.hypot(target.x - 44, target.z) - 9.5) < 1e-5);
assert.ok(game.obstacleClear(target.x, target.z, 1));
game.trial.mode = "rush";
game.trial.bosses = BOSS_DEFS.map((b) => b.id);
game.spawnPosition = () => null;
for (const [i, boss] of BOSS_DEFS.entries()) {
  game.startWave(i + 1);
  assert.equal(game.pendingBoss.def.id, boss.id);
}
console.log(
  "PASS loadout, weekly rollover, score isolation, controls, data packs, synergies, resonance, training and all rush bosses",
);

// Drive the production run initializer with only rendering and audio stubbed.
const seen: string[] = [];
const denied: string[] = [];
const run = Object.assign(Object.create(RiftEngine.prototype), {
  runGeneration: 0,
  phase: "menu",
  cameraFocus: { set() {} },
  cameraLead: { set() {} },
  clearDeathTimer() {},
  governor: { arm() {} },
  resetPlayerAnim() {},
  enemies: {
    clear() {},
    nearest() {
      return null;
    },
  },
  spells: { clear() {} },
  pickups: [],
  ctx: {},
  arena: {},
  buildArenaForAct() {},
  setPhase(phase: string) {
    this.phase = phase;
  },
  updateStaffColor() {},
  acquireWakeLock() {},
  opts: {
    callbacks: { onSpellSeen: (id: string) => seen.push(id), onBanner() {} },
    sfx: { musicCombat() {}, play: (key: string) => denied.push(key) },
  },
  input: { select: -1, cycle: 0, moveX: 0, moveZ: 0, aimX: 10, aimZ: 0 },
  preferences: prefs,
  castBuffer: 0,
  blinkBuffer: 0,
});
const begin = (mode: string) =>
  run.startRun("v2-rune-1000", {
    trial: { ...trialDefaults(), mode, pack },
    mercyDeaths: 0,
    mercyTier: 0,
    bonuses: { hpMult: 1, aetherMult: 1, speedMult: 1, dmgMult: 1 },
  });
begin("glass");
assert.equal(run.player.hp, 50);
assert.equal(run.player.dmgMult, 2);
begin("custom");
assert.equal(run.player.hp, 50);
assert.equal(run.player.speed, 7.4);
assert.equal(run.player.dmgMult, 2);
begin("single");
assert.deepEqual(run.equipped, [a, null, null]);
run.input.volleyHeld = true;
run.processInput(1 / 60);
assert.equal(run.player.aether, 100);
run.input.volleyHeld = false;
begin("grounded");
run.input.blink = true;
run.processInput(1 / 60);
assert.equal(run.player.x, 0);
assert.equal(run.player.blinkCd, 0);
assert.ok(denied.includes("deny"));
assert.deepEqual(seen, []);
begin("standard");
assert.equal(run.player.hp, 100);
assert.equal(run.player.dmgMult, 1);
assert.deepEqual(seen, STARTER_SPELLS);
console.log(
  "PASS challenge setup, blocked inputs, discovery isolation and Adventure reset",
);


assert.equal(practiceTarget("vorrac", [], [], ["vorrac"]), null);
assert.equal(practiceTarget("vorrac", ["vorrac"], [], ["vorrac"]), "vorrac");
assert.equal(practiceTarget("goblin", [], ["goblin"], []), "goblin");
assert.equal(practiceTarget("unknown", ["unknown"], [], []), null);

for (const key of [null, "modes", "descriptions", "controls"] as const) {
  const en = key ? catalog.en[key] : catalog.en;
  const es = key ? catalog.es[key] : catalog.es;
  assert.deepEqual(Object.keys(es).sort(), Object.keys(en).sort());
  assert.ok(Object.values(es).every(value => typeof value !== "string" || value.trim()));
}

// Run the production input and spell paths with deterministic frame slices.
// A press released between frames should survive a short cooldown, only once.
const fired: string[] = [];
let resonances = 0;
run.pushHud = () => {};
run.opts.settings = { aimAssist: false };
run.spells.cast = (id: string) => fired.push(id);
run.spells.triggerResonance = () => { resonances++; };
for (const hz of [30, 60, 120]) {
  const dt = 1 / hz;
  begin("standard");
  run.phase = "playing";
  fired.length = 0;
  run.equipped[0] = { merged: [a,b] };
  run.cooldowns[0] = 0.1;
  run.pressCast();
  run.input.castHeld = false;
  assert.equal(run.castBuffer, 0.13);
  for (let frame = 0; frame < hz / 3; frame++) {
    if (frame === Math.floor(0.08 * hz)) run.cooldowns[0] = 0;
    run.processInput(dt);
  }
  assert.deepEqual(fired, [a, b]);
  assert.equal(run.pendingCasts.length, 0);
  assert.equal(run.player.aether, 100 - merged.mana);
  assert.equal(run.cooldownDurations[0], merged.cd * run.player.cdMult);
  assert.ok(run.cooldowns[0] > 0 && run.cooldowns[0] < run.cooldownDurations[0]);
  run.cooldowns[0] = 1;
  run.pressCast();
  run.input.castHeld = false;
  run.input.blink = true;
  run.player.blinkCd = 1;
  run.processInput(dt);
  assert.ok(Math.abs(run.blinkBuffer + dt - 0.14) < 1e-9);
  for (let frame = 1; frame < Math.ceil(0.15 * hz); frame++) run.processInput(dt);
  run.cooldowns[0] = 0;
  run.player.blinkCd = 0;
  run.processInput(dt);
  assert.deepEqual(fired, [a, b]);
  assert.equal(run.player.x, 0);
  assert.equal(run.player.blinkCd, 0);
  run.player.surgeActive = 1;
  run.tryCast();
  assert.equal(run.player.aether, 100 - merged.mana);
  assert.equal(run.cooldownDurations[0], merged.cd * run.player.cdMult * 0.55);
  run.phase = "paused";
  run.swapSlots(0, 1);
  assert.equal(run.cooldowns[1], run.cooldownDurations[1]);
  assert.equal(run.cooldownDurations[0], 0);
}
for (const delay of [1.499, 1.5, 1.501]) {
  resonances = 0;
  run.lastCast = null;
  run.time = 0;
  run.executeCast(a);
  run.time = delay;
  run.executeCast(b);
  assert.equal(resonances, delay <= 1.5 ? 1 : 0);
}
console.log("PASS tap buffering, expired blink, merged costs, Surge and swap at 30/60/120 Hz and resonance boundary");

// Hold the seeded roster RNG constant and change only the scheduling flag.
// Exercise the real wave director, including all five boss add waves.
type Arrival = { type: Parameters<typeof roleOf>[0]; elite: string | null };
run.opts.callbacks.onBossSeen = () => {};
run.spawnPosition = () => null;
function schedule(extended: boolean, guests: number) {
  run.party = undefined;
  begin("standard");
  run.mercyF = 0;
  if (extended) run.runSeed = "v3-rune-1000";
  if (guests) run.party = { allies: { size: guests } };
  return Array.from({ length: 50 }, (_, index) => {
    run.startWave(index + 1);
    return run.waveQueue as Arrival[];
  });
}
const signature = (wave: Arrival[]) => wave.map(foe => JSON.stringify(foe)).sort();
let adjusted = 0;
for (const guests of [0, 3]) {
  const baseline = schedule(false, guests);
  const revised = schedule(true, guests);
  assert.deepEqual(schedule(true, guests), revised);
  revised.forEach((wave, n) => {
    assert.deepEqual(wave[0], baseline[n][0]);
    assert.deepEqual(signature(wave), signature(baseline[n]));
    if (JSON.stringify(wave) !== JSON.stringify(baseline[n])) adjusted++;
    const roles = wave.map(foe => roleOf(foe.type));
    for (let i = 2; i < roles.length; i++) {
      if (roles[i] === roles[i-1] && roles[i] === roles[i-2])
        assert.ok(roles.slice(i).every(role => role === roles[i]));
    }
  });
}
assert.ok(adjusted > 0);
console.log("PASS 100 solo and four-player wave schedules with identical enemy and elite counts");
