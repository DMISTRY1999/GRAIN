/**
 * 3D geotechnical scenes as grain clouds, shared by the homepage hero and CRAFT.
 * Each scene carries its own mechanism, played during the hold. Idealised and
 * schematic: proportions are chosen for legibility, not to scale.
 */
import {Mcompression, Mextension} from '../models/mohrCoulomb';
import {TAU, arrow, box, boxEdges, compose, curve, cylinder, many, rect, rot2, segment, smooth, text, type Form, type G, type Rng} from './sample';

type V3 = [number, number, number];
const copy = (p: G, out: number[]) => { out[0] = p[0]; out[1] = p[1]; out[2] = p[2]; out[3] = p[3]; };

/* ======================= slope failure on a circular slip surface ======================= */
// Crest y = 0.45 for x < −0.35; toe y = −0.35 for x > 0.35. The slip circle passes
// through the toe and cuts the crest behind its edge. During failure the mass above
// the circle rotates as a rigid body about the centre, so it slides along the circle.
export const SLOPE = (() => {
  const centre: [number, number] = [0.5, 0.75], toe: [number, number] = [0.35, -0.35];
  const radius = Math.hypot(toe[0] - centre[0], toe[1] - centre[1]);
  const crestX = centre[0] - Math.sqrt(radius * radius - (0.45 - centre[1]) ** 2);
  return {centre, radius, toe, crestX, crestY: 0.45, maxRotation: 0.17};
})();
const profile = (x: number) => (x < -0.35 ? 0.45 : x > 0.35 ? -0.35 : 0.45 - (x + 0.35) * (0.8 / 0.7));
const MASS = 1, SLIP = 2;

export function slope(name: string, N: number, r: Rng): Form {
  const {centre: C, radius: R, crestX} = SLOPE, Z = 0.6, base = -0.95;
  const a0 = Math.atan2(SLOPE.crestY - C[1], crestX - C[0]), a1 = Math.atan2(SLOPE.toe[1] - C[1], SLOPE.toe[0] - C[0]);
  const inMass = (x: number, y: number) => Math.hypot(x - C[0], y - C[1]) < R;
  const tag = (p: G): G => { p[4] = inMass(p[0], p[1]) ? MASS : 0; return p; };
  const form = compose(name, N, r, [
    [0.3, n => many(n, () => { const x = -1.15 + 2.3 * r(), z = (r() * 2 - 1) * Z; return tag([x, profile(x), z, 0.42]); })],
    // front section: soil fill, and the ground line drawn dark
    [0.2, n => many(n, () => { const x = -1.15 + 2.3 * r(), y = base + (0.45 - base) * r(); return y > profile(x) ? null : tag([x, y, Z, 0.2]); })],
    [0.1, n => curve(r, n, t => { const x = -1.15 + 2.3 * t; return [x, profile(x), Z]; }, 1, 0.004).map(tag)],
    [0.05, n => curve(r, n, t => [-1.15 + 2.3 * t, base, Z], 0.6, 0.004)],
    // slip surface: the arc on the front section, and the cylindrical surface behind it
    [0.12, n => curve(r, n, t => { const a = a0 + (a1 - a0) * t; return [C[0] + R * Math.cos(a), C[1] + R * Math.sin(a), Z]; }, 1, 0.004), SLIP],
    [0.17, n => many(n, () => { const a = a0 + (a1 - a0) * r(); return [C[0] + R * Math.cos(a), C[1] + R * Math.sin(a), (r() * 2 - 1) * Z, 0.55] as G; }), SLIP],
    [0.06, n => curve(r, n, t => { const a = a0 + (a1 - a0) * t; return [C[0] + R * Math.cos(a), C[1] + R * Math.sin(a), -Z]; }, 0.8, 0.004), SLIP],
  ]);
  form.holdMs = 6500;
  form.motion = (p, _i, t, _ms, out) => {
    copy(p, out);
    if (p[4] !== MASS) return;
    const [x, y] = rot2(p[0], p[1], C[0], C[1], SLOPE.maxRotation * smooth(0.15, 0.8, t));
    out[0] = x; out[1] = y;
  };
  return form;
}

