import * as THREE from "three";
import { Sculpture } from "./sculpture";
import { props } from "./model-roster";
import type { ModelKind } from "./assets";
import type { RNG, TerrainId } from "./content";
import { ARENA_RADIUS } from "./arena-config";
import { preloadedSceneryTexture } from "./preload";

/** Fallback for a missing scenery atlas: a transparent 1×1 texture —
 *  the alphaTest material then simply draws nothing for flora quads. */
function makeBlankTexture(): THREE.Texture {
  const t = new THREE.Texture();
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  return t;
}

const CELLS = {
  blossom: 5,
  arch: 6,
  brazier: 7,
  crystal: 8,
  pine: 9,
  column: 10,
  banner: 11,
  crypt: 12,
  grave: 13,
  portal: 14,
  fence: 15,
};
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
export function groveScenery(
  terrain: TerrainId,
  rng: RNG,
  obstacles: { x: number; z: number; r: number }[],
  quality: number,
  landmarks = false,
  decor?: (kind: ModelKind) => THREE.Group | null,
  clones?: THREE.Group[],
) {
  const kit = SETS[terrain];
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const masonry = new Sculpture();
  const braziers: { x: number; z: number; base: number; width: number }[] = [];
  const stone =
    terrain === "caldera"
      ? 0x605052
      : terrain === "glacial"
        ? 0x758ba0
        : 0x655b71;
  function monument(prop: Prop, x: number, z: number, size: number) {
    const h = size * 0.68;
    masonry.taper(
      0x494353,
      [x, 0.16, z],
      size * 0.25,
      size * 0.29,
      0.32,
      undefined,
      8,
    );
    if (prop === "arch" || prop === "portal" || prop === "crypt") {
      const radius = size * 0.28;
      for (const side of [-1, 1]) {
        for (let row = 0; row < 3; row++)
          masonry.box(
            stone,
            [x + side * radius, (row + 0.5) * h * 0.17, z],
            [size * 0.17, h * 0.16, size * 0.22],
          );
      }
      for (let i = 0; i < 9; i++) {
        const angle = (i * Math.PI) / 8;
        masonry.box(
          i === 4 ? 0xae997b : stone,
          [
            x + Math.cos(angle) * radius,
            h * 0.51 + Math.sin(angle) * radius,
            z,
          ],
          [size * 0.17, size * 0.132, size * 0.23],
          [0, 0, angle],
        );
      }
      if (prop === "portal")
        masonry.round(
          0x8051a8,
          [x, h * 0.42, z - 0.06],
          [radius * 0.8, h * 0.42, 0.1],
        );
    } else if (prop === "brazier") {
      masonry.taper(
        stone,
        [x, h * 0.28, z],
        size * 0.16,
        size * 0.21,
        h * 0.55,
      );
      masonry.taper(
        0xb78954,
        [x, h * 0.61, z],
        size * 0.29,
        size * 0.16,
        h * 0.17,
      );
      masonry.taper(
        0x452b45,
        [x, h * 0.696, z],
        size * 0.24,
        size * 0.21,
        h * 0.035,
      );
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3;
        masonry.taper(
          0xc38b62,
          [
            x + Math.sin(angle) * size * 0.245,
            h * 0.72,
            z + Math.cos(angle) * size * 0.245,
          ],
          0.018,
          size * 0.034,
          h * 0.19,
        );
      }
      braziers.push({ x, z, base: h * 0.7, width: size });
    } else {
      masonry.taper(
        stone,
        [x, h * 0.43, z],
        size * 0.15,
        size * 0.19,
        h * 0.8,
        undefined,
        7,
      );
      masonry.taper(
        0x998a93,
        [x, h * 0.82, z],
        size * 0.22,
        size * 0.17,
        h * 0.12,
        undefined,
        7,
      );
      // Alternating stone courses and a brass rune on the camera-facing side.
      for (const level of [0.22, 0.48, 0.72]) {
        masonry.taper(
          0x948098,
          [x, h * level, z],
          size * 0.171,
          size * 0.179,
          h * 0.042,
          undefined,
          7,
        );
      }
      masonry.box(
        0xcc995a,
        [x, h * 0.55, z + size * 0.16],
        [size * 0.074, h * 0.12, size * 0.022],
        [0, 0, 0.64],
      );
      if (prop === "crystal")
        masonry.add(
          new THREE.OctahedronGeometry(),
          0xaa72dc,
          [x, h, z],
          [size * 0.11, size * 0.26, size * 0.11],
        );
    }
  }
  function place(prop: Prop, x: number, z: number, width: number) {
    if (
      ["arch", "portal", "brazier", "column", "crystal", "crypt"].includes(prop)
    ) {
      monument(prop, x, z, width);
      return;
    }
    const cell = CELLS[prop];
    const u = (cell % 4) / 4;
    const v = 1 - Math.floor(cell / 4) / 4;
    const base = positions.length / 3;
    const h = width;
    // Tilt toward the elevated camera. The feet stay flush with the stones.
    positions.push(
      x - width / 2,
      0,
      z,
      x + width / 2,
      0,
      z,
      x - width / 2,
      h * 0.78,
      z - h * 0.47,
      x + width / 2,
      h * 0.78,
      z - h * 0.47,
    );
    uvs.push(u, v - 0.25, u + 0.25, v - 0.25, u, v, u + 0.25, v);
    indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
  }
  for (const [index, ob] of obstacles.entries()) {
    // Each prop sits at the same collision anchor used by the radar.
    if (landmarks && decor && clones) {
      const offset = Object.keys(SETS).indexOf(terrain);
      const prop = decor(props[(index + offset) % props.length]);
      if (prop) {
        const box = new THREE.Box3().setFromObject(prop);
        const size = box.getSize(new THREE.Vector3());
        const scale = Math.min(1.85 * ob.r / Math.max(size.x,size.z), 2.15 * ob.r / size.y);
        prop.scale.setScalar(scale);
        prop.position.set(ob.x, -box.min.y*scale, ob.z);
        clones.push(prop);
        continue;
      }
    }
    const prop = kit[rng.int(0, kit.length - 1)];
    const width = Math.max(
      3.6,
      ob.r * (prop === "blossom" || prop === "pine" ? 4.6 : 3.2),
    );
    place(prop, ob.x, ob.z, width);
    if (prop === "arch" || prop === "crypt")
      place("brazier", ob.x + ob.r * 0.8, ob.z + 0.45, 2.2);
  }
  const count = Math.round(48 * quality);
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const radius = ARENA_RADIUS + rng.range(1.6, 5);
    place(
      i === 0 ? "portal" : kit[i % kit.length],
      Math.cos(angle) * radius,
      Math.sin(angle) * radius,
      rng.range(5, 9),
    );
  }
  // A second, taller perimeter sits beyond the playable wall and scrolls
  // more slowly across the view as the follow camera moves.
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8,
      x = Math.cos(a) * (ARENA_RADIUS + 8),
      z = Math.sin(a) * (ARENA_RADIUS + 8);
    monument(i % 3 === 0 ? "arch" : "column", x, z, 10 + (i % 3));
    masonry.box(stone, [x, 1.65, z], [9, 3.3, 1.8], [0, -a - Math.PI / 2, 0]);
  }
  /* v3.4.1: the atlas comes from the boot preload's shared cache — no
   * fetch at arena-build time. A miss keeps a transparent 1px texture
   * (braziers/columns are vertex-colored; only the flora quads go bare). */
  const texture = preloadedSceneryTexture() ?? makeBlankTexture();
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    alphaTest: 0.42,
    toneMapped: false,
  });
  const scenery = new THREE.Group();
  scenery.add(new THREE.Mesh(geo, material), masonry.mesh());
  const clock = { value: 0 };
  if (braziers.length) {
    const fire = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 8, 7),
      new THREE.ShaderMaterial({
        uniforms: { clock },
        toneMapped: false,
        vertexShader: `
          uniform float clock;
          varying float height;
          void main() {
            height = (position.y + 1.) * .5;
            float phase = instanceMatrix[3].x + instanceMatrix[3].z;
            vec3 p = position;
            p.xz *= 1. - .83 * height;
            p.x += .28 * height * sin(clock * 5. + phase + height * 4.);
            p.y = (p.y + 1.) * (.95 + .05 * sin(clock * 6. + phase));
            gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.);
          }`,
        fragmentShader: `
          varying float height;
          void main() {
            vec3 flame = mix(vec3(1., .94, .56), vec3(1., .53, .055), smoothstep(.08,.52,height));
            flame = mix(flame,vec3(1.,.17,.045),smoothstep(.48,.97,height));
            gl_FragColor = vec4(flame,1.);
            #include <colorspace_fragment>
          }`,
      }),
      braziers.length * 3,
    );
    const pools = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `varying vec2 v; void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 v; void main(){float a=max(0.,1.-length(v));gl_FragColor=vec4(1.,.33,.055,a*a*.44);}`,
      }),
      braziers.length,
    );
    const stamp = new THREE.Object3D();
    braziers.forEach(({ x, z, base, width }, i) => {
      for (let j = 0; j < 3; j++) {
        stamp.rotation.set(0, 0, (j - 1) * 0.22);
        stamp.position.set(
          x + (j - 1) * width * 0.08,
          base,
          z + (j === 1 ? 0 : 0.03) * width,
        );
        stamp.scale.set(
          width * 0.14,
          width * (j === 1 ? 0.21 : 0.115),
          width * 0.13,
        );
        stamp.updateMatrix();
        fire.setMatrixAt(i * 3 + j, stamp.matrix);
      }
      stamp.rotation.set(-Math.PI / 2, 0, 0);
      stamp.position.set(x, 0.055, z);
      stamp.scale.setScalar(width * 1.25);
      stamp.updateMatrix();
      pools.setMatrixAt(i, stamp.matrix);
    });
    scenery.add(fire, pools);
  }
  return { group: scenery, clock };
}
