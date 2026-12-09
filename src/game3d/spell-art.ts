import * as THREE from "three";
import { assetPath } from "../lib/asset-path";

const CELLS: Record<string, number> = {
  fire: 0, ice: 1, lightning: 2, void: 3, arcane: 4, nature: 5, earth: 6, wind: 7,
  light: 8, shadow: 9, time: 10, blood: 11, sonic: 12, blink: 13, surge: 14, thermal: 15,
};

/** Short-lived painted spell accents. Slots own their UVs and opacity while
 * every simultaneous effect samples the same GPU atlas. */
export class SpellArt {
  private readonly texture: THREE.Texture;
  private readonly slots: { mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; age: number; size: number }[];
  private cursor = 0;
  constructor(scene: THREE.Scene) {
    this.texture = new THREE.TextureLoader().load(assetPath("/assets/v31/sprites/spell_impacts.png"));
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.magFilter = THREE.NearestFilter;
    this.slots = Array.from({ length: 12 }, () => {
      const material = new THREE.MeshBasicMaterial({
        map: this.texture, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
      mesh.visible = false;
      mesh.renderOrder = 7;
      scene.add(mesh);
      return { mesh, age: 0, size: 1 };
    });
  }
  show(name: string, x: number, z: number, size: number, quality: number) {
    const cell = CELLS[name];
    if (cell === undefined) return;
    const slot = this.slots[this.cursor++ % Math.round(this.slots.length * quality)];
    const uv = slot.mesh.geometry.attributes.uv;
    const u = (cell % 4) / 4, v = 1 - Math.floor(cell / 4) / 4;
    uv.setXY(0,u,v); uv.setXY(1,u+.25,v); uv.setXY(2,u,v-.25); uv.setXY(3,u+.25,v-.25);
    uv.needsUpdate = true;
    slot.mesh.position.set(x, size*.26, z);
    slot.mesh.visible = true;
    slot.age = 0;
    slot.size = size;
  }
  update(dt: number, camera: THREE.Camera, reduced: boolean) {
    for (const slot of this.slots) {
      if (!slot.mesh.visible) continue;
      const t = (slot.age += dt) / .36;
      if (t >= 1) { slot.mesh.visible = false; continue; }
      slot.mesh.quaternion.copy(camera.quaternion);
      slot.mesh.scale.setScalar(slot.size * (reduced ? 1 : .78 + .34*Math.sin(t*Math.PI/2)));
      slot.mesh.material.opacity = (reduced ? .65 : .95) * Math.min(1,(1-t)*2);
    }
  }
  dispose() {
    for (const { mesh } of this.slots) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    this.texture.dispose();
  }
}