/* ======================= shallow footing: load, settlement, pressure bulbs ======================= */
const FOOT = 1, BULB = 2;
export function footing(name: string, N: number, r: Rng, a = 0.3): Form {
  const depths = [0.42, 0.8, 1.25];
  const bulb = (k: number) => (n: number) => many(n, () => {
    const D = depths[k], c = (D * D - a * a) / (2 * D), R = D - c, d = D * r(), rho = Math.sqrt(Math.max(R * R - (c - d) ** 2, 0)), t = r() * TAU;
    return [rho * Math.cos(t), -d, rho * Math.sin(t), 0.75, BULB, k] as G;
  });
  const ringBulb = (k: number) => (n: number) => [0.25, 0.5, 0.75].flatMap(f => curve(r, n / 3, t => {
    const D = depths[k], c = (D * D - a * a) / (2 * D), R = D - c, d = D * f, rho = Math.sqrt(Math.max(R * R - (c - d) ** 2, 0));
    return [rho * Math.cos(t * TAU), -d, rho * Math.sin(t * TAU)];
  }, 1, 0.004).map(p => { p[4] = BULB; p[5] = k; return p; }));
  const form = compose(name, N, r, [
    [0.18, n => rect(r, n, [-1.1, 0, -1.1], [2.2, 0, 0], [0, 0, 2.2], 0.3, (u, v) => Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)) * 2.2 > a + 0.02)],
    [0.06, n => boxEdges(r, n, [0, 0.06, 0], [a, 0.06, a], 1), FOOT],
    [0.06, n => box(r, n, [0, 0.06, 0], [a, 0.06, a], 0.55), FOOT],
    [0.06, n => cylinder(r, n, [0, 0, 0], 0.07, 0.07, 0.12, 0.6, 0.85), FOOT],
    [0.04, n => arrow(r, n, [0, 1.05, 0], [0, 0.68, 0]), FOOT],
    [0.08, bulb(0)], [0.09, bulb(1)], [0.1, bulb(2)],
    [0.06, ringBulb(0)], [0.07, ringBulb(1)], [0.08, ringBulb(2)],
    [0.06, n => rect(r, n, [-1.1, -1.4, -1.1], [2.2, 0, 0], [0, 1.4, 0], 0.12)],
  ]);
  form.holdMs = 6500;
  form.motion = (p, _i, t, _ms, out) => {
    copy(p, out);
    const load = smooth(0.05, 0.75, t);
    if (p[4] === FOOT) { out[1] -= 0.07 * load; if (p[1] > 0.66) out[1] -= 0.12 * smooth(0, 0.2, t) - 0.12; }
    else if (p[4] === BULB) {
      // bulbs spread out from the footing one after another as the load increases
      const k = p[5] ?? 0, g = smooth(0.1 + 0.18 * k, 0.45 + 0.18 * k, t);
      out[0] *= 0.25 + 0.75 * g; out[2] *= 0.25 + 0.75 * g; out[1] = out[1] * g - 0.07 * load; out[3] *= g;
    }
  };
  return form;
}

