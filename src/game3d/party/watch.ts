// A connected data channel says nothing about decoded video. Only count
// actual progress. Background tabs and deliberately frozen menus get grace.
export class StreamWatch {
  private frame = -1;
  private last: number;
  private attempts = 0;
  constructor(now: number) {
    this.last = now;
  }

  sample(now: number, frame: number | null, suspended: boolean) {
    if (frame !== null && frame !== this.frame) {
      this.frame = frame;
      this.last = now;
      this.attempts = 0;
      return "live";
    }
    if (suspended) this.last = now;
    if (now - this.last < (this.frame < 0 ? 18000 : 9500)) return "wait";
    if (this.attempts >= 2) return "stalled";
    this.last = now;
    this.attempts++;
    return "retry";
  }
}
