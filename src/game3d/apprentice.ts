import * as THREE from "three";
import type { AssetSystem } from "./assets";
import { gestures } from "./casting";
import type { ElementId } from "./content";
import { ModelActor } from "./mage-rig";
import { V31Sprite, v31Sheet, MAGE_DEFAULT } from "./v31sheets";

type Pose = "idle" | "walk" | "attack" | "hurt" | "death" | "blink";
const colors: Record<string, number> = {
  pyromancer: 0xffad83,
  cryomancer: 0x9fe9ff,
  voidweaver: 0xd8aaff,
  chronomancer: 0xffdd9a,
  aethermancer: 0x92ffde,
};

export class Apprentice {
  readonly mesh = new THREE.Group();
  state: Pose = "idle";
  private actor: ModelActor | null = null;
  private fallback?: V31Sprite;
  private tint = 0xffffff;
  private last: Pose = "idle";
  private yaw = 0;
  constructor(private assets: AssetSystem) {
    this.attach();
  }
  setClass(name: string) {
    this.tint = colors[name] ?? 0xffffff;
    this.actor?.tint(this.tint);
  }
  private attach() {
    if (this.actor) return;
    this.actor = ModelActor.load(this.assets, "mage", 2.85);
    if (this.actor) {
      this.fallback?.mesh.removeFromParent();
      this.fallback?.dispose();
      this.fallback = undefined;
      this.actor.tint(this.tint);
      this.mesh.add(this.actor.mesh);
    } else if (!this.fallback) {
      const sheet = v31Sheet(MAGE_DEFAULT);
      if (!sheet) return;
      this.fallback = new V31Sprite(sheet, { bodyHeight: 2.85 });
      this.fallback.mesh.rotation.x = -0.78;
      this.mesh.add(this.fallback.mesh);
    }
  }
  cast(element: ElementId) {
    this.state = "attack";
    this.actor?.attack(gestures[element], 0.36);
  }
  update(dt: number, yaw: number, pace: number) {
    if (!this.actor && (!this.fallback || this.assets.models.has("mage")))
      this.attach();
    const delta = yaw - this.yaw;
    this.yaw +=
      Math.atan2(Math.sin(delta), Math.cos(delta)) * -Math.expm1(-15 * dt);
    const actor = this.actor;
    if (actor) {
      actor.mesh.rotation.y = this.yaw;
      if (this.state === "hurt") actor.hurt();
      else if (this.state === "death") {
        if (this.last !== "death") actor.die(0.7);
      } else if (this.state !== "attack") actor.travel(pace);
      actor.update(dt);
    } else if (this.fallback) {
      this.fallback.state = this.state === "attack" ? "cast" : this.state;
      this.fallback.setMotion(Math.sin(yaw), Math.cos(yaw));
      this.fallback.update(dt);
    }
    this.last = this.state;
  }
  dispose() {
    this.actor?.dispose();
    this.fallback?.mesh.removeFromParent();
    this.fallback?.dispose();
  }
}
