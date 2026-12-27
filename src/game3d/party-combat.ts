import * as THREE from "three";
import { Apprentice } from "./apprentice";
import { Stride } from "./stride";
import { ARENA_RADIUS, PLAYER_MARGIN } from "./arena-config";
import { SPELLS, type ElementId } from "./content";
import type { RiftEngine } from "./engine";
import type { SimContext } from "./sim";

export type PartyInput = {
  x: number;
  z: number;
  aimX: number;
  aimY: number;
  aiming: boolean;
  cast: boolean;
  slot: number;
  blink: boolean;
};
export const idleInput = (): PartyInput => ({
  x: 0,
  z: 0,
  aimX: 0.5,
  aimY: 0.5,
  aiming: false,
  cast: false,
  slot: 0,
  blink: false,
});
export const partyKits: Record<number, readonly ElementId[]> = {
  2: ["ice", "light", "sonic"],
  3: ["fire", "earth", "wind"],
  4: ["arcane", "nature", "void"],
};
export function validInput(v: unknown): v is PartyInput {
  if (!v || typeof v !== "object") return false;
  const i = v as PartyInput;
  return (
    [i.x, i.z].every((n) => Number.isFinite(n) && Math.abs(n) <= 1) &&
    [i.aimX, i.aimY].every((n) => Number.isFinite(n) && n >= 0 && n <= 1) &&
    Number.isInteger(i.slot) &&
    i.slot >= 0 &&
    i.slot < 3 &&
    [i.aiming, i.cast, i.blink].every((b) => typeof b === "boolean")
  );
}

