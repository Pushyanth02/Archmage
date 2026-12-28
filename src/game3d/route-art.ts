import * as THREE from "three";
import type { RNG, TerrainId } from "./content";
import type { Point, RoutePlan } from "./routes";

// Biome-specific accents for the existing road markings.
const themes = {
  rubble: 0xd6af77, plaza: 0xffce83,
  ring: 0xb59aef, lanes: 0xffaa88,
  chaos: 0xe684bc, graveyard: 0x86c9b6,
  astral: 0xa995ff, glacial: 0x78ddff,
  caldera: 0xff804d, thornwild: 0x9adc79,
} as const;

/** Flat, broken paving with brass edge stones. Batch the entire road into
 * one mesh, with no textures to generate or per-frame uniforms to update. */
export function paveRoutes(plan: RoutePlan, terrain: TerrainId, rng: RNG) {
  const positions: number[] = [], colors: number[] = [];
  const accent = new THREE.Color(themes[terrain]);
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