/* ======================= liquefaction mechanism ======================= */
// Ground y = 0. Back section z = −0.7: crust (0 to −0.28), loose saturated sand (−0.3 to −0.85),
// dense base. Water table at −0.3. A piezometer shows the head of pore water: shaking raises
// excess pore pressure until the head rises above the ground (ru → 1), the sand loses strength,
// the structure sinks and tilts, and water and sand erupt as a sand boil.
const STRUCT = 1, LOOSE = 2, PIEZO = 3, BOIL = 4, WAVE = 5, SHAKE = 6;
export const LIQ = {waterTable: -0.3, headMax: 0.45, piezoX: 0.98, back: -0.7};
export function liquefaction(name: string, N: number, r: Rng, structure: 'car' | 'building'): Form {
  const Zb = LIQ.back, wt = LIQ.waterTable, px = LIQ.piezoX;
  const car = (n: number): G[] => {
    const lo = 0.3, hi = 0.56, b: V3[] = [[-0.38, lo, -0.27], [0.3, lo, -0.27], [0.3, lo, 0.27], [-0.38, lo, 0.27]], tp: V3[] = [[-0.22, hi, -0.22], [0.12, hi, -0.22], [0.12, hi, 0.22], [-0.22, hi, 0.22]];
    const E: [V3, V3][] = [0, 1, 2, 3].flatMap(i => [[b[i], b[(i + 1) % 4]], [tp[i], tp[(i + 1) % 4]], [b[i], tp[i]]] as [V3, V3][]);
    return [
      ...boxEdges(r, n * 0.34, [-0.04, 0.19, 0], [0.62, 0.12, 0.28], 1),
      ...box(r, n * 0.2, [-0.04, 0.19, 0], [0.62, 0.12, 0.28], 0.45),
      ...E.flatMap(([A, B]) => curve(r, (n * 0.26) / E.length, segment(A, B), 0.95, 0.004)),
      ...[[-0.38, 0.29], [0.38, 0.29], [-0.38, -0.29], [0.38, -0.29]].flatMap(([x, z]) => curve(r, n * 0.05, t => [x + 0.12 * Math.cos(t * TAU), 0.12 + 0.12 * Math.sin(t * TAU), z], 1, 0.004)),
    ];
  };
  const building = (n: number): G[] => [...boxEdges(r, n * 0.55, [-0.1, 0.42, 0], [0.26, 0.42, 0.26], 1), ...box(r, n * 0.45, [-0.1, 0.42, 0], [0.26, 0.42, 0.26], 0.4)];
  const foot = structure === 'car' ? [-0.66, 0.6] : [-0.36, 0.16];
  const form = compose(name, N, r, [
    [0.24, n => (structure === 'car' ? car(n) : building(n)), STRUCT],
    [0.13, n => many(n, () => { const x = -1.2 + 2.4 * r(), z = -0.7 + 1.4 * r(); if (Math.abs(z) < 0.3 && x > foot[0] && x < foot[1]) return null; return [x, 0, z, 0.32] as G; }), SHAKE],
    [0.05, n => curve(r, n, t => [-1.2 + 2.4 * t, 0, Zb], 1, 0.004), SHAKE],
    [0.06, n => rect(r, n, [-1.2, -0.28, Zb], [2.4, 0, 0], [0, 0.28, 0], 0.22), SHAKE],
    [0.16, n => rect(r, n, [-1.2, -0.86, Zb], [2.4, 0, 0], [0, 0.54, 0], 0.55), LOOSE],
    [0.06, n => rect(r, n, [-1.2, -1.1, Zb], [2.4, 0, 0], [0, 0.22, 0], 0.2), SHAKE],
    [0.04, n => curve(r, n, t => { const x = -1.2 + 2.4 * (Math.floor(t * 34) % 2 ? t : Math.min(t + 1 / 34, 1)); return [x, wt, Zb + 0.002]; }, 1, 0.003), SHAKE],
    // piezometer: tube walls and the water column inside
    [0.04, n => [-1, 1].flatMap(s => curve(r, n / 2, t => [px + s * 0.035, -0.75 + 1.3 * t, Zb], 0.7, 0.002)), SHAKE],
    [0.07, n => many(n, () => [px + (r() - 0.5) * 0.05, -0.75 + 1.25 * r(), Zb, 1, PIEZO, r()] as G)],
    // sand boil: grains that rise through a crack to the surface
    [0.06, n => many(n, () => { const a = r() * TAU, d = 0.14 * Math.sqrt(r()); return [0.62 + d * Math.cos(a), 0.05 * (1 - d / 0.14), 0.4 + d * Math.sin(a), 0.9, BOIL, r()] as G; })],
    // input motion at the base
    [0.05, n => curve(r, n, t => [-1.2 + 2.4 * t, -1.2, Zb], 1, 0.003).map(p => { p[5] = (p[0] + 1.2) / 2.4; return p; }), WAVE],
    [0.04, n => structure === 'car' ? [] : text(r, n, 'u', [px + 0.12, 0.5, Zb], 0.16)],
  ]);
  form.holdMs = 8500;
  const pivot = structure === 'car' ? [0.62, 0] : [0.16, 0];
  form.motion = (p, i, t, ms, out) => {
    copy(p, out);
    const shake = smooth(0.12, 0.22, t) * (1 - smooth(0.62, 0.72, t)), ru = smooth(0.18, 0.58, t), sink = smooth(0.48, 0.86, t);
    const dx = 0.035 * shake * Math.sin(ms / 95);
    const tag = p[4] ?? 0;
    if (tag === STRUCT) {
      const tilt = (structure === 'car' ? -0.5 : -0.16) * sink, drop = (structure === 'car' ? 0.3 : 0.24) * sink;
      const [x, y] = rot2(p[0], p[1], pivot[0], pivot[1], tilt);
      out[0] = x + dx; out[1] = y - drop;
      if (out[1] < -0.01) out[3] = p[3] * 0.25;
    } else if (tag === LOOSE) {
      // grains lose contact as pore pressure rises
      const j = 0.035 * ru, ph = i * 1.7;
      out[0] += dx + j * Math.sin(ms / 160 + ph); out[1] += j * Math.cos(ms / 210 + ph) + 0.02 * ru; out[3] = p[3] * (1 - 0.35 * ru);
    } else if (tag === PIEZO) {
      const head = LIQ.waterTable + (LIQ.headMax - LIQ.waterTable) * ru;
      out[1] = -0.75 + (head + 0.75) * (p[5] ?? 0);
    } else if (tag === BOIL) {
      const e = smooth(0.55, 0.92, t), y0 = -0.55 + 0.5 * (p[5] ?? 0);
      out[1] = y0 + (p[1] - y0) * e; out[0] = 0.62 + (p[0] - 0.62) * e; out[2] = 0.4 + (p[2] - 0.4) * e; out[3] = p[3] * (0.25 + 0.75 * e);
    } else if (tag === WAVE) {
      out[1] = -1.2 + 0.05 * shake * Math.sin((p[5] ?? 0) * TAU * 3 - ms / 120); out[3] = p[3] * (0.35 + 0.65 * shake);
    } else if (tag === SHAKE) { out[0] += dx; }
  };
  return form;
}

