/**
 * 3D geotechnical scenes as grain clouds, shared by the homepage hero and CRAFT.
 * Schematic: proportions are chosen for legibility, not to scale.
 */
import {Mcompression, Mextension} from '../models/mohrCoulomb';
import {TAU, arrow, box, compose, curve, cylinder, disc, many, rad, rect, segment, type Form, type G, type Rng} from './sample';

/* ---------- slope on a circular slip surface ---------- */
// Crest y = 0.45 for x < −0.35; toe y = −0.35 for x > 0.35. The slip circle
// (centre (0.5, 0.75), radius through the toe) cuts the crest behind its edge.
export const SLOPE = (() => {
  const centre: [number, number] = [0.5, 0.75], toe: [number, number] = [0.35, -0.35];
  const radius = Math.hypot(toe[0] - centre[0], toe[1] - centre[1]);
  const crestX = centre[0] - Math.sqrt(radius * radius - (0.45 - centre[1]) ** 2);
  return {centre, radius, toe, crestX, crestY: 0.45};
})();
const profile = (x: number) => (x < -0.35 ? 0.45 : x > 0.35 ? -0.35 : 0.45 - (x + 0.35) * (0.8 / 0.7));

export function slope(name: string, N: number, r: Rng, failed: boolean): Form {
  const {centre: C, radius: R, crestX} = SLOPE, Z = 0.62, base = -0.85;
  const a0 = Math.atan2(SLOPE.crestY - C[1], crestX - C[0]), a1 = Math.atan2(SLOPE.toe[1] - C[1], SLOPE.toe[0] - C[0]);
  // the mass above the slip surface rotates a little about the centre
  const move = (x: number, y: number, z: number): [number, number] => {
    if (!failed || Math.hypot(x - C[0], y - C[1]) > R) return [x, y];
    const d = 0.07 + 0 * z, c = Math.cos(d), s = Math.sin(d), dx = x - C[0], dy = y - C[1];
    return [C[0] + dx * c - dy * s, C[1] + dx * s + dy * c];
  };
  const surface = (w: number) => (n: number) => many(n, () => { const x = -1.1 + 2.2 * r(), z = (r() * 2 - 1) * Z, [X, Y] = move(x, profile(x), z); return [X, Y, z, w] as G; });
  const face = (n: number) => many(n, () => { const x = -1.1 + 2.2 * r(), y = base + (0.45 - base) * r(); if (y > profile(x)) return null; const [X, Y] = move(x, y, 0); return [X, Y, Z, 0.28] as G; });
  const slip = (n: number) => many(n, () => { const a = a0 + (a1 - a0) * r(), z = (r() * 2 - 1) * Z; return [C[0] + R * Math.cos(a), C[1] + R * Math.sin(a), z, 1] as G; });
  const edges = (n: number) => [
    ...curve(r, n / 2, t => { const x = -1.1 + 2.2 * t, [X, Y] = move(x, profile(x), 0); return [X, Y, Z]; }, 1),
    ...curve(r, n / 2, t => [-1.1 + 2.2 * t, base, Z], 0.6),
  ];
  return compose(name, N, r, [
    [0.36, surface(0.5)], [0.22, face], [0.28, slip], [0.08, edges],
    [0.06, n => failed ? arrow(r, n, [-0.75, 0.75, 0], [-0.05, 0.15, 0]) : curve(r, n, segment([crestX, 0.45, -Z], [crestX, 0.45, Z]), 0.9)],
  ]);
}

/* ---------- shallow footing with pressure bulbs ---------- */
export function footing(name: string, N: number, r: Rng, a = 0.3): Form {
  const bulb = (D: number) => (n: number) => many(n, () => {
    const c = (D * D - a * a) / (2 * D), R = D - c, d = D * r(), rho = Math.sqrt(Math.max(R * R - (c - d) ** 2, 0)), t = r() * TAU;
    return [rho * Math.cos(t), -d, rho * Math.sin(t), 0.72] as G;
  });
  return compose(name, N, r, [
    [0.22, n => rect(r, n, [-1.1, 0, -1.1], [2.2, 0, 0], [0, 0, 2.2], 0.32, (u, v) => Math.hypot(u - 0.5, v - 0.5) > 0.16)],
    [0.11, n => box(r, n, [0, 0.06, 0], [a, 0.06, a], 1)],
    [0.06, n => cylinder(r, n, [0, 0, 0], 0.07, 0.07, 0.12, 0.55, 1)],
    [0.04, n => arrow(r, n, [0, 1.0, 0], [0, 0.62, 0])],
    [0.15, bulb(0.42)], [0.17, bulb(0.8)], [0.2, bulb(1.25)],
    [0.05, n => curve(r, n, t => [Math.cos(t * TAU) * a * 1.02, 0.001, Math.sin(t * TAU) * a * 1.02], 0.8)],
  ]);
}

