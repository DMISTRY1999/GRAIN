/**
 * Point samplers for 3D grain figures. Every figure is a list of grains
 * [x, y, z, w]: y is up, the figure sits roughly inside [-1.2, 1.2]³, and w
 * (0–1) is the grain's weight, drawn as darker and slightly larger.
 */
/** x, y, z, weight, then an optional tag (which part of the figure) and parameter (e.g. position along a path). */
export type G = [number, number, number, number, number?, number?];
export type Rng = () => number;
/**
 * Motion during a form's hold: writes the grain's moved position and weight into
 * `out` [x, y, z, w]. `t` runs 0 → 1 over the hold; `ms` is the clock, for cyclic motion.
 */
export type Motion = (p: G, i: number, t: number, ms: number, out: number[]) => void;
export type Form = {name: string; pts: G[]; holdMs?: number; motion?: Motion};

export function rng(seed: number): Rng {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const TAU = Math.PI * 2;
export const rad = (d: number) => (d * Math.PI) / 180;
type V3 = [number, number, number];

/** n grains from a generator that may reject (return null). */
export function many(n: number, f: () => G | null, tries = 40): G[] {
  const out: G[] = [];
  let k = 0;
  while (out.length < n && k++ < n * tries) { const p = f(); if (p) out.push(p); }
  return out;
}

/** Grains scattered along a 3D curve. */
export const curve = (r: Rng, n: number, f: (t: number) => V3, w = 1, jit = 0.008): G[] =>
  many(n, () => { const [x, y, z] = f(r()); return [x + (r() - 0.5) * jit, y + (r() - 0.5) * jit, z + (r() - 0.5) * jit, w]; });

export const segment = (A: V3, B: V3) => (t: number): V3 => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t];

/** Polyline through points, by arc length. */
export function path(pts: V3[]) {
  const L = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
  const len = L[L.length - 1];
  return (t: number): V3 => {
    const d = t * len;
    let i = 1;
    while (i < L.length - 1 && L[i] < d) i++;
    const f = (d - L[i - 1]) / (L[i] - L[i - 1] || 1), A = pts[i - 1], B = pts[i];
    return [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f];
  };
}

/** Rectangle spanned from origin O by edges U and V. */
export const rect = (r: Rng, n: number, O: V3, U: V3, V: V3, w: number, keep: (a: number, b: number) => boolean = () => true): G[] =>
  many(n, () => { const a = r(), b = r(); if (!keep(a, b)) return null; return [O[0] + U[0] * a + V[0] * b, O[1] + U[1] * a + V[1] * b, O[2] + U[2] * a + V[2] * b, w]; });

/** Surface of an axis-aligned box. */
export function box(r: Rng, n: number, c: V3, h: V3, w: number, rot = 0): G[] {
  const areas = [h[1] * h[2], h[1] * h[2], h[0] * h[2], h[0] * h[2], h[0] * h[1], h[0] * h[1]], tot = areas.reduce((a, b) => a + b);
  const cr = Math.cos(rot), sr = Math.sin(rot);
  return many(n, () => {
    let q = r() * tot, f = 0;
    while (q > areas[f]) { q -= areas[f]; f++; }
    const p: V3 = [(r() * 2 - 1) * h[0], (r() * 2 - 1) * h[1], (r() * 2 - 1) * h[2]];
    const ax = f >> 1, sg = f & 1 ? 1 : -1;
    p[ax] = sg * h[ax];
    // rotate about z (a tilt in the x–y plane)
    return [c[0] + p[0] * cr - p[1] * sr, c[1] + p[0] * sr + p[1] * cr, c[2] + p[2], w];
  });
}

/** Side of a vertical cylinder (radius may vary with height). */
export const cylinder = (r: Rng, n: number, c: V3, rad0: number, rad1: number, y0: number, y1: number, w: number): G[] =>
  many(n, () => { const t = r(), a = r() * TAU, rr = rad0 + (rad1 - rad0) * t; return [c[0] + rr * Math.cos(a), y0 + (y1 - y0) * t, c[2] + rr * Math.sin(a), w]; });

/** Horizontal disc or annulus. */
export const disc = (r: Rng, n: number, c: V3, r0: number, r1: number, w: number): G[] =>
  many(n, () => { const rr = Math.sqrt(r0 * r0 + (r1 * r1 - r0 * r0) * r()), a = r() * TAU; return [c[0] + rr * Math.cos(a), c[1], c[2] + rr * Math.sin(a), w]; });

export const sphere = (r: Rng, n: number, c: V3, R: number, w: number): G[] =>
  many(n, () => { const u = r() * 2 - 1, a = r() * TAU, s = Math.sqrt(1 - u * u); return [c[0] + R * s * Math.cos(a), c[1] + R * u, c[2] + R * s * Math.sin(a), w]; });

