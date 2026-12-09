import * as THREE from "three";
import { elementColor, type ElementId } from "./content";

type Motion =
  | "eruption"
  | "implosion"
  | "front"
  | "spiral"
  | "scatter"
  | "column";
interface Pattern {
  shape: "shard" | "rock" | "ring" | "wisp";
  motion: Motion;
  count: number;
  life: number;
}
const PATTERNS: Record<string, Pattern> = {
  fire: { shape: "rock", motion: "eruption", count: 16, life: 0.48 },
  ice: { shape: "shard", motion: "eruption", count: 9, life: 0.58 },
  lightning: { shape: "shard", motion: "scatter", count: 12, life: 0.22 },
  earth: { shape: "rock", motion: "eruption", count: 10, life: 0.57 },
  shadow: { shape: "wisp", motion: "spiral", count: 13, life: 0.48 },
  light: { shape: "shard", motion: "column", count: 6, life: 0.35 },
  time: { shape: "shard", motion: "front", count: 12, life: 0.8 },
  void: { shape: "rock", motion: "implosion", count: 16, life: 0.83 },
  arcane: { shape: "shard", motion: "spiral", count: 8, life: 0.38 },
  blood: { shape: "shard", motion: "scatter", count: 10, life: 0.39 },
  nature: { shape: "rock", motion: "spiral", count: 18, life: 0.77 },
  wind: { shape: "wisp", motion: "front", count: 5, life: 0.47 },
  sonic: { shape: "ring", motion: "front", count: 3, life: 0.56 },
  blink: { shape: "wisp", motion: "spiral", count: 7, life: 0.32 },
  surge: { shape: "ring", motion: "column", count: 4, life: 0.6 },
  thermal: { shape: "shard", motion: "eruption", count: 17, life: 0.6 },
};
const utilityColors: Record<string, number> = {
  blink: 0x70dcff,
  surge: 0xffc352,
  thermal: 0x85dfff,
};

/** One instanced draw per active burst, with all fragments animated in world space. */
export class SpellArt {
  private readonly geometries = {
    rock: new THREE.IcosahedronGeometry(1, 0),
    shard: new THREE.OctahedronGeometry(1),
    ring: new THREE.TorusGeometry(1, 0.035, 5, 48).rotateX(-Math.PI / 2),
    wisp: new THREE.TorusGeometry(1, 0.065, 5, 18, Math.PI * 0.8).rotateX(
      -Math.PI / 2,
    ),
  };
  private readonly transform = new THREE.Object3D();
  private readonly white = new THREE.Color(0xffffff);
  private readonly tint = new THREE.Color();
  private readonly slots: {
    mesh: THREE.InstancedMesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
    pattern: Pattern;
    age: number;
    size: number;
    seed: number;
    color: THREE.Color;
  }[];
  private cursor = 0;
  constructor(scene: THREE.Scene) {
    this.slots = Array.from({ length: 16 }, () => {
      const mesh = new THREE.InstancedMesh(
        this.geometries.rock,
        new THREE.MeshBasicMaterial({
          transparent: true,
          depthWrite: false,
          toneMapped: false,
        }),
        18,
      );
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.visible = false;
      mesh.frustumCulled = false;
      scene.add(mesh);
      return {
        mesh,
        pattern: PATTERNS.fire,
        age: 0,
        size: 1,
        seed: 0,
        color: new THREE.Color(),
      };
    });
  }
  show(name: string, x: number, z: number, size: number, quality: number) {
    const pattern = PATTERNS[name];
    if (!pattern) return;
    const slot =
      this.slots[this.cursor++ % Math.round(this.slots.length * quality)];
    slot.pattern = pattern;
    slot.age = 0;
    slot.size = size;
    slot.seed = this.cursor * 2.39996;
    slot.color.set(utilityColors[name] ?? elementColor(name as ElementId));
    const mesh = slot.mesh;
    mesh.geometry = this.geometries[pattern.shape];
    mesh.count = Math.max(2, Math.round(pattern.count * quality));
    mesh.position.set(x, 0.09, z);
    mesh.visible = true;
    for (let i = 0; i < mesh.count; i++) {
      this.tint.copy(slot.color);
      if (name === "thermal" && i % 2) this.tint.setHex(0xff793d);
      this.tint.lerp(this.white, (i % 4) * 0.14);
      mesh.setColorAt(i, this.tint);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  update(dt: number, reduced: boolean) {
    const o = this.transform;
    for (const slot of this.slots) {
      const { mesh, pattern, size } = slot;
      if (!mesh.visible) continue;
      const t = (slot.age += dt) / pattern.life;
      if (t >= 1) {
        mesh.visible = false;
        continue;
      }
      const fade = Math.min(1, (1 - t) * 3.5);
      mesh.material.opacity = fade * (reduced ? 0.62 : 0.94);
      for (let i = 0; i < mesh.count; i++) {
        const f = (i + 0.5) / mesh.count;
        const jitter = ((i * 7) % 11) / 11;
        const spin =
          pattern.motion === "spiral" || pattern.motion === "implosion"
            ? t * 3
            : 0;
        const a = f * Math.PI * 2 + slot.seed + spin;
        let radius = size * (0.12 + 0.36 * t);
        let height = size * 0.05;
        let length = size * (0.08 + 0.09 * jitter) * fade;
        let width = length * 0.44;
        if (pattern.motion === "eruption") {
          radius *= 0.45 + jitter;
          height += size * Math.sin(Math.PI * t) * (0.12 + 0.35 * jitter);
          length *= pattern.shape === "shard" ? 2.1 : 0.9;
        } else if (pattern.motion === "implosion") {
          radius = size * (1 - t) * (0.22 + 0.37 * jitter);
          height += size * (0.1 + 0.25 * (1 - t)) * jitter;
        } else if (pattern.motion === "column" || pattern.motion === "spiral") {
          height += size * (0.08 + 0.55 * t) * (0.4 + f);
        } else if (pattern.motion === "scatter") {
          height += size * (1 - t) * jitter * 0.25;
        }
        o.position.set(Math.sin(a) * radius, height, Math.cos(a) * radius);
        o.rotation.set(Math.cos(a) * 0.45, a, -Math.sin(a) * 0.45);
        if (pattern.shape === "ring") {
          const r = size * (0.12 + 0.42 * t) * (0.5 + f);
          o.position.set(
            0,
            0.12 + (pattern.motion === "column" ? size * t * f : 0.2 * f),
            0,
          );
          o.rotation.set(0, 0, 0);
          width = length = r;
        } else if (pattern.shape === "wisp") {
          width = length = size * (0.12 + 0.16 * t);
        } else if (pattern.shape === "rock") {
          width = length * 0.88;
          o.rotation.y += t * 4;
        }
        o.scale.set(width, length, width);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  dispose() {
    for (const { mesh } of this.slots) {
      mesh.removeFromParent();
      mesh.material.dispose();
      mesh.dispose();
    }
    for (const geo of Object.values(this.geometries)) geo.dispose();
  }
}