/* ======================= Mohr circles growing to failure ======================= */
// σ′3 fixed; σ′1 rises until the largest circle touches the Mohr–Coulomb envelope.
export const MOHR = (() => {
  const s3 = -0.5, s2r = 0.4, s1 = 0.75, x0 = -1.0, base = -0.55;
  const c = (s1 + s3) / 2, R = (s1 - s3) / 2, phi = Math.asin(R / (c - x0));
  return {s1, s3, s2r, x0, base, c, R, phi};
})();
const C13 = 1, C12 = 2, C23 = 3, FILL = 4;
export function mohr(name: string, N: number, r: Rng): Form {
  const {s1, s3, s2r, x0, base, c, R, phi} = MOHR;
  const circ = (tag: number) => (n: number) => curve(r, n, () => [c, base, 0], 1, 0).map((p, k) => { p[4] = tag; p[5] = (k + r()) / n; return p; });
  const tx = c - R * Math.sin(phi);
  const form = compose(name, N, r, [
    [0.22, circ(C13)], [0.1, circ(C12)], [0.12, circ(C23)],
    [0.18, n => many(n, () => [c, base, 0, 0.32, FILL, r()] as G).map(p => { p[1] = r(); return p; })],
    [0.15, n => curve(r, n, t => [x0 + (tx - x0 + 0.5) * t, base + (tx - x0 + 0.5) * t * Math.tan(phi), 0], 1, 0.004)],
    [0.1, n => curve(r, n, t => [x0 + 2.05 * t, base, 0], 0.75, 0.004)],
    [0.06, n => curve(r, n, t => [x0 + 0.05, base - 0.04 + 1.05 * t, 0], 0.75, 0.004)],
    [0.035, n => text(r, n, 'σ′', [1.12, base - 0.02, 0], 0.17)],
    [0.035, n => text(r, n, 'τ', [x0 + 0.05, base + 1.16, 0], 0.17)],
  ]);
  form.holdMs = 6500;
  form.motion = (p, i, t, _ms, out) => {
    copy(p, out);
    const tag = p[4] ?? 0;
    if (!tag) return;
    const g = smooth(0.08, 0.8, t), S1 = s3 + (0.25 + 0.75 * g) * (s1 - s3), S2 = s3 + s2r * (S1 - s3);
    const [a, b] = tag === C13 || tag === FILL ? [s3, S1] : tag === C12 ? [s3, S2] : [S2, S1];
    const cc = (a + b) / 2, rr = (b - a) / 2, q = p[5] ?? 0;
    if (tag === FILL) {
      // fill the big circle but not the two small ones
      const ang = Math.PI * q, rad0 = rr * Math.sqrt(p[1]);
      let x = cc + rad0 * Math.cos(ang), y = base + rad0 * Math.sin(ang);
      const in1 = Math.hypot(x - (s3 + S2) / 2, y - base) < (S2 - s3) / 2, in2 = Math.hypot(x - (S2 + S1) / 2, y - base) < (S1 - S2) / 2;
      if (in1 || in2) { x = cc + rr * Math.cos(ang); y = base + rr * Math.sin(ang); }
      out[0] = x; out[1] = y; out[3] = 0.28;
    } else {
      out[0] = cc + rr * Math.cos(Math.PI * q); out[1] = base + rr * Math.sin(Math.PI * q);
      // at failure the largest circle darkens where it touches the envelope
      if (tag === C13 && g > 0.98) out[3] = 1;
    }
    void i;
  };
  return form;
}

