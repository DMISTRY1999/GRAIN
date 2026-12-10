/**
 * Striped-surface engine shared by the QUEST, LUMEN and CRAFT figures.
 *
 * A figure is a fixed number of thin stripes. Each keyframe ("scene") maps every
 * stripe to a point in 3D, so any two scenes can be blended stripe by stripe.
 * A scene is built from bodies (a cylinder, a plane, a ring…); each body owns a
 * run of consecutive stripes.
 *
 * Coordinates: y is up, the figure sits roughly inside [-1.5, 1.5]³.
 */
export type Vec3 = [number, number, number];

/**
 * A body surface. `t` runs across the body's stripes (0 → 1, continuous, so a
 * stripe covers a small range of t), `v` runs along each stripe (0 → 1) and
 * `time` (ms) lets a body move, e.g. a turning rotor, and `s` (0 → 1) is the
 * position across the current stripe, for bodies that are a single stripe.
 */
export type BodyFn = (t: number, v: number, time: number, s: number) => Vec3;
export type Body = {n: number; f: BodyFn};
/** A keyframe: stripe index k, across-stripe s ∈ [0, 1], along-stripe v ∈ [0, 1]. */
export type Keyframe = (k: number, s: number, v: number, time: number) => Vec3;

export type FigureSpec = {
  /** Number of stripes, the same in every keyframe. */
  stripes: number;
  /** Stripe width as a fraction of its slot (the rest is the gap). */
  width: number;
  /** Samples along each stripe. */
  samples: number;
  keys: Keyframe[];
  /** Camera: base yaw and pitch (radians), and the amplitude of a slow yaw sway. */
  view: {yaw: number; pitch: number; sway: number};
  /** Per-keyframe hold (ms) after its morph; the last keyframe holds forever. */
  morphMs: number;
  holdMs: number;
  /** Optional points drawn as small node discs, with the keyframe they belong to. */
  nodes?: {key: number; points: Vec3[]};
};

/** Joins bodies into one keyframe. The bodies' stripe counts must add up to `stripes`. */
export function scene(bodies: Body[], stripes: number, width: number): Keyframe {
  const total = bodies.reduce((a, b) => a + b.n, 0);
  if (total !== stripes) throw new Error(`scene has ${total} stripes, expected ${stripes}`);
  const start: number[] = [];
  let acc = 0;
  for (const b of bodies) { start.push(acc); acc += b.n; }
  const owner: number[] = [];
  bodies.forEach((b, i) => { for (let j = 0; j < b.n; j++) owner.push(i); });
  return (k, s, v, time) => {
    const i = owner[k], b = bodies[i];
    return b.f((k - start[i] + s * width) / b.n, v, time, s);
  };
}

export const lerp3 = (a: Vec3, b: Vec3, f: number): Vec3 => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export const TAU = Math.PI * 2;

/** Which keyframes are showing at `elapsed` ms: blend from `i` to `i + 1` by `f`. */
export function timeline(spec: Pick<FigureSpec, 'keys' | 'morphMs' | 'holdMs'>, elapsed: number) {
  const seg = spec.morphMs + spec.holdMs, last = spec.keys.length - 2;
  const total = (spec.keys.length - 1) * seg - spec.holdMs;
  const e = Math.min(Math.max(elapsed, 0), total);
  const i = Math.min(Math.floor(e / seg), last);
  return {i, f: ease(Math.min((e - i * seg) / spec.morphMs, 1)), done: elapsed >= total, total};
}

/* ---------- body helpers ---------- */

/** Points along a polyline by arc length (2D, in a plane given by `place`). */
export function polyline(pts: [number, number][]) {
  const L = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const len = L[L.length - 1];
  return (v: number): [number, number, number, number] => {
    const d = v * len;
    let i = 1;
    while (i < L.length - 1 && L[i] < d) i++;
    const f = (d - L[i - 1]) / (L[i] - L[i - 1] || 1), A = pts[i - 1], B = pts[i], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1;
    return [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, (B[0] - A[0]) / l, (B[1] - A[1]) / l];
  };
}

/** Tube around a 2D path in the x–y plane; stripes are rings along the path. */
export function tubeRings(path: ReturnType<typeof polyline>, r: number, z = 0): BodyFn {
  return (t, v) => {
    const [x, y, tx, ty] = path(t), a = v * TAU, nx = -ty, ny = tx;
    return [x + nx * r * Math.cos(a), y + ny * r * Math.cos(a), z + r * Math.sin(a)];
  };
}

/** Sphere cut into rings along one axis. */
export const sphereRings = (c: Vec3, r: number): BodyFn => (t, v) => {
  const ph = Math.PI * (0.04 + 0.92 * t), a = v * TAU, rr = r * Math.sin(ph);
  return [c[0] + rr * Math.cos(a), c[1] + r * Math.cos(ph), c[2] + rr * Math.sin(a)];
};

/** Vertical cylinder with stripes running up its side (radius may taper). */
export const cylinderLong = (c: Vec3, r0: number, r1: number, y0: number, y1: number, turn = 0): BodyFn => (t, v) => {
  const a = t * TAU + turn, r = r0 + (r1 - r0) * v;
  return [c[0] + r * Math.cos(a), y0 + (y1 - y0) * v, c[2] + r * Math.sin(a)];
};

/** Vertical cylinder cut into horizontal rings. */
export const cylinderRings = (c: Vec3, r: (t: number) => number, y0: number, y1: number): BodyFn => (t, v) => {
  const a = v * TAU, rr = r(t);
  return [c[0] + rr * Math.cos(a), y0 + (y1 - y0) * t, c[2] + rr * Math.sin(a)];
};

/** Horizontal cylinder along x cut into rings (nacelle). */
export const cylinderX = (x0: number, x1: number, y: number, z: number, r: number): BodyFn => (t, v) => {
  const a = v * TAU;
  return [x0 + (x1 - x0) * t, y + r * Math.cos(a), z + r * Math.sin(a)];
};

/** Flat rectangle in a horizontal plane; stripes run along x. */
export const planeX = (x0: number, x1: number, z0: number, z1: number, y: (x: number, z: number) => number): BodyFn => (t, v) => {
  const x = x0 + (x1 - x0) * v, z = z0 + (z1 - z0) * t;
  return [x, y(x, z), z];
};

/** A straight ribbon from A to B whose width lies along `side`. */
export const ribbon = (A: Vec3, B: Vec3, side: Vec3, w: number): BodyFn => (t, v) => {
  const o = (t - 0.5) * w;
  return [A[0] + (B[0] - A[0]) * v + side[0] * o, A[1] + (B[1] - A[1]) * v + side[1] * o, A[2] + (B[2] - A[2]) * v + side[2] * o];
};
