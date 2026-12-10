/**
 * Grain geometry: radial Fourier outlines.
 *   r(θ) = R [1 + Σ_{k=2..5} a_k cos(kθ + φ_k)]
 * Every outline is sampled at exactly GRAIN_POINTS points so any grain can
 * morph into any other. Self-contained (no imports) so the Node build
 * script can load it directly.
 */
export const GRAIN_POINTS = 48;

export type GrainShape = {
  id: string;
  group: 'rounded' | 'elongated' | 'faceted';
  /** Amplitudes a2..a5 */
  a: [number, number, number, number];
  /** Phases φ2..φ5 (radians) */
  phi: [number, number, number, number];
};

/** Deterministic PRNG (mulberry32). */
export function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeShape(n: number): GrainShape {
  const r = rng(1000 + n);
  const between = (lo: number, hi: number) => lo + (hi - lo) * r();
  const phi: GrainShape['phi'] = [between(0, Math.PI), between(0, 2 * Math.PI), between(0, 2 * Math.PI), between(0, 2 * Math.PI)];
  if (n <= 4) return {id: `G0${n}`, group: 'rounded', a: [between(0.03, 0.06), between(0.02, 0.03), between(0.01, 0.015), between(0.005, 0.01)], phi};
  if (n <= 8) return {id: `G0${n}`, group: 'elongated', a: [between(0.1, 0.14), between(0.015, 0.02), between(0.005, 0.01), between(0.004, 0.006)], phi};
  return {id: n < 10 ? `G0${n}` : `G${n}`, group: 'faceted', a: [between(0.03, 0.08), between(0.03, 0.045), between(0.015, 0.022), between(0.008, 0.012)], phi};
}

/** Fixed catalogue G01–G12. */
export const SHAPES: GrainShape[] = Array.from({length: 12}, (_, i) => makeShape(i + 1));
export const SIZE_CLASSES = [0.7, 1.0, 1.3] as const;

export function radiusAt(shape: GrainShape, theta: number): number {
  let s = 1;
  for (let k = 2; k <= 5; k++) s += shape.a[k - 2] * Math.cos(k * theta + shape.phi[k - 2]);
  return s;
}

/** Outline points for a unit-radius grain (R = 1), counter-clockwise from θ = 0. */
export function grainPoints(shape: GrainShape, n = GRAIN_POINTS): [number, number][] {
  return Array.from({length: n}, (_, i) => {
    const t = (2 * Math.PI * i) / n;
    const r = radiusAt(shape, t);
    return [r * Math.cos(t), r * Math.sin(t)];
  });
}

export function radiusStats(shape: GrainShape): {mean: number; max: number; min: number} {
  const rs = Array.from({length: 360}, (_, i) => radiusAt(shape, (i * Math.PI) / 180));
  return {mean: rs.reduce((p, q) => p + q, 0) / rs.length, max: Math.max(...rs), min: Math.min(...rs)};
}

/** Closed smooth path through points (uniform Catmull–Rom → cubic Bézier). */
export function closedPath(pts: [number, number][], digits = 2): string {
  const n = pts.length;
  const f = (v: number) => +v.toFixed(digits);
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + 'Z';
}

/** Open smooth path through points (Catmull–Rom with duplicated end points). */
export function openPath(pts: [number, number][], digits = 1): string {
  const n = pts.length;
  const f = (v: number) => +v.toFixed(digits);
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(i - 1, 0)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(i + 2, n - 1)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}

/** Aspect ratio of the outline (max / min caliper width over 180 directions). */
export function aspectRatio(shape: GrainShape): number {
  const pts = grainPoints(shape, 360);
  let lo = Infinity, hi = 0;
  for (let i = 0; i < 180; i++) {
    const a = (i * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
    const proj = pts.map(([x, y]) => x * c + y * s);
    const w = Math.max(...proj) - Math.min(...proj);
    lo = Math.min(lo, w); hi = Math.max(hi, w);
  }
  return hi / lo;
}

/** True if the sampled outline is convex (all turns the same sign). */
export function isConvex(shape: GrainShape): boolean {
  const p = grainPoints(shape, 180);
  const n = p.length;
  for (let i = 0; i < n; i++) {
    const a = p[i], b = p[(i + 1) % n], c = p[(i + 2) % n];
    if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) <= 0) return false;
  }
  return true;
}