/* ======================= constitutive surfaces with a stress path ======================= */
// (P, B, C): P = √3·p′ along the hydrostatic axis (drawn along x); (B, C) the deviatoric radius ρ = √(2/3)·q at Lode angle θ.
const SQ3 = Math.sqrt(3), K23 = Math.sqrt(2 / 3);
const toXYZ = (P: number, B: number, C: number, w: number): G => [P - 0.85, B, C, w];
const axes = (r: Rng, n: number): G[] => {
  const dirs = [[1 / SQ3, 2 / Math.sqrt(6), 0], [1 / SQ3, -1 / Math.sqrt(6), 1 / Math.SQRT2], [1 / SQ3, -1 / Math.sqrt(6), -1 / Math.SQRT2]] as const;
  return [
    ...dirs.flatMap(d => curve(r, (n * 0.7) / 3, t => { const s = t * 1.3, g = toXYZ(d[0] * s, d[1] * s, d[2] * s, 0); return [g[0], g[1], g[2]]; }, 0.7, 0.004)),
    ...dirs.flatMap((d, k) => { const g = toXYZ(d[0] * 1.45, d[1] * 1.45, d[2] * 1.45, 0); return text(r, (n * 0.3) / 3, ['σ′₁', 'σ′₂', 'σ′₃'][k], [g[0], g[1], g[2]], 0.14); }),
  ];
};
const hydro = (r: Rng, n: number) => curve(r, n, t => { const g = toXYZ(t * 1.95, 0, 0, 0); return [g[0], g[1], g[2]]; }, 0.8, 0.004);

const PROBE = 7, TRAIL = 8;
/**
 * A drained triaxial compression path (σ′3 constant): p′ = p′0 + q/3 on the compression
 * meridian, from the hydrostatic axis until q reaches `qf`. A small cluster of grains
 * travels along it and leaves a trail.
 */
function stressPath(r: Rng, N: number, p0: number, qf: number): {parts: [number, (n: number) => G[]][]; motion: (p: G, out: number[], t: number) => boolean} {
  const at = (s: number): V3 => { const q = qf * s, pm = p0 + q / 3, g = toXYZ(SQ3 * pm, K23 * q, 0, 0); return [g[0], g[1], g[2]]; };
  const parts: [number, (n: number) => G[]][] = [
    [0.035, n => many(n, () => [0, 0, 0, 1, PROBE, r()] as G)],
    [0.05, n => many(n, () => { const s = r(); return [...at(s), 1, TRAIL, s] as G; })],
  ];
  void N;
  const motion = (p: G, out: number[], t: number) => {
    const prog = smooth(0.1, 0.75, t);
    if (p[4] === PROBE) {
      const c = at(prog), q = p[5] ?? 0, a = q * 97, b = q * 61, rr = 0.045;
      out[0] = c[0] + rr * Math.cos(a) * Math.sin(b); out[1] = c[1] + rr * Math.cos(b); out[2] = c[2] + rr * Math.sin(a) * Math.sin(b); out[3] = 1;
      return true;
    }
    if (p[4] === TRAIL) {
      const s = p[5] ?? 0, c = at(Math.min(s, prog));
      out[0] = c[0]; out[1] = c[1]; out[2] = c[2]; out[3] = s <= prog ? 1 : 0;
      return true;
    }
    return false;
  };
  return {parts, motion};
}

