import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type XYZ = [number, number, number];

/** Bake rigid, colored parts into one lit mesh per moving joint or scenery layer. */
export class Sculpture {
  private parts: THREE.BufferGeometry[] = [];
  add(
    shape: THREE.BufferGeometry,
    color: number,
    at: XYZ,
    scale: XYZ,
    rotation: XYZ = [0, 0, 0],
  ) {
    const geometry = shape.index ? shape.toNonIndexed() : shape;
    if (geometry !== shape) shape.dispose();
    geometry.deleteAttribute("uv");
    geometry.scale(...scale);
    geometry.applyMatrix4(
      new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rotation)),
    );
    geometry.translate(...at);
    const rgb = new THREE.Color(color);
    const colors = new Float32Array(geometry.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    this.parts.push(geometry);
  }
  box(color: number, at: XYZ, size: XYZ, rotation?: XYZ) {
    this.add(new THREE.BoxGeometry(), color, at, size, rotation);
  }
  round(color: number, at: XYZ, size: XYZ, rotation?: XYZ) {
    this.add(new THREE.SphereGeometry(1, 12, 8), color, at, size, rotation);
  }
  taper(
    color: number,
    at: XYZ,
    top: number,
    bottom: number,
    height: number,
    rotation?: XYZ,
    sides = 10,
  ) {
    this.add(
      new THREE.CylinderGeometry(top, bottom, height, sides),
      color,
      at,
      [1, 1, 1],
      rotation,
    );
  }
  mesh() {
    const geometry = mergeGeometries(this.parts)!;
    for (const part of this.parts) part.dispose();
    this.parts.length = 0;
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.83,
        flatShading: true,
      }),
    );
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}
