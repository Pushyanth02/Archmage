import { ARENA_RADIUS, PLAYER_MARGIN } from "./arena-config";

type Position = { x: number; z: number };

// Reject thumb jitter without losing the upper end of analog travel.
export function stickScale(length: number, deadZone: number) {
  return length <= deadZone
    ? 0
    : Math.min(1, (length - deadZone) / (1 - deadZone)) / length;
}

/** Fixed-step steering shared by the local mage and remote allies.
 * Ease into a stride and round corners. Stop on release and reverse
 * immediately so the previous heading never carries into a dodge. */
export class Stride {
  x = 0;
  z = 0;

  pace = 0;

  // Resolve only the inward component of a step. Projecting the entire
  // destination out of the circle would shorten the tangent at contact.
  advance(
    p: Position,
    distance: number,
    obstacles: readonly (Position & { r: number })[],
  ) {
    const x = p.x,
      z = p.z;
    let dx = this.x * distance,
      dz = this.z * distance;
    for (const o of obstacles) {
      const rx = x - o.x,
        rz = z - o.z;
      const radius = o.r + 0.55;
      if ((rx + dx) ** 2 + (rz + dz) ** 2 >= radius ** 2) continue;
      const d = Math.hypot(rx, rz);
      const nx = d ? rx / d : 1,
        nz = d ? rz / d : 0;
      const correction = radius - d - (nx * dx + nz * dz);
      dx += nx * correction;
      dz += nz * correction;
    }
    p.x += dx;
    p.z += dz;
    this.clamp(p);
    this.pace =
      distance > 0 ? Math.min(1, Math.hypot(p.x - x, p.z - z) / distance) : 0;
  }

  clamp(p: Position) {
    const d = Math.hypot(p.x, p.z);
    if (d > ARENA_RADIUS - PLAYER_MARGIN) {
      p.x *= (ARENA_RADIUS - PLAYER_MARGIN) / d;
      p.z *= (ARENA_RADIUS - PLAYER_MARGIN) / d;
    }
  }

  stop() {
    this.pace = 0;
    this.x = this.z = 0;
  }

  steer(x: number, z: number, dt: number) {
    const length = Math.hypot(x, z);
    if (!length) return this.stop();
    const scale = 1 / Math.max(1, length);
    const turn = this.x * x + this.z * z;
    const blend = turn < 0 ? 1 : -Math.expm1(-39 * dt);
    this.x += (x * scale - this.x) * blend;
    this.z += (z * scale - this.z) * blend;
  }
}
