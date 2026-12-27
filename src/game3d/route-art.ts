import * as THREE from "three";
import type { RNG, TerrainId } from "./content";
import type { Point, RoutePlan } from "./routes";
import type { Sculpture } from "./sculpture";

// The accent ties each biome's waystones to its road markings.
const themes = {
  rubble: [0xd6af77, "spire"], plaza: [0xffce83, "sun"],
  ring: [0xb59aef, "sun"], lanes: [0xffaa88, "spire"],
  chaos: [0xe684bc, "shards"], graveyard: [0x86c9b6, "spire"],
  astral: [0xa995ff, "sun"], glacial: [0x78ddff, "shards"],
  caldera: [0xff804d, "shards"], thornwild: [0x9adc79, "boughs"],
} as const;

/** Flat, broken paving with brass edge stones. Batch the entire road into
 * one mesh, with no textures to generate or per-frame uniforms to update. */
export function paveRoutes(plan: RoutePlan, terrain: TerrainId, rng: RNG) {
  const positions: number[] = [], colors: number[] = [];
  const accent = new THREE.Color(themes[terrain][0]);
  const stone = new THREE.Color(0x34344b).lerp(accent, 0.12);
  const tint = new THREE.Color();
  // Shared points are the junctions. Stamp each once even where three
  // roads meet, leaving the much larger central summoning seal untouched.
  const junctions = new Set<Point>();
  for (const path of plan.paths) {
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i];
      if (a.x || a.z) junctions.add(a);
      const length = Math.hypot(b.x - a.x, b.z - a.z);
      const dx = (b.x - a.x) / length, dz = (b.z - a.z) / length;
      const tile = (along: number, across: number, half: number, width: number, color: THREE.Color) => {
        const x = a.x + along * dx - across * dz;
        const z = a.z + along * dz + across * dx;
        const corner = (u: number, v: number) => {
          positions.push(x + dx * u - dz * v, 0.024, z + dz * u + dx * v);
          colors.push(color.r, color.g, color.b);
        };
        corner(-half, -width); corner(-half, width); corner(half, width);
        corner(-half, -width); corner(half, width); corner(half, -width);
      };
      // Leave the central seal and the turning space at junctions uncovered.
      const start = !a.x && !a.z ? 7.45 : 1.45;
      const end = length - 1.45;
      for (const side of [-1, 1]) {
        for (let t = start; t < end - 0.4;) {
          const span = Math.min(end - t, rng.range(0.85, 1.7));
          const mid = t + span / 2;
          if (rng.chance(plan.kind === "causeway" ? 0.74 : 0.92)) {
            tile(mid, side * 0.72, span / 2 - 0.04, rng.range(0.55, 0.69),
              tint.copy(stone).multiplyScalar(rng.range(0.65, 1.25)));
          }
          tile(mid, side * 1.55, span * 0.42, 0.055, accent);
          t += span;
        }
      }
    }
  }
  for (const { x, z } of junctions) {
    const vertex = (radius: number, angle: number, color: THREE.Color) => {
      positions.push(x + radius * Math.cos(angle), 0.035, z + radius * Math.sin(angle));
      colors.push(color.r, color.g, color.b);
    };
    // Inlaid eight-point rose, a dark border and a segmented brass rim.
    for (let j = 0; j < 16; j++) {
      const a = j * Math.PI / 8, b = a + Math.PI / 8;
      const band = (innerA: number, innerB: number, outer: number, color: THREE.Color) => {
        vertex(innerA, a, color); vertex(outer, b, color); vertex(outer, a, color);
        vertex(innerA, a, color); vertex(innerB, b, color); vertex(outer, b, color);
      };
      const r1 = j % 2 ? 0.36 : 1.18, r2 = j % 2 ? 1.18 : 0.36;
      vertex(0, a, stone); vertex(r2, b, accent); vertex(r1, a, accent);
      band(r1, r2, 1.44, stone);
      band(1.44, 1.44, 1.58, j % 2 ? accent : tint.copy(accent).multiplyScalar(0.6));
      band(1.58, 1.58, 1.83, stone);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, opacity: 0.53, depthWrite: false,
  }));
  mesh.name = "Route paving";
  mesh.renderOrder = 1;
  return mesh;
}

/** Bake each landmark into the existing scenery mesh at a collision site. */
export function waystone(stone: Sculpture, terrain: TerrainId, x: number, z: number, r: number) {
  const [accent, shape] = themes[terrain];
  const slate = 0x39364b, brass = 0xbb925b;
  stone.taper(slate, [x, r * 0.13, z], 0.88*r, r, 0.26*r, undefined, 8);
  stone.taper(brass, [x, r * 0.28, z], 0.83*r, 0.88*r, 0.08*r, undefined, 8);
  if (shape === "shards") {
    for (const k of [-1, 0, 1]) {
      const h = (k === 0 ? 1.05 : 0.64) * r;
      stone.add(new THREE.OctahedronGeometry(), accent, [x + k * 0.49*r, h + 0.2*r, z],
        [0.3*r, h, 0.32*r], [0, k, -k * 0.32]);
    }
  } else if (shape === "boughs") {
    stone.taper(0x624340, [x, r, z], 0.16*r, 0.38*r, 1.6*r);
    for (const k of [-1, 0, 1]) {
      stone.round(k ? 0x45866e : accent, [x + k*0.49*r, (k ? 1.46 : 1.95)*r, z],
        [0.6*r, 0.62*r, 0.58*r]);
    }
  } else if (shape === "sun") {
    stone.taper(slate, [x, 0.6*r, z], 0.32*r, 0.56*r, 0.6*r);
    stone.add(new THREE.TorusGeometry(0.69, 0.08, 6, 24), brass,
      [x, 1.36*r, z], [r, r, r], [-0.52, 0, 0]);
    stone.add(new THREE.OctahedronGeometry(), accent, [x, 1.36*r, z], [0.29*r, 0.56*r, 0.29*r]);
  } else {
    stone.box(slate, [x, r, z], [0.9*r, 1.5*r, 0.9*r]);
    stone.taper(brass, [x, 1.97*r, z], 0, 0.72*r, 0.51*r, [0, Math.PI / 4, 0], 4);
    stone.box(accent, [x, r, z + 0.46*r], [0.4*r, 0.4*r, 0.06*r], [0, 0, Math.PI / 4]);
  }
}