/* ---------- liquefaction ---------- */
export function liquefaction(name: string, N: number, r: Rng): Form {
  const Z = 0.6, tilt = rad(7);
  const boil = (x: number, z: number) => 0.06 * Math.max(0, 1 - Math.hypot(x - 0.55, z - 0.1) / 0.16);
  return compose(name, N, r, [
    [0.16, n => many(n, () => { const x = -1.1 + 2.2 * r(), z = (r() * 2 - 1) * Z; if (x > -0.75 && x < -0.15 && Math.abs(z) < 0.28) return null; return [x, boil(x, z), z, 0.45] as G; })],
    [0.08, n => rect(r, n, [-1.1, -0.25, Z], [2.2, 0, 0], [0, 0.25, 0], 0.5)],
    [0.16, n => rect(r, n, [-1.1, -0.78, Z], [2.2, 0, 0], [0, 0.48, 0], 0.22).map(p => [p[0] + (r() - 0.5) * 0.03, p[1] + (r() - 0.5) * 0.03, p[2] + (r() - 0.5) * 0.04, p[3]] as G)],
    [0.08, n => rect(r, n, [-1.1, -1.02, Z], [2.2, 0, 0], [0, 0.2, 0], 0.55)],
    [0.05, n => curve(r, n, t => { const x = -1.1 + 2.2 * (Math.floor(t * 30) % 2 ? t : Math.min(t + 1 / 30, 1)); return [x, -0.3, Z + 0.001]; }, 1)],
    [0.24, n => box(r, n, [-0.45, 0.2, 0], [0.24, 0.32, 0.24], 0.92, -tilt).map(p => [p[0], p[1] - 0.12, p[2], p[3]] as G)],
    [0.05, n => curve(r, n, t => [0.55 + 0.01 * Math.sin(t * 25), -0.3 + 0.32 * t, Z], 1)],
    [0.04, n => disc(r, n, [0.55, 0.03, 0.1], 0, 0.14, 0.9)],
    [0.06, n => curve(r, n, t => [-1.1 + 2.2 * t, -1.1 + 0.035 * Math.sin(t * TAU * 7), Z], 1)],
    [0.08, n => curve(r, n, t => [-1.1 + 2.2 * t, 0, Z], 0.9)],
  ]);
}

/* ---------- three Mohr circles of a 3D stress state, with a Mohr–Coulomb envelope ---------- */
export const MOHR = (() => {
  const s3 = -0.5, s2 = -0.05, s1 = 0.75, x0 = -1.0, base = -0.55;
  const c = (s1 + s3) / 2, R = (s1 - s3) / 2, phi = Math.asin(R / (c - x0));
  return {s1, s2, s3, x0, base, c, R, phi};
})();
export function mohr(name: string, N: number, r: Rng): Form {
  const {s1, s2, s3, x0, base, c, R, phi} = MOHR;
  const circ = (a: number, b: number, w: number) => (n: number) => curve(r, n, t => [(a + b) / 2 + ((b - a) / 2) * Math.cos(Math.PI * t), base + ((b - a) / 2) * Math.sin(Math.PI * t), 0], w, 0.006);
  const tx = c - R * Math.sin(phi);
  const ring = (x: number, y: number, a: number, b: number) => Math.hypot(x - (a + b) / 2, y - base) < (b - a) / 2;
  return compose(name, N, r, [
    [0.24, circ(s3, s1, 1)], [0.1, circ(s3, s2, 0.85)], [0.14, circ(s2, s1, 0.85)],
    [0.24, n => many(n, () => { const x = s3 + (s1 - s3) * r(), y = base + R * r(); return ring(x, y, s3, s1) && !ring(x, y, s3, s2) && !ring(x, y, s2, s1) ? [x, y, (r() - 0.5) * 0.04, 0.3] as G : null; })],
    [0.14, n => curve(r, n, t => [x0 + (tx - x0 + 0.5) * t, base + (tx - x0 + 0.5) * t * Math.tan(phi), 0], 1)],
    [0.09, n => curve(r, n, t => [x0 + 2.05 * t, base, 0], 0.7)],
    [0.05, n => curve(r, n, t => [x0 + 0.05, base - 0.04 + 1.0 * t, 0], 0.7)],
  ]);
}

