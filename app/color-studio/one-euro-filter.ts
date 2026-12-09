// One Euro Filter (Casiez et al.) for jitter-free, low-lag real-time face landmark smoothing.
// Runs 100% in the browser on all 478 MediaPipe Face Landmarker points.

class LowPassFilter {
  private y = 0;
  private s = 0;
  private initialized = false;

  filter(value: number, alpha: number) {
    if (!this.initialized) {
      this.initialized = true;
      this.y = value;
      this.s = value;
      return value;
    }
    this.s = alpha * value + (1 - alpha) * this.s;
    this.y = value;
    return this.s;
  }

  lastRaw() {
    return this.y;
  }

  hasLast() {
    return this.initialized;
  }
}

class OneEuroScalar {
  private x = new LowPassFilter();
  private dx = new LowPassFilter();

  constructor(
    private minCutoff: number,
    private beta: number,
    private dCutoff: number
  ) {}

  private alpha(cutoff: number, dt: number) {
    const tau = 1 / (2 * Math.PI * cutoff);
    return 1 / (1 + tau / dt);
  }

  filter(value: number, dt: number) {
    const dValue = this.x.hasLast() ? (value - this.x.lastRaw()) / dt : 0;
    const edValue = this.dx.filter(dValue, this.alpha(this.dCutoff, dt));
    const cutoff = this.minCutoff + this.beta * Math.abs(edValue);
    return this.x.filter(value, this.alpha(cutoff, dt));
  }
}

export type Point2D = { x: number; y: number; z?: number };

export class LandmarkSmoother {
  private filters: [OneEuroScalar, OneEuroScalar][] = [];
  private lastTs = 0;

  constructor(
    private minCutoff = 1.6,
    private beta = 0.02,
    private dCutoff = 1.0
  ) {}

  reset() {
    this.filters = [];
    this.lastTs = 0;
  }

  smooth(landmarks: Point2D[], timestampMs: number): Point2D[] {
    if (!landmarks.length) return landmarks;
    if (this.filters.length !== landmarks.length || (this.lastTs > 0 && timestampMs - this.lastTs > 400)) {
      this.filters = landmarks.map(() => [
        new OneEuroScalar(this.minCutoff, this.beta, this.dCutoff),
        new OneEuroScalar(this.minCutoff, this.beta, this.dCutoff),
      ]);
      this.lastTs = timestampMs;
    }
    const dt = Math.max(1 / 120, Math.min(0.1, (timestampMs - this.lastTs) / 1000 || 1 / 30));
    this.lastTs = timestampMs;

    return landmarks.map((pt, i) => {
      const [fx, fy] = this.filters[i];
      return {
        x: fx.filter(pt.x, dt),
        y: fy.filter(pt.y, dt),
        z: pt.z,
      };
    });
  }
}
