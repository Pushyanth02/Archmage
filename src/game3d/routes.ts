import type { RNG } from "./content";
import { ARENA_RADIUS } from "./arena-config";

export const routeNames = {
  causeway: "Broken Causeway",
  courts: "Ring of Courtyards",
  grove: "Split Grove",
};
export type RouteKind = keyof typeof routeNames;
export type Point = { x: number; z: number };
export type RoutePlan = {
  kind: RouteKind;
  paths: Point[][];
  obstacles: (Point & { r: number })[];
};

/** Reserve space for a charging boss as well as a player along every segment. */
export const ROUTE_CLEARANCE = 2.7;
function nearSegment(p: Point, a: Point, b: Point, gap: number) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t) < gap;
}

/** Design in local space, rotate the entire network once, then fit ruins
 * into the pockets between paths. All dimensions are fractions of the arena. */
export function planRoutes(kind: RouteKind, rng: RNG, extended = false): RoutePlan {
  const turn = rng.range(0, 2 * Math.PI);
  const c = Math.cos(turn), s = Math.sin(turn);
  const point = (x: number, z: number): Point => ({
    x: (x * c - z * s) * ARENA_RADIUS,
    z: (x * s + z * c) * ARENA_RADIUS,
  });
  const center = point(0, 0);
  const paths: Point[][] = [];
  const sites: Point[] = [];
  if (kind === "causeway") {
    const bend = rng.range(0.09, 0.17);
    for (const side of [-1, 1]) {
      const fork = point(side * bend, side * 0.44);
      paths.push([center, fork, point(0, side * 0.92)]);
      const landing = point(side * 0.75, side * 0.4);
      paths.push([fork, landing]);
      // Bypass the narrow fork by taking the longer outside bank.
      if (extended) paths.push([landing, point(side * 0.55, side * 0.02), center]);
      for (const bank of [-1, 1]) {
        sites.push(point(side * bend * 0.5 + bank * 0.15, side * 0.23));
        sites.push(point(side * bend * 0.5 + bank * 0.16, side * 0.65));
      }
    }
  } else if (kind === "courts") {
    const radius = rng.range(0.46, 0.55);
    const ring: Point[] = [];
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      const radial = (d: number) => point(d * Math.cos(a), d * Math.sin(a));
      const court = radial(radius);
      ring.push(court);
      if (i % 2 === 0) paths.push([center, court, radial(0.92)]);
      else {
        // Enter the ring from a flank without crossing either ruin.
        if (extended) {
          const flank = (i - 1) * Math.PI / 4;
          paths.push([court, point(0.92 * Math.cos(flank), 0.92 * Math.sin(flank))]);
        }
        sites.push(radial(0.28));
        sites.push(radial(0.7));
      }
    }
    paths.push([...ring, ring[0]]);
  } else {
    const split = rng.range(0.26, 0.34);
    // Cross between the two trees on either side of a blocked center.
    if (extended) {
      for (const bank of [-1, 1]) paths.push([point(-0.48, bank * split), point(0.48, bank * split)]);
    }
    for (const side of [-1, 1]) {
      const fork = point(side * 0.2, 0);
      paths.push([center, fork]);
      sites.push(point(side * 0.49, 0), point(side * 0.68, 0));
      for (const bank of [-1, 1]) {
        paths.push([fork, point(side * 0.48, bank * split), point(side * 0.78, bank * 0.44)]);
        sites.push(point(side * 0.21, bank * 0.47));
      }
    }
  }
  const obstacles: RoutePlan["obstacles"] = [];
  for (const site of sites) {
    const r = rng.range(1.55, 2.25);
    for (let attempt = 0; attempt < 8; attempt++) {
      const p = { x: site.x + rng.range(-1.1, 1.1), z: site.z + rng.range(-1.1, 1.1), r };
      const d = Math.hypot(p.x, p.z);
      if (d - r < 9 || d + r > ARENA_RADIUS - 6) continue;
      if (obstacles.some(o => Math.hypot(o.x - p.x, o.z - p.z) < r + o.r + 2 * ROUTE_CLEARANCE)) continue;
      if (paths.some(path => path.some((b, i) => i && nearSegment(p, path[i - 1], b, r + ROUTE_CLEARANCE)))) continue;
      obstacles.push(p);
      break;
    }
  }
  return { kind, paths, obstacles };
}
