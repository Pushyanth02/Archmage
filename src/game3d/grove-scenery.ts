import * as THREE from "three";
import { assetPath } from "../lib/asset-path";
import type { RNG, TerrainId } from "./content";
import { ARENA_RADIUS } from "./arena-config";

const CELLS = { blossom: 5, arch: 6, brazier: 7, crystal: 8, pine: 9, column: 10, banner: 11, crypt: 12, grave: 13, portal: 14, fence: 15 };
type Prop = keyof typeof CELLS;
const SETS: Record<TerrainId, readonly Prop[]> = {
  rubble: ["column", "blossom", "brazier", "arch"],
  plaza: ["brazier", "banner", "arch", "column"],
  ring: ["crystal", "blossom", "arch", "brazier"],
  lanes: ["banner", "column", "brazier", "fence"],
  chaos: ["column", "crystal", "blossom", "brazier"],
  astral: ["crystal", "portal", "column", "pine"],
  graveyard: ["grave", "crypt", "fence", "brazier"],
  glacial: ["pine", "crystal", "arch", "column"],
  caldera: ["brazier", "column", "arch", "banner"],
  thornwild: ["blossom", "pine", "grave", "crystal"],
};

/** The depth-tested cutouts share one atlas and draw call. Their ground
 * anchors coincide with the seeded collision circles. */
export function groveScenery(terrain: TerrainId, rng: RNG, obstacles: { x: number; z: number; r: number }[], quality: number) {
  const kit = SETS[terrain];
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  function place(prop: Prop, x: number, z: number, width: number) {
    const cell = CELLS[prop];
    const u = (cell % 4) / 4;
    const v = 1 - Math.floor(cell / 4) / 4;
    const base = positions.length / 3;
    const h = width;
    // Tilt toward the elevated camera. The feet stay flush with the stones.
    positions.push(x-width/2,0,z, x+width/2,0,z, x-width/2,h*.78,z-h*.47, x+width/2,h*.78,z-h*.47);
    uvs.push(u,v-.25, u+.25,v-.25, u,v, u+.25,v);
    indices.push(base,base+1,base+2, base+1,base+3,base+2);
  }
  for (const ob of obstacles) {
    const prop = kit[rng.int(0, kit.length - 1)];
    const width = Math.max(3.6, ob.r * (prop === "blossom" || prop === "pine" ? 4.6 : 3.2));
    place(prop, ob.x, ob.z, width);
    if (prop === "arch" || prop === "crypt") place("brazier", ob.x + ob.r*.8, ob.z+.45, 2.2);
  }
  const count = Math.round(48*quality);
  for (let i=0; i<count; i++) {
    const angle = i/count*Math.PI*2;
    const radius = ARENA_RADIUS+rng.range(1.6,5);
    place(i===0 ? "portal" : kit[i%kit.length], Math.cos(angle)*radius, Math.sin(angle)*radius,rng.range(5,9));
  }
  const texture = new THREE.TextureLoader().load(assetPath("/assets/v31/tilesets/scenery.png"));
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute("uv",new THREE.Float32BufferAttribute(uvs,2));
  geo.setIndex(indices);
  const material = new THREE.MeshBasicMaterial({ map:texture,alphaTest:0.42,toneMapped:false });
  return new THREE.Mesh(geo,material);
}
