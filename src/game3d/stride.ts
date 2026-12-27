/** Fixed-step steering shared by the local mage and remote allies.
 * Ease into a stride and round corners. Stop on release and reverse
 * immediately so the previous heading never carries into a dodge. */
export class Stride {
  x = 0;
  z = 0;

  stop() {
    this.x = this.z = 0;
  }

  steer(x: number, z: number, dt: number) {
    const length = Math.hypot(x, z);
    if (!length) return this.stop();
    const scale = 1 / Math.max(1, length);
    const turn = this.x * x + this.z * z;
    const blend = turn < 0 ? 1 : -Math.expm1(-32 * dt);
    this.x += (x * scale - this.x) * blend;
    this.z += (z * scale - this.z) * blend;
  }
}