/* ---------- constitutive surfaces in principal stress space ---------- */
// (P, B, C): P = √3·p′ along the hydrostatic axis (drawn along x); (B, C) the deviatoric radius ρ = √(2/3)·q at Lode angle θ.
const SQ3 = Math.sqrt(3), K23 = Math.sqrt(2 / 3);
const toXYZ = (P: number, B: number, C: number, w: number): G => [P - 0.85, B, C, w];
const axes = (r: Rng, n: number): G[] => ([[1 / SQ3, 2 / Math.sqrt(6), 0], [1 / SQ3, -1 / Math.sqrt(6), 1 / Math.SQRT2], [1 / SQ3, -1 / Math.sqrt(6), -1 / Math.SQRT2]] as const)
  .flatMap(d => curve(r, n / 3, t => { const s = t * 1.2; const g = toXYZ(d[0] * s, d[1] * s, d[2] * s, 0); return [g[0], g[1], g[2]]; }, 0.65, 0.004));
const hydro = (r: Rng, n: number) => curve(r, n, t => { const g = toXYZ(t * 1.95, 0, 0, 0); return [g[0], g[1], g[2]]; }, 0.8, 0.004);

/** Mohr–Coulomb, c′ = 0: hexagonal pyramid; compression and extension radii from Mc(φ′) and Me(φ′). */
export function mohrCoulomb3D(name: string, N: number, r: Rng, phiDeg = 30): Form {
  const rcC = K23 * Mcompression(phiDeg), rcE = K23 * Mextension(phiDeg);
  const hexR = (th: number): [number, number] => {
    const k = Math.floor(th / (Math.PI / 3)) % 6, f = th / (Math.PI / 3) - Math.floor(th / (Math.PI / 3));
    const r0 = k % 2 ? rcE : rcC, r1 = k % 2 ? rcC : rcE, a0 = (k * Math.PI) / 3, a1 = a0 + Math.PI / 3;
    return [r0 * Math.cos(a0) + (r1 * Math.cos(a1) - r0 * Math.cos(a0)) * f, r0 * Math.sin(a0) + (r1 * Math.sin(a1) - r0 * Math.sin(a0)) * f];
  };
  const pt = (pm: number, th: number, w: number) => { const [b, c] = hexR(th); return toXYZ(SQ3 * pm, b * pm, c * pm, w); };
  return compose(name, N, r, [
    [0.32, n => many(n, () => pt(Math.sqrt(r()), r() * TAU, 0.4))],
    [0.24, n => [0.5, 1].flatMap(pm => many(n / 2, () => pt(pm, r() * TAU, 1)))],
    [0.2, n => many(n, () => pt(r(), Math.floor(r() * 6) * (Math.PI / 3) + 1e-6, 1))],
    [0.1, n => hydro(r, n)], [0.08, n => axes(r, n)],
  ]);
}

/** Modified Cam-Clay: ellipsoid ρ = √(2/3)·M·√(p′(p′c − p′)), with the critical state cone ρ = √(2/3)·M·p′. */
export function camClay3D(name: string, N: number, r: Rng, M = 1.2): Form {
  const rho = (pm: number) => K23 * M * Math.sqrt(Math.max(pm * (1 - pm), 0));
  const pt = (pm: number, th: number, w: number) => toXYZ(SQ3 * pm, rho(pm) * Math.cos(th), rho(pm) * Math.sin(th), w);
  return compose(name, N, r, [
    [0.34, n => many(n, () => { const pm = r(); return r() < rho(pm) / rho(0.5) ? pt(pm, r() * TAU, 0.4) : null; })],
    [0.21, n => [0.2, 0.5, 0.8].flatMap(pm => many(n / 3, () => pt(pm, r() * TAU, 1)))],
    [0.2, n => [0, 0.5, 1, 1.5].flatMap(k => many(n / 4, () => pt(r(), k * Math.PI, 1)))],
    [0.08, n => [0, 1, 2, 3, 4, 5].flatMap(k => curve(r, n / 6, t => { const pm = t * 0.8, th = (k * Math.PI) / 3, g = toXYZ(SQ3 * pm, K23 * M * pm * Math.cos(th), K23 * M * pm * Math.sin(th), 0); return [g[0], g[1], g[2]]; }, 0.5, 0.004))],
    [0.09, n => hydro(r, n)], [0.08, n => axes(r, n)],
  ]);
}