/** Mohr–Coulomb, c′ = 0: hexagonal pyramid; compression and extension radii from Mc(φ′) and Me(φ′). */
export function mohrCoulomb3D(name: string, N: number, r: Rng, phiDeg = 30): Form {
  const Mc = Mcompression(phiDeg), rcC = K23 * Mc, rcE = K23 * Mextension(phiDeg);
  const hexR = (th: number): [number, number] => {
    const k = Math.floor(th / (Math.PI / 3)) % 6, f = th / (Math.PI / 3) - Math.floor(th / (Math.PI / 3));
    const r0 = k % 2 ? rcE : rcC, r1 = k % 2 ? rcC : rcE, a0 = (k * Math.PI) / 3, a1 = a0 + Math.PI / 3;
    return [r0 * Math.cos(a0) + (r1 * Math.cos(a1) - r0 * Math.cos(a0)) * f, r0 * Math.sin(a0) + (r1 * Math.sin(a1) - r0 * Math.sin(a0)) * f];
  };
  const pt = (pm: number, th: number, w: number) => { const [b, c] = hexR(th); return toXYZ(SQ3 * pm, b * pm, c * pm, w); };
  const p0 = 0.4, path = stressPath(r, N, p0, (Mc * p0) / (1 - Mc / 3));
  const form = compose(name, N, r, [
    [0.26, n => many(n, () => pt(Math.sqrt(r()), r() * TAU, 0.3))],
    [0.22, n => [0.5, 1].flatMap(pm => many(n / 2, () => pt(pm, r() * TAU, 1)))],
    [0.18, n => many(n, () => pt(r(), Math.floor(r() * 6) * (Math.PI / 3) + 1e-6, 1))],
    [0.09, n => hydro(r, n)], [0.12, n => axes(r, n)],
    ...path.parts,
  ]);
  form.holdMs = 6000;
  form.motion = (p, _i, t, _ms, out) => { copy(p, out); path.motion(p, out, t); };
  return form;
}

/** Modified Cam-Clay: ellipsoid ρ = √(2/3)·M·√(p′(p′c − p′)), with the critical state cone ρ = √(2/3)·M·p′. */
export function camClay3D(name: string, N: number, r: Rng, M = 1.2): Form {
  const rho = (pm: number) => K23 * M * Math.sqrt(Math.max(pm * (1 - pm), 0));
  const pt = (pm: number, th: number, w: number) => toXYZ(SQ3 * pm, rho(pm) * Math.cos(th), rho(pm) * Math.sin(th), w);
  // drained path from p′0 = 0.35 meets the yield surface where q² + M²p′(p′ − 1) = 0, with p′ = p′0 + q/3
  const p0 = 0.35;
  let lo = 0, hi = 2;
  for (let k = 0; k < 60; k++) { const q = (lo + hi) / 2, p = p0 + q / 3; if (q * q + M * M * p * (p - 1) < 0) lo = q; else hi = q; }
  const path = stressPath(r, N, p0, lo);
  const form = compose(name, N, r, [
    [0.3, n => many(n, () => { const pm = r(); return r() < rho(pm) / rho(0.5) ? pt(pm, r() * TAU, 0.3) : null; })],
    [0.18, n => [0.2, 0.5, 0.8].flatMap(pm => many(n / 3, () => pt(pm, r() * TAU, 1)))],
    [0.17, n => [0, 0.5, 1, 1.5].flatMap(k => many(n / 4, () => pt(r(), k * Math.PI, 1)))],
    [0.07, n => [0, 1, 2, 3, 4, 5].flatMap(k => curve(r, n / 6, t => { const pm = t * 0.85, th = (k * Math.PI) / 3, g = toXYZ(SQ3 * pm, K23 * M * pm * Math.cos(th), K23 * M * pm * Math.sin(th), 0); return [g[0], g[1], g[2]]; }, 0.55, 0.004))],
    [0.08, n => hydro(r, n)], [0.12, n => axes(r, n)],
    ...path.parts,
  ]);
  form.holdMs = 6000;
  form.motion = (p, _i, t, _ms, out) => { copy(p, out); path.motion(p, out, t); };
  return form;
}

