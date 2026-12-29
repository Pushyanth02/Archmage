import { GAME_VERSION } from "./content";
import { modes, type Mode } from "./trials";

// Fixed storage. No events, timestamps, room IDs, seeds or user-provided strings.
export class RunTimings {
  private frames = new Float32Array(240);
  private count = 0;
  private consecutive = false;

  constructor(private readonly mode: Mode) {}

  frame(ms: number, active: boolean) {
    if (active && this.consecutive && Number.isFinite(ms) && ms > 0) {
      this.frames[this.count++ % this.frames.length] = Math.min(ms, 60000);
    }
    this.consecutive = active;
  }

  report(coarse: boolean, narrow: boolean) {
    const values = this.frames.slice(0, this.count).sort();
    const samples = values.length;
    const quantile = (q: number) => samples ? Math.round(values[Math.ceil(q * samples) - 1]) : null;
    return {
      version: GAME_VERSION,
      input: coarse ? "coarse" : "fine",
      viewport: narrow ? "compact" : "wide",
      mode: Object.hasOwn(modes, this.mode) ? this.mode : "unknown",
      samples,
      medianMs: quantile(0.5),
      p95Ms: quantile(0.95),
      worstMs: quantile(1),
    };
  }
}

export function reportPreview(timings?: RunTimings) {
  const report = timings?.report(matchMedia("(pointer: coarse)").matches, innerWidth < 900);
  return JSON.stringify(report ?? { version: GAME_VERSION, samples: 0 }, null, 2);
}