/** Tube around a 3D path. */
export function tube(r: Rng, n: number, f: (t: number) => V3, R: number, w: number): G[] {
  return many(n, () => {
    const t = r(), p = f(t), q = f(Math.min(t + 0.003, 1)), p0 = t > 0.997 ? f(t - 0.003) : p;
    let d: V3 = t > 0.997 ? [p[0] - p0[0], p[1] - p0[1], p[2] - p0[2]] : [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
    const l = Math.hypot(...d) || 1; d = [d[0] / l, d[1] / l, d[2] / l];
    // two normals: one in the x–y plane, and z
    const n1: V3 = [-d[1], d[0], 0], a = r() * TAU;
    return [p[0] + R * (n1[0] * Math.cos(a)), p[1] + R * (n1[1] * Math.cos(a)), p[2] + R * Math.sin(a), w];
  });
}

/** Arrow (shaft and two barbs) from A to B. */
export function arrow(r: Rng, n: number, A: V3, B: V3, w = 1): G[] {
  const d: V3 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l = Math.hypot(...d), u: V3 = [d[0] / l, d[1] / l, d[2] / l];
  const side: V3 = Math.abs(u[1]) > 0.9 ? [1, 0, 0] : [-u[1], u[0], 0], h = Math.min(0.12, l * 0.35);
  const b1: V3 = [B[0] - u[0] * h + side[0] * h * 0.6, B[1] - u[1] * h + side[1] * h * 0.6, B[2]];
  const b2: V3 = [B[0] - u[0] * h - side[0] * h * 0.6, B[1] - u[1] * h - side[1] * h * 0.6, B[2]];
  return [...curve(r, n * 0.6, segment(A, B), w, 0.004), ...curve(r, n * 0.2, segment(B, b1), w, 0.004), ...curve(r, n * 0.2, segment(B, b2), w, 0.004)];
}

/** Exactly N grains, sorted along x so that morphs sweep across the figure. */
export function finish(name: string, pts: G[], N: number, r: Rng): Form {
  const out = pts.slice(0, N);
  while (out.length < N) out.push([...out[Math.floor(r() * out.length)]] as G);
  out.sort((a, b) => a[0] - b[0]);
  return {name, pts: out};
}

/** Builds a form from parts given as fractions of N. */
export function compose(name: string, N: number, r: Rng, parts: ([number, (n: number) => G[]] | [number, (n: number) => G[], number])[]): Form {
  const pts: G[] = [];
  for (const [frac, f, tag] of parts) for (const p of f(Math.round(frac * N))) { if (tag !== undefined) p[4] = tag; pts.push(p); }
  return finish(name, pts, N, r);
}

/**
 * Grains that spell a line of text (an equation), lying in the x–y plane.
 * Needs a browser canvas; returns no grains elsewhere (e.g. in tests).
 */
export function text(r: Rng, n: number, str: string, centre: V3, height: number, w = 0.95): G[] {
  if (typeof document === 'undefined') return [];
  const c = document.createElement('canvas'), px = 64;
  const g = c.getContext('2d', {willReadFrequently: true});
  if (!g) return [];
  g.font = `italic ${px}px Georgia, 'Times New Roman', serif`;
  const tw = Math.ceil(g.measureText(str).width) + 8;
  c.width = tw; c.height = Math.ceil(px * 1.4);
  g.font = `italic ${px}px Georgia, 'Times New Roman', serif`;
  g.fillStyle = '#000'; g.textBaseline = 'middle';
  g.fillText(str, 4, c.height / 2);
  const data = g.getImageData(0, 0, c.width, c.height).data, ink: number[] = [];
  for (let i = 3; i < data.length; i += 4) if (data[i] > 128) ink.push((i - 3) / 4);
  if (!ink.length) return [];
  const s = height / px;
  return Array.from({length: Math.round(n)}, (): G => {
    const k = ink[Math.floor(r() * ink.length)], x = k % c.width, y = Math.floor(k / c.width);
    return [centre[0] + (x - c.width / 2) * s, centre[1] - (y - c.height / 2) * s, centre[2], w];
  });
}

/** Edges of a box (centre c, half-sizes h), mapped through `place`. */
export function boxEdges(r: Rng, n: number, c: V3, h: V3, w: number, place: (p: V3) => V3 = p => p): G[] {
  const E: [V3, V3][] = [];
  const v = (i: number): V3 => [c[0] + (i & 1 ? h[0] : -h[0]), c[1] + (i & 2 ? h[1] : -h[1]), c[2] + (i & 4 ? h[2] : -h[2])];
  for (let i = 0; i < 8; i++) for (const b of [1, 2, 4]) if (!(i & b)) E.push([v(i), v(i | b)]);
  const len = E.map(([A, B]) => Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2])), tot = len.reduce((a, b) => a + b);
  return E.flatMap(([A, B], k) => curve(r, (n * len[k]) / tot, t => place(segment(A, B)(t)), w, 0.006));
}

/** Smooth step from 0 at a to 1 at b. */
export const smooth = (a: number, b: number, t: number) => { const x = Math.min(Math.max((t - a) / (b - a), 0), 1); return x * x * (3 - 2 * x); };
/** Rotates (x, y) about (cx, cy) by angle a. */
export const rot2 = (x: number, y: number, cx: number, cy: number, a: number): [number, number] => {
  const c = Math.cos(a), s = Math.sin(a), dx = x - cx, dy = y - cy;
  return [cx + dx * c - dy * s, cy + dx * s + dy * c];
};
