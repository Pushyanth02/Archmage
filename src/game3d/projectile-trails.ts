import * as THREE from "three";
import type { Projectile } from "./sim";

const STEPS = 7;
interface Trail {
  points: Float32Array;
  length: number;
  elapsed: number;
}

/** Keep the actual flight history, so a turning seeker or descending pod leaves a curved ribbon. */
export class ProjectileTrails {
  private readonly history = new WeakMap<THREE.Object3D, Trail>();
  private readonly geometry = new THREE.BufferGeometry();
  private readonly color = new THREE.Color();
  private readonly position: THREE.BufferAttribute;
  private readonly rgba: THREE.BufferAttribute;
  private readonly mesh: THREE.Mesh;
  constructor(scene: THREE.Scene, capacity: number) {
    const vertices = capacity * STEPS * 6;
    this.position = new THREE.BufferAttribute(
      new Float32Array(vertices * 3),
      3,
    ).setUsage(THREE.DynamicDrawUsage);
    this.rgba = new THREE.BufferAttribute(
      new Float32Array(vertices * 4),
      4,
    ).setUsage(THREE.DynamicDrawUsage);
    this.geometry.setAttribute("position", this.position);
    this.geometry.setAttribute("color", this.rgba);
    this.geometry.setDrawRange(0, 0);
    this.mesh = new THREE.Mesh(
      this.geometry,
      new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
    scene.add(this.mesh);
  }
  reset(mesh: THREE.Object3D) {
    const trail = this.history.get(mesh);
    if (trail) {
      trail.length = 0;
      trail.elapsed = 0;
    }
  }
  update(shots: Projectile[], dt: number) {
    let v = 0;
    for (const shot of shots) {
      let h = this.history.get(shot.mesh);
      if (!h) {
        h = { points: new Float32Array(STEPS * 3), length: 0, elapsed: 0 };
        this.history.set(shot.mesh, h);
      }
      h.elapsed += dt;
      const points = h.points;
      this.color.setHex(shot.color);
      let x = shot.x,
        y = shot.y,
        z = shot.z;
      for (let i = 0; i < h.length; i++) {
        const j = i * 3,
          bx = points[j],
          by = points[j + 1],
          bz = points[j + 2];
        const dx = bx - x,
          dz = bz - z,
          dist = Math.hypot(dx, dz);
        if (dist > 0.0001) {
          const w = Math.min(0.32, shot.radius * 0.65);
          const sx = (dz / dist) * w,
            sz = (-dx / dist) * w;
          for (const corner of QUAD) {
            const end = corner > 1;
            const side = corner % 2 === 0 ? 1 : -1;
            const taper = 1 - (i + Number(end)) / STEPS;
            this.position.setXYZ(
              v,
              (end ? bx : x) + side * sx * taper,
              end ? by : y,
              (end ? bz : z) + side * sz * taper,
            );
            this.rgba.setXYZW(
              v++,
              this.color.r,
              this.color.g,
              this.color.b,
              0.68 * taper,
            );
          }
        }
        x = bx;
        y = by;
        z = bz;
      }
      if (h.elapsed >= 0.027 || h.length === 0) {
        points.copyWithin(3, 0, points.length - 3);
        points[0] = shot.x;
        points[1] = shot.y;
        points[2] = shot.z;
        h.length = Math.min(STEPS, h.length + 1);
        h.elapsed = 0;
      }
    }
    this.geometry.setDrawRange(0, v);
    for (const attribute of [this.position, this.rgba]) {
      attribute.clearUpdateRanges();
      if (v) {
        attribute.addUpdateRange(0, v * attribute.itemSize);
        attribute.needsUpdate = true;
      }
    }
  }
  dispose() {
    this.mesh.removeFromParent();
    this.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}
const QUAD = [0, 1, 2, 2, 1, 3];
