/** Easing and interpolation used by every GRAIN scene (no dependencies). */

/** CSS-style cubic-bezier(x1, y1, x2, y2) easing, solved by Newton + bisection. */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number): (t: number) => number {
  const bx = (t: number) => 3 * x1 * t * (1 - t) ** 2 + 3 * x2 * t * t * (1 - t) + t ** 3;
  const by = (t: number) => 3 * y1 * t * (1 - t) ** 2 + 3 * y2 * t * t * (1 - t) + t ** 3;
  const dx = (t: number) => 3 * x1 * (1 - t) ** 2 + 6 * (x2 - x1) * t * (1 - t) + 3 * (1 - x2) * t * t;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 6; i++) {
      const d = dx(t);
      if (Math.abs(d) < 1e-6) break;
      t -= (bx(t) - x) / d;
    }
    if (t < 0 || t > 1 || Math.abs(bx(t) - x) > 1e-4) {
      let lo = 0, hi = 1;
      t = x;
      for (let i = 0; i < 30; i++) {
        if (bx(t) < x) lo = t; else hi = t;
        t = (lo + hi) / 2;
      }
    }
    return by(t);
  };
}

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Interpolate angles (degrees) along the shortest arc. */
export function lerpAngle(a: number, b: number, t: number): number {
  const d = ((((b - a) % 360) + 540) % 360) - 180;
  return a + d * t;
}

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

export type Timeline = {
  /** Total duration in ms. */
  total: number;
  /** Where we are: transition from `from` to `from + 1` at progress `p` (0..1, linear), or holding at `from`. */
  at(ms: number): {from: number; p: number; segMs: number};
};

/**
 * Timeline: hold(state0 = hold/2) → step → hold → step → … → final state.
 * `stagger` extends each step so staggered elements can finish.
 */
export function timeline(n: number, stepMs: number, holdMs: number, staggerMs: number): Timeline {
  const lead = n > 1 ? holdMs / 2 : 0;
  const seg = stepMs + staggerMs + holdMs;
  const total = n > 1 ? lead + (n - 1) * seg - holdMs : 0;
  return {
    total,
    at(ms: number) {
      if (n <= 1 || ms >= total) return {from: Math.max(n - 1, 0), p: 0, segMs: 0};
      if (ms < lead) return {from: 0, p: 0, segMs: 0};
      const k = Math.floor((ms - lead) / seg);
      const inSeg = ms - lead - k * seg;
      const move = stepMs + staggerMs;
      if (inSeg >= move) return {from: k + 1, p: 0, segMs: 0};
      return {from: k, p: inSeg / move, segMs: inSeg};
    },
  };
}
