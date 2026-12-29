import * as THREE from "three";
import { FOE_MOVE_SPEED_SCALE } from "./content";
import type { BossState } from "./sim";

const strip: THREE.BufferGeometry = new THREE.PlaneGeometry(1, 1)
  .rotateX(-Math.PI / 2)
  .translate(0, 0, 0.5);
const rim = new THREE.RingGeometry(0.98, 1, 72).rotateX(-Math.PI / 2);

// A single active boss owns the markers. They sit outside the animated
// body so neither hit squash nor a turning shoulder can bend the warning.
export class Tyrant {
  readonly floor = new THREE.Group();
  private readonly rays = Array.from(
    { length: 7 },
    () =>
      new THREE.Mesh(
        strip,
        new THREE.MeshBasicMaterial({
          color: 0xff784c,
          transparent: true,
          depthWrite: false,
        }),
      ),
  );
  constructor() {
    this.floor.name = "Boss warning";
    this.floor.visible = false;
    for (const ray of this.rays) {
      ray.renderOrder = 9;
      this.floor.add(ray);
    }
  }

  update(
    b: BossState,
    yaw: number,
    left: number,
    reduced: boolean,
    crown: THREE.Object3D,
  ) {
    const { state: s, stateT: t, brain, phase } = b;
    const telling = left > 0;
    let n = 0,
      spread = 0,
      width = 0.19,
      length = 16,
      charge = 0;
    const charger = brain === "charger",
      storm = brain === "storm",
      dancer = brain === "dancer";
    const slam = brain === "juggernaut" && s === 1;
    const spiral = (brain === "fortress" && s === 0) || (storm && s === 2);
    const second = storm && s === 1 && t >= 1.05 && t < 1.4;
    const dash =
      (charger && s === 2) ||
      (dancer && s === 1) ||
      (storm && s === 1 && (t < 0.5 || second));
    const moving =
      (charger && s === 3) ||
      (dancer && s === 2) ||
      (storm && s === 1 && !dash);
    if (dash || moving) yaw = Math.atan2(b.lockedDx, b.lockedDz);
    if (dash) {
      n = 1;
      width = 2 * (b.def.radius + 0.55);
      length =
        (charger
          ? (phase === 2 ? 28 : 24) * 0.55
          : dancer
            ? 22 * 0.5
            : 25 * 0.55) * FOE_MOVE_SPEED_SCALE;
      charge = charger
        ? t / 0.8
        : dancer
          ? t / 0.4
          : second
            ? (t - 1.05) / 0.35
            : t / 0.5;
    } else if (slam) {
      // Keep a steady outer limit. Trace the shock front from the boss
      // toward it as the slam winds up, with a second arc in phase two.
      n = reduced ? 1 : phase === 2 ? 3 : 2;
      width = length = 16.5;
      charge = t / 0.5;
    } else if (spiral && b.ringR > 0) {
      n = (storm ? 3 : 2) + (phase === 2 ? 1 : 0);
      spread = (Math.PI * 2 * (n - 1)) / n;
      yaw =
        b.angle +
        b.volleyT * (storm ? 2 : phase === 2 ? 2.1 : 1.6) +
        spread / 2;
      charge = Math.max(0, 1 - b.volleyT / 0.42);
    } else if (telling && (dancer || charger || storm)) {
      n = charger ? (phase === 2 ? 7 : 5) : dancer && phase === 1 ? 3 : 5;
      spread = ((charger ? 52 : dancer ? 34 : 46) * Math.PI) / 180;
      charge = Math.max(0, 1 - left / (charger ? 0.35 : dancer ? 0.38 : 0.3));
    }
    this.floor.visible = n > 0;
    this.floor.position.y = 0.13;
    for (let i = 0; i < this.rays.length; i++) {
      const ray = this.rays[i];
      ray.visible = i < n;
      if (!ray.visible) continue;
      ray.geometry = slam ? rim : strip;
      ray.rotation.y = yaw + (n > 1 ? (i / (n - 1) - 0.5) * spread : 0);
      if (slam && i > 0) {
        const radius = 1.5 + Math.min(1, charge) * (i === 1 ? 15 : 10);
        ray.scale.set(radius, 1, radius);
      } else ray.scale.set(width, 1, length);
      ray.material.opacity = (dash ? 0.2 : 0.49) + charge * 0.29;
    }
    const energy = moving ? 1 : charge;
    const radius =
      b.def.radius * 1.25 * (storm ? 1 - 0.44 * energy : 1 + 0.2 * energy);
    crown.scale.setScalar(radius);
    crown.position.y = b.def.radius * (1.86 + energy * (storm ? 0.98 : 0.34));
    // Return the pose clock while the warning is visible. The combat
    // state machine still owns the hit, dash direction and release.
    if (dash || slam) return Math.min(0.7, charge * 0.7);
    if (moving) return 0.78;
    if (spiral && b.ringR > 0) return charge;
    return undefined;
  }
}
