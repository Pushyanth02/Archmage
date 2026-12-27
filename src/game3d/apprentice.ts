import * as THREE from "three";
import { Sculpture } from "./sculpture";
import type { ElementId } from "./content";

const COATS: Record<string, number> = {
  stormcaller: 0x343677,
  pyromancer: 0xa83b33,
  cryomancer: 0x3c829e,
  aethermancer: 0x286b7c,
  voidweaver: 0x513169,
  chronomancer: 0x9a7040,
};
const SKIN = 0xefab7e,
  HAIR = 0x462a24,
  GOLD = 0xe1ab51,
  INK = 0x281e32,
  BOOT = 0x55332a;
type Pose = "idle" | "walk" | "attack" | "hurt" | "death" | "blink";

export class Apprentice {
  readonly mesh = new THREE.Group();
  readonly crystal: THREE.Mesh<
    THREE.OctahedronGeometry,
    THREE.MeshBasicMaterial
  >;
  private readonly body = new THREE.Group();
  private readonly head = new THREE.Group();
  private readonly scarf = new THREE.Group();
  private readonly arms: THREE.Group[] = [];
  private readonly legs: THREE.Group[] = [];
  private readonly coat: THREE.Mesh;
  private readonly hat: THREE.Mesh;
  state: Pose = "idle";
  element: ElementId = "fire";
  private clock = 0;
  private strideWeight = 0;
  private gaitPhase = 0;
  private poseTime = 0;
  private lastPose: Pose = "idle";
  constructor() {
    this.mesh.add(this.body);
    const torso = new Sculpture();
    torso.taper(0xffffff, [0, 1.03, 0], 0.36, 0.49, 0.89);
    torso.taper(GOLD, [0, 0.61, 0], 0.486, 0.5, 0.075);
    this.coat = torso.mesh();
    this.body.add(this.coat);
    const gear = new Sculpture();
    gear.taper(BOOT, [0, 0.94, 0], 0.405, 0.42, 0.14);
    gear.box(GOLD, [0, 0.94, 0.407], [0.16, 0.12, 0.04]);
    gear.round(0x388c9d, [0, 1.46, 0], [0.4, 0.13, 0.32]);
    gear.box(0x57c1bb, [0.21, 1.21, 0.28], [0.17, 0.42, 0.07], [0, 0, 0.2]);
    gear.box(BOOT, [-0.4, 0.86, 0.08], [0.18, 0.27, 0.25]);
    gear.taper(0x127e89, [0, 1.43, 0], 0.46, 0.5, 0.14);
    gear.box(GOLD, [0, 1.36, 0.41], [0.18, 0.18, 0.045], [0, 0, Math.PI / 4]);
    gear.box(
      0x75f3eb,
      [0, 1.36, 0.443],
      [0.095, 0.095, 0.03],
      [0, 0, Math.PI / 4],
    );
    for (const side of [-1, 1]) {
      gear.box(
        GOLD,
        [side * 0.18, 1.14, 0.344],
        [0.045, 0.39, 0.05],
        [0, side * 0.38, side * 0.15],
      );
      gear.taper(0xb18342, [side * 0.39, 1.38, 0], 0.12, 0.21, 0.15);
    }
    const silk = new Sculpture();
    silk.box(0x147d91, [0, -0.2, -0.35], [0.24, 0.055, 0.82], [-0.53, 0, 0]);
    silk.box(0x32c9b8, [0, -0.32, -0.93], [0.23, 0.05, 0.51], [0.32, 0, 0]);
    silk.box(GOLD, [0, -0.28, -1.09], [0.24, 0.056, 0.065], [0.32, 0, 0]);
    this.scarf.add(silk.mesh());
    this.scarf.position.set(-0.17, 1.46, -0.32);
    this.body.add(this.scarf);
    this.body.add(gear.mesh());
    this.body.add(this.head);
    this.head.position.y = 2;
    const face = new Sculpture();
    face.round(SKIN, [0, -0.05, 0], [0.51, 0.51, 0.45]);
    for (const sign of [-1, 1]) {
      face.round(SKIN, [sign * 0.505, -0.08, 0], [0.117, 0.145, 0.1]);
      face.round(0xfff3dc, [sign * 0.207, -0.04, 0.407], [0.105, 0.115, 0.049]);
      face.round(INK, [sign * 0.202, -0.044, 0.45], [0.056, 0.081, 0.028]);
      face.round(
        0xffefca,
        [sign * 0.203 - 0.012, -0.011, 0.475],
        [0.017, 0.02, 0.009],
      );
      face.box(
        HAIR,
        [sign * 0.2, 0.107, 0.413],
        [0.214, 0.054, 0.05],
        [0, 0, sign * 0.16],
      );
      face.round(HAIR, [sign * 0.435, 0.105, -0.025], [0.094, 0.19, 0.245]);
      for (let n = 0; n < 3; n++)
        face.round(
          0xb36a4c,
          [
            sign * (0.235 + n * 0.042),
            -0.17 + (n % 2) * 0.026,
            0.392 - n * 0.025,
          ],
          [0.015, 0.014, 0.012],
        );
    }
    face.round(0xdb9269, [0, -0.13, 0.447], [0.077, 0.075, 0.074]);
    face.box(
      0x85513f,
      [0.006, -0.266, 0.374],
      [0.116, 0.023, 0.025],
      [0, 0, 0.06],
    );
    face.round(HAIR, [0, 0.17, -0.1], [0.516, 0.385, 0.419]);
    for (let i = 0; i < 4; i++)
      face.taper(
        HAIR,
        [-0.29 + i * 0.14, 0.187, 0.36],
        0.12,
        0.016,
        0.28,
        [0, 0, -0.4],
      );
    this.head.add(face.mesh());
    const felt = new Sculpture();
    felt.round(0xffffff, [0, 0.37, 0], [0.84, 0.095, 0.72], [0, 0, -0.09]);
    felt.taper(
      0xffffff,
      [-0.035, 0.61, -0.025],
      0.275,
      0.515,
      0.58,
      [0, 0, -0.1],
    );
    felt.taper(
      0xffffff,
      [0.099, 0.96, -0.025],
      0.112,
      0.293,
      0.36,
      [0, 0, -0.62],
    );
    felt.taper(
      0xffffff,
      [0.303, 1.052, -0.025],
      0.006,
      0.13,
      0.29,
      [0, 0, -1.53],
    );
    this.hat = felt.mesh();
    this.head.add(this.hat);
    const band = new Sculpture();
    band.taper(BOOT, [-0.035, 0.456, -0.01], 0.448, 0.508, 0.118, [0, 0, -0.1]);
    band.box(GOLD, [0.01, 0.462, 0.451], [0.178, 0.143, 0.045], [0, 0, -0.1]);
    band.box(INK, [0.01, 0.462, 0.48], [0.093, 0.067, 0.02]);
    band.taper(GOLD, [-0.034, 0.54, -0.01], 0.427, 0.454, 0.033, [0, 0, -0.1]);
    band.add(
      new THREE.OctahedronGeometry(0.125),
      0x73e4e2,
      [0.02, 0.483, 0.516],
      [0.7, 1, 0.34],
    );
    for (let n = 0; n < 6; n++)
      band.round(
        GOLD,
        [Math.sin(n * 1.047) * 0.64, 0.405, Math.cos(n * 1.047) * 0.57],
        [0.026, 0.027, 0.026],
      );
    this.head.add(band.mesh());
    for (const sign of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(sign * 0.22, 0.72, 0);
      const cloth = new Sculpture();
      cloth.round(0x30334e, [0, -0.21, 0], [0.158, 0.26, 0.151]);
      cloth.round(BOOT, [0, -0.52, 0.08], [0.18, 0.16, 0.24]);
      cloth.taper(0x955d39, [0, -0.39, 0], 0.18, 0.16, 0.075);
      leg.add(cloth.mesh());
      this.body.add(leg);
      this.legs.push(leg);
      const arm = new THREE.Group();
      arm.position.set(sign * 0.37, 1.4, 0.01);
      const sleeve = new Sculpture();
      sleeve.round(0x38405e, [sign * 0.055, -0.17, 0.005], [0.18, 0.236, 0.17]);
      sleeve.taper(GOLD, [sign * 0.078, -0.31, 0.025], 0.138, 0.141, 0.067);
      sleeve.round(SKIN, [sign * 0.08, -0.415, 0.07], [0.129, 0.151, 0.122]);
      arm.add(sleeve.mesh());
      this.body.add(arm);
      this.arms.push(arm);
    }
    const staff = new Sculpture();
    staff.taper(
      0x74452c,
      [0.12, -0.18, 0.23],
      0.052,
      0.063,
      1.86,
      [-0.16, 0, -0.1],
    );
    staff.taper(GOLD, [0.2, 0.61, 0.1], 0.136, 0.078, 0.2);
    staff.taper(GOLD, [0.146, 0.01, 0.2], 0.068, 0.073, 0.1);
    for (const sign of [-1, 1]) {
      staff.taper(GOLD, [0.21 + sign * 0.18, 0.79, 0.1], 0.02, 0.061, 0.42, [
        0,
        0,
        -sign * 0.41,
      ]);
    }
    this.arms[1].add(staff.mesh());
    this.crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18),
      new THREE.MeshBasicMaterial({ color: 0x8beaeb }),
    );
    this.crystal.position.set(0.21, 0.81, 0.1);
    this.crystal.scale.y = 1.48;
    this.arms[1].add(this.crystal);
    this.setClass("stormcaller");
  }
  setClass(name: string) {
    const color = COATS[name] ?? COATS.stormcaller;
    (this.coat.material as THREE.MeshStandardMaterial).color.setHex(color);
    (this.hat.material as THREE.MeshStandardMaterial).color.setHex(color);
  }
  cast(element: ElementId) {
    this.element = element;
    this.poseTime = 0;
    this.state = "attack";
  }
  update(dt: number, yaw: number, moving: boolean) {
    this.clock += dt;
    if (this.state !== this.lastPose) this.poseTime = 0;
    this.lastPose = this.state;
    this.poseTime += dt;
    const turn = yaw - this.mesh.rotation.y;
    this.mesh.rotation.y +=
      Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-15 * dt));
    this.strideWeight += (Number(moving) - this.strideWeight) * -Math.expm1(-20 * dt);
    this.gaitPhase += dt * 11 * this.strideWeight;
    const gait = Math.sin(this.gaitPhase) * this.strideWeight;
    const cast =
      this.state === "attack"
        ? Math.sin(Math.PI * Math.min(1, this.poseTime / 0.36))
        : 0;
    const thrust = ["light", "blood", "lightning", "ice"].includes(
      this.element,
    );
    const lift = ["earth", "sonic", "time", "void"].includes(this.element);
    const fall = this.state === "death" ? Math.min(1, this.poseTime * 2.5) : 0;
    this.body.position.y =
      0.075 * Math.abs(gait) + (1 - this.strideWeight) * 0.016 * Math.sin(this.clock * 3) -
      0.28 * fall;
    this.body.rotation.set(
      -0.08 * Math.abs(gait) + 0.15 * cast,
      -0.24 * cast,
      fall * 1.35 + (this.state === "hurt" ? 0.2 : 0),
    );
    this.body.scale.setScalar(
      this.state === "blink" ? 0.83 + 0.17 * Math.min(1, this.poseTime * 5) : 1,
    );
    this.head.rotation.set(
      -0.055 * Math.abs(gait) - 0.11 * cast,
      0.08 * cast,
      0.025 * gait,
    );
    this.legs[0].rotation.x = gait * 0.63;
    this.legs[1].rotation.x = -gait * 0.63;
    this.arms[0].rotation.set(
      -gait * 0.43 - (lift ? 1.45 : 0.34) * cast,
      0,
      0.12 + cast * 0.32,
    );
    this.arms[1].rotation.set(
      gait * 0.36 + (lift ? 0.32 : thrust ? 1.12 : 0.78) * cast,
      cast * (thrust ? 0 : 0.72),
      -0.17 - cast * (lift ? 0.95 : 0.25),
    );
    this.scarf.rotation.set(
      0.22 * Math.abs(gait) + 0.08 * Math.sin(this.clock * 5),
      0.32 + 0.21 * Math.sin(this.clock * 4),
      0.11 * cast,
    );
    this.crystal.rotation.y = this.clock * 2.6;
  }
}
