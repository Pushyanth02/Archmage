import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { AssetSystem, type ModelKind } from "../src/game3d/assets";
import {
  props,
  strikes,
  type Character,
} from "../src/game3d/model-roster";
import { ModelActor } from "../src/game3d/mage-rig";
import { gestures } from "../src/game3d/casting";
import { V31Sprite, V31_BOSS_BY_BRAIN, V31_ENEMY_BY_TYPE, type V31Manifest } from "../src/game3d/v31sheets";
import { existsSync } from "node:fs";

// Parse real GLBs, including the original animation tracks. Browser tests
// cover image decode, which has no native equivalent in the headless suite.
Object.defineProperty(globalThis, "self", {
  value: globalThis,
  configurable: true,
});
Object.defineProperty(globalThis, "createImageBitmap", {
  value: async () => ({ width: 1, height: 1 }),
  configurable: true,
});
const assets = new AssetSystem(),
  loader = new GLTFLoader();
const manifest = JSON.parse(
  readFileSync("public/assets/manifests/assets.json", "utf8"),
);
for (const name of ["flare", "glow-soft", "lightrays", "kenney-ripple", "kenney-crescent"]) {
  const uri = "particles/" + name + ".png";
  const row = manifest.assets.find((a) => a.uri === uri);
  assert.equal(row.license.licenseId, "CC0-1.0", uri);
  const bytes = readFileSync("public/assets/" + uri);
  assert.equal(createHash("sha256").update(bytes).digest("hex"), row.sha256, uri);
}
for (const key of [...Object.keys(strikes), ...props] as ModelKind[]) {
  const row = manifest.assets.find((a) => a.id === "model." + key);
  const bytes = readFileSync("public/assets/" + row.uri);
  assert.equal(createHash("sha256").update(bytes).digest("hex"), row.sha256);
  assert.equal(row.license.licenseId, "CC0-1.0");
  const { scene: root, animations } = await loader.parseAsync(
    new Uint8Array(bytes).buffer,
    "",
  );
  const box = new THREE.Box3().setFromObject(root, true);
  const height = box.max.y - box.min.y;
  assert.ok(Number.isFinite(height) && height > 0.1);
  assert.deepEqual(
    animations.map((c) => c.name),
    row.animations,
  );
  assets.models.set(key, {
    scene: root,
    height,
    floor: box.min.y,
    clips: animations,
    primaryMat: null,
    skinned: animations.length > 0,
  });
  if (key.startsWith("terrain-")) continue;
  const actor = ModelActor.load(assets, key as Character, 2)!;
  assert.ok(actor, key);
  if (key === "mage")
    for (const name of Object.values(gestures))
      assert.ok(row.animations.includes(name));
  let bones = 0;
  for (const yaw of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
    for (const t of [0, 0.32, 0.18, 0.06, 0]) {
      actor.mesh.rotation.y = yaw;
      actor.travel(t * 3);
      actor.update(0.033);
      actor.mesh.updateMatrixWorld(true);
      actor.mesh.traverse((o) => {
        if (o instanceof THREE.SkinnedMesh) {
          o.skeleton.update();
          assert.ok(o.skeleton.boneMatrices!.every(Number.isFinite), key);
          bones += o.skeleton.bones.length;
        }
      });
    }
  }
  assert.ok(bones > 0);
  actor.dispose();
}
assets.dispose();

function verify(m: V31Manifest, png: Buffer) {
  const { columns, rows, frameWidth, frameHeight } = m;
  assert.equal(png.readUInt32BE(16), columns * frameWidth);
  assert.equal(png.readUInt32BE(20), rows * frameHeight);
  const texture = new THREE.Texture();
  const sprite = new V31Sprite({
    assetId: m.assetId, texture, manifest: m, bodyFraction: 0.4,
    anim: state => m.animations.find(a => a.state === state) ?? null,
  });
  for (const state of ["idle", "walk", "hit", "attack", "death"] as const) {
    const a = m.animations.find(a => a.state === state)!;
    assert.ok(a && a.frameCount >= 3 && a.fps > 0);
    assert.ok(a.row + Math.ceil(a.frameCount / columns) <= rows);
    assert.ok(a.pivot.y > a.hitbox.y && a.pivot.y <= frameHeight);
    sprite.state = state;
    for (let i = 0; i < a.frameCount; i++) {
      sprite.update(i === 0 ? 0 : 1 / a.fps, (i + 0.5) / a.frameCount);
      const uv = (sprite.mesh.geometry as THREE.PlaneGeometry).attributes.uv;
      assert.ok(Math.abs(uv.getX(0) - (i % columns) / columns) < 1e-5);
      assert.ok(Math.abs(uv.getY(0) - (1 - (a.row + Math.floor(i / columns)) / rows)) < 1e-5);
    }
  }
  sprite.dispose();
  texture.dispose();
}
const ids = [...Object.values(V31_ENEMY_BY_TYPE), ...Object.values(V31_BOSS_BY_BRAIN)];
assert.equal(new Set(ids).size, 24);
for (const id of ids) {
  for (const uri of ["v31/sprites/" + id + ".png", "v31/preview/" + id + ".webp"]) {
    const row = manifest.assets.find(a => a.uri === uri);
    const bytes = readFileSync("public/assets/" + uri);
    assert.equal(row.license.licenseId, "CC0-1.0");
    assert.equal(createHash("sha256").update(bytes).digest("hex"), row.sha256);
    if (uri.endsWith(".png")) verify(JSON.parse(readFileSync("public/assets/" + uri.replace(".png", ".json"), "utf8")), bytes);
  }
}
if (existsSync(".zerie.local.json")) {
  const imported = JSON.parse(readFileSync(".zerie.local.json", "utf8"));
  assert.equal(Object.keys(imported).length, 4);
  for (const id of Object.keys(imported)) {
    assert.ok(ids.includes(id));
    verify(imported[id].manifest, Buffer.from(imported[id].image.split(",")[1], "base64"));
  }
  console.log("PASS both Zerie packs and all four game-only imports");
}
console.log("PASS licensed particles, mage, scenery, 19 enemies and 5 bosses");