interface Ally {
  seat: number;
  rig: Apprentice;
  ctx: SimContext;
  input: PartyInput;
  stride: Stride;
  received: number;
  cooldowns: number[];
  pose: number;
  castPulse: boolean;
}
export class PartyCombat {
  revision = 0;
  readonly allies = new Map<number, Ally>();
  constructor(private engine: RiftEngine) {
    engine.ctx.allies = [];
    engine.ctx.nearestParty = (x: number, z: number) => this.nearest(x, z);
  }
  add(seat: number, name: string) {
    if (!partyKits[seat] || this.allies.has(seat)) return;
    const e = this.engine;
    const rig = new Apprentice();
    rig.setClass(["", "", "cryomancer", "pyromancer", "voidweaver"][seat]);
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 48;
    const draw = canvas.getContext("2d")!;
    draw.fillStyle = "#21182fde";
    draw.fillRect(0, 0, 256, 48);
    draw.fillStyle = ["", "", "#8de8ff", "#ffb875", "#d2a5ff"][seat];
    draw.font = "bold 28px sans-serif";
    draw.textAlign = "center";
    draw.fillText("P" + seat + " · " + name, 128, 34, 242);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const badge = new THREE.Sprite(
      new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false }),
    );
    badge.position.y = 3.65;
    badge.scale.set(3.15, 0.59, 1);
    rig.mesh.add(badge);
    const ctx: SimContext = Object.create(e.ctx);
    ctx.player = {
      ...e.player,
      x: e.player.x + (seat - 3) * 2,
      z: e.player.z + 2,
      aether: 100,
      aetherMax: 100,
      blinkCd: 0,
    };
    e.obstaclePushout(ctx.player, 0.55);
    rig.mesh.position.set(ctx.player.x, 0, ctx.player.z);
    this.allies.set(seat, {
      seat,
      ctx,
      rig,
      input: idleInput(),
      stride: new Stride(),
      received: 0,
      cooldowns: [0, 0, 0],
      pose: 0,
      castPulse: false,
    });
    e.ctx.allies?.push(ctx);
    e.scene.add(rig.mesh);
  }
  remove(seat: number) {
    const a = this.allies.get(seat);
    if (!a) return;
    a.rig.mesh.removeFromParent();
    a.rig.mesh.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        obj.material.dispose();
      } else if (obj instanceof THREE.Sprite) {
        obj.material.map?.dispose();
        obj.material.dispose();
      }
    });
    this.allies.delete(seat);
    this.engine.ctx.allies = this.engine.ctx.allies?.filter(
      (ctx: SimContext) => ctx !== a.ctx,
    );
  }
  clear() {
    for (const seat of this.allies.keys()) this.remove(seat);
    delete this.engine.ctx.allies;
    delete this.engine.ctx.nearestParty;
  }
  suspend() {
    this.revision++;
    for (const a of this.allies.values()) {
      a.input = idleInput();
      a.castPulse = false;
      a.stride.stop();
    }
  }
  receive(seat: number, input: PartyInput, revision = this.revision) {
    if (revision !== this.revision) return;
    if (this.engine.phase !== "playing" || this.engine.countdownT > 0) return;
    const a = this.allies.get(seat);
    if (!a || !validInput(input)) return;
    if (input.cast && !a.input.cast) a.castPulse = true;
    a.input = { ...input, blink: input.blink || a.input.blink };
    a.received = performance.now();
  }
  reset() {
    const host = this.engine.player;
    for (const a of this.allies.values()) {
      Object.assign(a.ctx.player, host, {
        x: host.x + (a.seat - 3) * 2,
        z: host.z + 2,
        aether: 100,
        aetherMax: 100,
      });
      a.cooldowns.fill(0);
      a.pose = 0;
      a.input = idleInput();
      a.castPulse = false;
    }
  }
  nearest(x: number, z: number) {
    const e = this.engine;
    let best: SimContext = e.ctx;
    let distance = (e.player.x - x) ** 2 + (e.player.z - z) ** 2;
    for (const a of this.allies.values()) {
      const p = a.ctx.player,
        d = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (d < distance) {
        distance = d;
        best = a.ctx;
      }
    }
    return best;
  }
  step(dt: number) {
    const e = this.engine,
      host = e.player;
    if (host.dead) return;
    for (const a of this.allies.values()) {
      const p = a.ctx.player,
        i = a.input;
      p.hp = host.hp;
      p.iframe = host.iframe;
      if (performance.now() - a.received > 450) {
        i.x = i.z = 0;
        i.cast = i.blink = a.castPulse = false;
      }
      a.stride.steer(i.x, i.z, dt);
      p.x += a.stride.x * host.speed * dt;
      p.z += a.stride.z * host.speed * dt;
      p.dmgMult = host.dmgMult;
      p.aether = Math.min(p.aetherMax, p.aether + dt * 10);
      p.blinkCd = Math.max(0, p.blinkCd - dt);
      if (i.aiming) {
        const point = e.screenToGround(
          i.aimX * e.canvas.clientWidth,
          i.aimY * e.canvas.clientHeight,
        );
        p.aimX = point.x;
        p.aimZ = point.z;
      } else {
        let nearest = Infinity;
        p.aimX = p.x + i.x;
        p.aimZ = p.z + (i.z || 1);
        for (const enemy of e.enemies.enemies) {
          const d = Math.hypot(enemy.x - p.x, enemy.z - p.z);
          if (!enemy.dead && d < nearest) {
            nearest = d;
            p.aimX = enemy.x;
            p.aimZ = enemy.z;
          }
        }
      }
      if (i.blink && p.blinkCd === 0) {
        const land = e.partyBlink(p, i.x, i.z);
        if (land) {
          e.vfx.spellAccent("blink", p.x, p.z, 2);
          p.x = land.x;
          p.z = land.z;
          a.stride.stop();
          p.blinkCd = 3;
          e.vfx.spellAccent("blink", p.x, p.z, 3);
        }
      }
      i.blink = false;
      const reach = Math.min(9, Math.max(4, e.camera.aspect * 7));
      const dist = Math.hypot(p.x - host.x, p.z - host.z);
      if (dist > reach) {
        p.x = host.x + ((p.x - host.x) * reach) / dist;
        p.z = host.z + ((p.z - host.z) * reach) / dist;
      }
      const radius = Math.hypot(p.x, p.z);
      if (radius > ARENA_RADIUS - PLAYER_MARGIN) {
        p.x *= (ARENA_RADIUS - PLAYER_MARGIN) / radius;
        p.z *= (ARENA_RADIUS - PLAYER_MARGIN) / radius;
      }
      e.obstaclePushout(p, 0.55);
      for (let n = 0; n < 3; n++)
        a.cooldowns[n] = Math.max(0, a.cooldowns[n] - dt);
      a.pose -= dt;
      const el = partyKits[a.seat][i.slot],
        spell = SPELLS[el];
      if (
        (i.cast || a.castPulse) &&
        !a.cooldowns[i.slot] &&
        p.aether >= spell.manaCost
      ) {
        e.spells.cast(el, a.ctx);
        p.aether -= spell.manaCost;
        a.cooldowns[i.slot] = spell.cooldown * host.cdMult;
        a.rig.cast(el);
        a.pose = 0.36;
      }
      a.castPulse = false;
      if (a.pose <= 0) a.rig.state = i.x || i.z ? "walk" : "idle";
      a.rig.mesh.position.set(p.x, 0, p.z);
      a.rig.update(dt, Math.atan2(p.aimX - p.x, p.aimZ - p.z), !!(i.x || i.z));
    }
  }
}
