import assert from "node:assert/strict";
import * as THREE from "three";
import { gestures } from "../src/game3d/casting";
import { SpellArt } from "../src/game3d/spell-art";
import { SPELL_ORDER, EVOLUTIONS } from "../src/game3d/content";
const scene = new THREE.Scene();
const art = new SpellArt(scene);
const count = scene.children.length;
assert.equal(Object.keys(gestures).length, 13);
for (const el of [...SPELL_ORDER, ...EVOLUTIONS.map((e) => e.base)]) {
  assert.ok(gestures[el]);
  for (const reduced of [true, false]) {
    for (let i = 0; i < 40; i++) {
      art.show(el, 2, 5, 4, reduced ? 0.5 : 1, (i * Math.PI) / 2);
      art.update(0.016, reduced);
    }
    assert.equal(scene.children.length, count);
    const visible = scene.children.filter((c) => c.visible);
    assert.ok(visible.length);
    for (const m of visible) {
      if (m instanceof THREE.InstancedMesh) {
        assert.ok(m.count <= m.instanceMatrix.count);
        assert.ok(m.instanceMatrix.array.every(Number.isFinite));
      } else assert.ok(!reduced);
    }
    art.update(1, reduced);
    assert.ok(scene.children.every((c) => !c.visible));
  }
}
art.dispose();
assert.equal(scene.children.length, 0);
console.log(
  "PASS cast clip mapping, 13 elements and evolution families, pooled impact decay and cleanup",
);
