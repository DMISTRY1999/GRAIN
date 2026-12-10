/**
 * QUEST, LUMEN and CRAFT as 3D grain clouds. Idealised and schematic: proportions
 * are chosen for legibility, not to scale.
 *
 * QUEST  question mark → neural network (input, two hidden layers, output) → brain over an open book
 * LUMEN  constitutive models and a consolidation solution, each with its equation
 * CRAFT  binary digits (code) → monopile → tripod on suction caissons → shallow footing
 *        → landslide → liquefaction (a car sunk in liquefied sand)
 */
import {Mcompression} from '../models/mohrCoulomb';
import {excessPorePressureRatio} from '../models/terzaghi';
import {camClay3D, footing, liquefaction, mohrCoulomb3D} from './geotech';
import {TAU, arrow, boxEdges, compose, curve, cylinder, disc, finish, many, path, rad, rect, segment, smooth, sphere, text, tube, type Form, type G, type Rng, rng} from './sample';

export type Platform = 'quest' | 'lumen' | 'craft';
type V3 = [number, number, number];

/* ================================ QUEST ================================ */
export const NETWORK_LAYERS: V3[][] = [[-1.05, 4], [-0.35, 5], [0.35, 5], [1.05, 3]].map(([x, n]) =>
  Array.from({length: n}, (_, i): V3 => [x, ((n - 1) / 2 - i) * 0.36, 0]));

function question(N: number, r: Rng): Form {
  const hook = path([
    ...Array.from({length: 40}, (_, i): V3 => { const a = rad(160 - 235 * i / 39); return [0.36 * Math.cos(a), 0.42 + 0.36 * Math.sin(a), 0]; }),
    [0, -0.05, 0], [0, -0.3, 0],
  ]);
  const form = compose('Question', N, r, [[0.86, n => tube(r, n, hook, 0.085, 0.85)], [0.14, n => sphere(r, n, [0, -0.56, 0], 0.1, 0.9), 1]]);
  form.holdMs = 3200;
  form.motion = (p, _i, _t, ms, out) => { out[0] = p[0]; out[1] = p[1] + (p[4] === 1 ? 0.03 * Math.abs(Math.sin(ms / 380)) : 0); out[2] = p[2]; out[3] = p[3]; };
  return form;
}

function network(N: number, r: Rng): Form {
  const nodes = NETWORK_LAYERS.flat(), edges: V3[][] = [];
  for (let l = 0; l < 3; l++) for (const A of NETWORK_LAYERS[l]) for (const B of NETWORK_LAYERS[l + 1]) edges.push([A, B]);
  const form = compose('Neural network', N, r, [
    [0.42, n => nodes.flatMap(c => sphere(r, n / nodes.length, c, 0.07, 0.85)), 1],
    [0.58, n => edges.flatMap(([A, B]) => curve(r, n / edges.length, segment(A, B), 0.35, 0.005)), 2],
  ]);
  form.holdMs = 5200;
  // signals sweep from the input layer to the output layer
  form.motion = (p, _i, _t, ms, out) => {
    out[0] = p[0]; out[1] = p[1]; out[2] = p[2];
    const phase = ((ms / 1500) % 1) * 2.9 - 1.35, d = (p[0] - phase) / (p[4] === 1 ? 0.18 : 0.09), pulse = Math.exp(-d * d);
    out[3] = p[4] === 1 ? 0.6 + 0.4 * pulse : 0.3 + 0.7 * pulse;
  };
  return form;
}

/**
 * Brain in side view (front to the left) after an anatomical model: a domed
 * cerebrum covered in convoluted gyri, a striated cerebellum under the occipital
 * lobe and an angled brainstem; an open book lies beneath.
 */
function brain(N: number, r: Rng): Form {
  const env = (x: number) => Math.sqrt(Math.max(1 - (x / 1.02) ** 2, 0));
  const surf = (x: number, a: number): V3 => {
    const e = env(x);
    const top = 0.12 + 0.72 * e ** 0.45 + 0.06 * Math.exp(-(((x - 0.1) / 0.45) ** 2));
    const bot = -(0.12 + 0.34 * Math.exp(-(((x + 0.05) / 0.32) ** 2))) * e ** 0.45 + 0.1 * Math.exp(-(((x - 0.62) / 0.22) ** 2));
    const mid = (top + bot) / 2, half = (top - bot) / 2, wid = 0.66 * e ** 0.5;
    return [x, mid + half * Math.sin(a), wid * Math.cos(a)];
  };
  const fissure = (Y: number, Z: number) => Math.abs(Z) < 0.03 && Y > 0.1;
  // Gyri: many short, tightly turning walks over the surface (in x and the angle around it).
  const walks: [number, number][][] = [];
  for (let i = 0; i < 95; i++) {
    let x = -0.95 + 1.9 * r(), a = r() * TAU, th = r() * TAU;
    const pts: [number, number][] = [];
    for (let k = 0, steps = 26 + Math.floor(r() * 22); k < steps; k++) {
      th += (r() - 0.5) * 1.5;
      x += Math.cos(th) * 0.011; a += Math.sin(th) * 0.019;
      if (Math.abs(x) > 0.97) break;
      pts.push([x, a]);
    }
    walks.push(pts);
  }
  // lateral and central sulci on both sides
  for (const s of [1, -1]) {
    const side = s > 0 ? 0 : Math.PI;
    walks.push(Array.from({length: 70}, (_, k): [number, number] => { const t = k / 69; return [-0.5 + 0.85 * t, side + s * (-0.35 + 0.25 * t)]; }));
    walks.push(Array.from({length: 70}, (_, k): [number, number] => { const t = k / 69; return [0.02 + 0.08 * Math.sin(t * 9) - 0.1 * t, side + s * (0.2 + 1.2 * t)]; }));
  }
  const total = walks.reduce((q, w) => q + w.length, 0);
  const gyri = (n: number) => walks.flatMap(w => w.length < 2 ? [] : many(Math.round((n * w.length) / total), () => {
    const j = Math.floor(r() * (w.length - 1)), f = r(), [X, Y, Z] = surf(w[j][0] + (w[j + 1][0] - w[j][0]) * f, w[j][1] + (w[j + 1][1] - w[j][1]) * f);
    return fissure(Y, Z) ? null : [X, Y, Z, 1] as G;
  }));
  const shell = (n: number) => many(n, () => { const [X, Y, Z] = surf(-1 + 2 * r(), r() * TAU); return fissure(Y, Z) ? null : [X, Y, Z, 0.34] as G; });
  const cb = (t: number, a: number): V3 => { const x = 0.4 + 0.52 * t, e = Math.sqrt(Math.max(1 - ((x - 0.66) / 0.27) ** 2, 0)); return [x, -0.27 + 0.19 * e * Math.sin(a), 0.4 * e * Math.cos(a)]; };
  const cerebellum = (n: number) => [
    ...Array.from({length: 11}, (_, j) => j).flatMap(j => curve(r, (n * 0.7) / 11, t => { const a = -Math.PI / 2 + Math.PI * ((j + 0.5) / 11); return cb(t, a); }, 0.9, 0.006)),
    ...many(n * 0.3, () => [...cb(r(), r() * TAU), 0.3] as G),
  ];
  const stem = path([[0.22, -0.25, 0], [0.18, -0.5, 0], [0.1, -0.78, 0]]);
  // Open book: two curved pages meeting at a spine along z, with lines of text.
  const B = -0.95, page = (s: number, u: number, z: number): V3 => [s * (0.04 + 0.86 * u), B + 0.17 * Math.sin(Math.PI * Math.min(u * 1.15, 1)) * (1 - 0.35 * u), z];
  const book = (n: number) => [...[1, -1].flatMap(s => [
    ...many(n * 0.16, () => [...page(s, r(), (r() * 2 - 1) * 0.5), 0.22] as G),
    ...Array.from({length: 9}, (_, j) => j).flatMap(j => curve(r, (n * 0.026), t => page(s, 0.12 + 0.76 * t, -0.38 + j * 0.095), 0.9, 0.003)),
    ...curve(r, n * 0.035, t => page(s, 1, (t * 2 - 1) * 0.5), 1, 0.004),
    ...curve(r, n * 0.03, t => page(s, t, 0.5), 1, 0.004), ...curve(r, n * 0.03, t => page(s, t, -0.5), 1, 0.004),
  ]), ...curve(r, n * 0.03, t => [0, B, (t * 2 - 1) * 0.5], 1, 0.004)];
  const form = compose('Brain', N, r, [
    [0.54, gyri, 1], [0.14, shell, 2], [0.1, cerebellum],
    [0.04, n => tube(r, n, stem, 0.07, 0.7)],
    [0.18, book],
  ]);
  form.holdMs = 5500;
  // activity: waves of brightness drift across the cortex
  form.motion = (p, _i, _t, ms, out) => {
    out[0] = p[0]; out[1] = p[1]; out[2] = p[2]; out[3] = p[3];
    if (p[4] === 2) { const a = Math.sin(p[0] * 6 + p[1] * 5 - ms / 500) * Math.sin(p[2] * 7 + ms / 700); out[3] = a > 0.75 ? 0.85 : p[3]; }
  };
  return form;
}

/* ================================ LUMEN ================================ */
const EQ_Y = -1.2;
const K23 = Math.sqrt(2 / 3), SQ3 = Math.sqrt(3);
function withEquation(f: Form, eq: string, N: number, r: Rng, share = 0.16): Form {
  const t = text(r, N * share, eq, [0.1, EQ_Y, 0], 0.2);
  if (!t.length) return f;
  // make room by dropping light, untagged fill grains, so key lines and moving parts stay whole
  let drop = t.length;
  const kept = f.pts.filter(p => { if (drop > 0 && p[4] === undefined && p[3] < 0.5) { drop--; return false; } return true; });
  return {...finish(f.name, [...kept.slice(0, N - t.length), ...t], N, r), holdMs: f.holdMs, motion: f.motion};
}
function druckerPrager(N: number, r: Rng): Form {
  // Cone through the Mohr–Coulomb compression meridian (φ′ = 30°, c′ = 0), with a drained triaxial path to failure.
  const Mc = Mcompression(30), k = K23 * Mc, pt = (pm: number, th: number, w: number): G => [SQ3 * pm - 0.85, k * pm * Math.cos(th), k * pm * Math.sin(th), w];
  const p0 = 0.4, qf = (Mc * p0) / (1 - Mc / 3), at = (s: number): V3 => { const q = qf * s, pm = p0 + q / 3; return [SQ3 * pm - 0.85, K23 * q, 0]; };
  const form = compose('Drucker–Prager cone', N, r, [
    [0.4, n => many(n, () => pt(Math.sqrt(r()), r() * TAU, 0.3))],
    [0.27, n => [0.35, 0.7, 1].flatMap(pm => many(n / 3, () => pt(pm, r() * TAU, 1)))],
    [0.14, n => [0, 1, 2, 3, 4, 5].flatMap(j => curve(r, n / 6, t => { const g = pt(t, (j * Math.PI) / 3, 0); return [g[0], g[1], g[2]]; }, 0.9, 0.004))],
    [0.09, n => curve(r, n, t => [t * 1.95 - 0.85, 0, 0], 0.8, 0.004)],
    [0.035, n => many(n, () => [0, 0, 0, 1, 7, r()] as G)],
    [0.05, n => many(n, () => { const s = r(); return [...at(s), 1, 8, s] as G; })],
  ]);
  form.holdMs = 6000;
  form.motion = (p, _i, t, _ms, out) => {
    out[0] = p[0]; out[1] = p[1]; out[2] = p[2]; out[3] = p[3];
    const prog = smooth(0.1, 0.75, t);
    if (p[4] === 7) { const c = at(prog), q = p[5] ?? 0, a = q * 97, b = q * 61; out[0] = c[0] + 0.045 * Math.cos(a) * Math.sin(b); out[1] = c[1] + 0.045 * Math.cos(b); out[2] = c[2] + 0.045 * Math.sin(a) * Math.sin(b); out[3] = 1; }
    else if (p[4] === 8) { const s = p[5] ?? 0, c = at(Math.min(s, prog)); out[0] = c[0]; out[1] = c[1]; out[2] = c[2]; out[3] = s <= prog ? 1 : 0; }
  };
  return form;
}
function consolidation(N: number, r: Rng): Form {
  // u/u0 over depth Z = z/Hdr ∈ [0, 2] (double drainage) and time factor Tv ∈ [0, 1], drawn as a surface;
  // a highlighted isochrone moves forward in time as the pore pressure dissipates.
  const xyz = (Z: number, T: number): V3 => { const u = excessPorePressureRatio(Z, Math.max(T, 0.002), 40); return [(T - 0.5) * 2, u * 0.9 - 0.3, (Z - 1) * 0.9]; };
  const form = compose('Terzaghi consolidation', N, r, [
    [0.42, n => [0.02, 0.05, 0.1, 0.2, 0.35, 0.6].flatMap(T => curve(r, n / 6, Z => xyz(Z * 2, T), 0.55, 0.004))],
    [0.38, n => many(n, () => [...xyz(r() * 2, r() ** 1.6), 0.25] as G)],
    [0.2, n => many(n, () => { const Z = r() * 2; return [...xyz(Z, 0.01), 1, 9, Z] as G; })],
  ]);
  form.holdMs = 6500;
  form.motion = (p, _i, t, _ms, out) => {
    out[0] = p[0]; out[1] = p[1]; out[2] = p[2]; out[3] = p[3];
    if (p[4] === 9) { const c = xyz(p[5] ?? 0, 0.01 + 0.85 * smooth(0.05, 0.95, t) ** 1.6); out[0] = c[0]; out[1] = c[1]; out[2] = c[2]; }
  };
  return form;
}
function lumen(N: number, r: Rng): Form[] {
  return [
    withEquation(mohrCoulomb3D('Mohr–Coulomb', N, r), 'τ = c′ + σ′ tan φ′', N, r),
    withEquation(druckerPrager(N, r), '√J₂ = α I₁ + k', N, r),
    withEquation(camClay3D('Modified Cam-Clay', N, r), 'q² + M² p′ (p′ − p′c) = 0', N, r),
    withEquation(consolidation(N, r), '∂u/∂t = cᵥ ∂²u/∂z²', N, r),
  ];
}

/* ================================ CRAFT ================================ */
const ONE = path([[-0.05, 0.15, 0], [0.02, 0.2, 0], [0.02, 0, 0]]);
function code(N: number, r: Rng): Form {
  const h = (k: number) => { const x = Math.sin(k * 91.7 + 7.3) * 43758.5; return x - Math.floor(x); };
  const cells = Array.from({length: 24}, (_, k) => ({x: -1 + (k % 6) * 0.4, z: -0.55 + Math.floor(k / 6) * 0.37, one: h(k * 3 + 1) > 0.45}));
  return compose('01', N, r, [[1, n => cells.flatMap(c => c.one
    ? curve(r, n / 24, t => { const p = ONE(t); return [c.x + p[0], p[1] - 0.1, c.z]; }, 0.95, 0.012)
    : curve(r, n / 24, t => [c.x + 0.065 * Math.sin(t * TAU), 0.1 * Math.cos(t * TAU), c.z], 0.95, 0.012))]]);
}

/** Seabed or ground surface with openings, and a faint soil section behind. */
const soil = (r: Rng, n: number, holes: [number, number, number][], depth = 1.4, half = 1.1): G[] => [
  ...rect(r, n * 0.62, [-half, 0, -half], [2 * half, 0, 0], [0, 0, 2 * half], 0.34, (u, v) => holes.every(([x, z, R]) => Math.hypot((u - 0.5) * 2 * half - x, (v - 0.5) * 2 * half - z) > R)),
  ...rect(r, n * 0.38, [-half, -depth, -half], [2 * half, 0, 0], [0, depth, 0], 0.15),
];

const ROTOR = 1, SEA = 2, STRUCT = 3, SUCTION = 4, DEBRIS = 5;
const copy = (p: G, out: number[]) => { out[0] = p[0]; out[1] = p[1]; out[2] = p[2]; out[3] = p[3]; };

/** Monopile driven deep into the seabed, carrying a turbine whose rotor turns. */
function monopile(N: number, r: Rng): Form {
  const R = 0.11, hub: V3 = [-0.07, 2.0, 0], L = 0.95;
  const blade = (a: number) => (n: number) => many(n, () => {
    const v = r(), wdt = 0.06 * (1 - v) + 0.012, o = (r() - 0.5) * wdt;
    // blade in the y–z plane at angle a, chord across it; parameter = angle for the rotation
    return [hub[0], hub[1] + (0.05 + L * v) * Math.sin(a) - o * Math.cos(a), (0.05 + L * v) * Math.cos(a) + o * Math.sin(a), 0.8, ROTOR] as G;
  });
  const form = compose('Monopile', N, r, [
    [0.22, n => soil(r, n, [[0, 0, R + 0.02]], 1.3, 0.9)],
    [0.26, n => cylinder(r, n, [0, 0, 0], R, R, -1.2, 0.35, 1)],
    [0.03, n => curve(r, n, t => [R * Math.cos(t * TAU), -1.2, R * Math.sin(t * TAU)], 1)],
    [0.05, n => [...cylinder(r, n * 0.6, [0, 0, 0], R * 1.3, R * 1.3, 0.35, 0.45, 1), ...disc(r, n * 0.4, [0, 0.45, 0], R, R * 2.2, 0.8)]],
    [0.08, n => many(n, () => [-0.9 + 1.8 * r(), 0.3, -0.9 + 1.8 * r(), 0.16, SEA] as G)],
    [0.13, n => cylinder(r, n, [0, 0, 0], 0.085, 0.055, 0.45, 2.0, 0.5)],
    [0.05, n => boxEdges(r, n, [0.1, 2.02, 0], [0.17, 0.06, 0.06], 0.8)],
    [0.18, n => [-90, 30, 150].flatMap(d => blade(rad(d))(n / 3))],
  ]);
  form.holdMs = 6000;
  form.motion = (p, _i, _t, ms, out) => {
    copy(p, out);
    if (p[4] === ROTOR) {
      const a = ms / 650, dy = p[1] - hub[1], dz = p[2];
      out[1] = hub[1] + dy * Math.cos(a) - dz * Math.sin(a); out[2] = dy * Math.sin(a) + dz * Math.cos(a);
    } else if (p[4] === SEA) out[1] = 0.3 + 0.025 * Math.sin(p[0] * 7 + p[2] * 3 - ms / 420);
  };
  return form;
}

/** Tripod on three suction caissons: pumping water out of each caisson draws it down into the seabed. */
function tripod(N: number, r: Rng): Form {
  const Rc = 0.26, rad0 = 0.72, top = 0.06, tip = -0.5, lift = 0.5;
  const legs = [90, 210, 330].map(d => [rad0 * Math.cos(rad(d)), rad0 * Math.sin(rad(d))] as [number, number]);
  const form = compose('Suction caissons', N, r, [
    [0.2, n => soil(r, n, legs.map(([x, z]) => [x, z, Rc + 0.02]), 1.1)],
    [0.3, n => legs.flatMap(([x, z]) => cylinder(r, n / 3, [x, 0, z], Rc, Rc, tip, top, 1)), STRUCT],
    [0.08, n => legs.flatMap(([x, z]) => disc(r, n / 3, [x, top, z], 0, Rc, 0.85)), STRUCT],
    [0.04, n => legs.flatMap(([x, z]) => curve(r, n / 3, t => [x + Rc * Math.cos(t * TAU), tip, z + Rc * Math.sin(t * TAU)], 1)), STRUCT],
    [0.12, n => legs.flatMap(([x, z]) => tube(r, n / 3, segment([x * 0.18, 0.42, z * 0.18], [x, top + 0.04, z]), 0.05, 0.75)), STRUCT],
    [0.14, n => cylinder(r, n, [0, 0, 0], 0.13, 0.11, 0.25, 1.45, 0.6), STRUCT],
    [0.04, n => disc(r, n, [0, 1.45, 0], 0, 0.26, 0.7), STRUCT],
    // water pumped out of each caisson
    [0.08, n => legs.flatMap(([x, z]) => arrow(r, n / 3, [x, top + 0.05, z], [x, top + 0.4, z], 1)), SUCTION],
  ]);
  form.holdMs = 6500;
  form.motion = (p, _i, t, ms, out) => {
    copy(p, out);
    const down = smooth(0.12, 0.85, t);
    if (p[4] === STRUCT || p[4] === SUCTION) out[1] += lift * (1 - down);
    if (p[4] === SUCTION) { out[3] = p[3] * (1 - smooth(0.82, 0.92, t)) * smooth(0.02, 0.12, t); out[1] += 0.04 * ((ms / 300) % 1); }
  };
  return form;
}

/** A hillside fails: the mass leaves a scar on the upper slope and runs out into a debris lobe. */
function landslide(N: number, r: Rng): Form {
  const H = (x: number, z: number) => 0.9 * (1 / (1 + Math.exp(5 * x))) - 0.35 + 0.05 * Math.sin(3 * z + 2 * x);
  const W = (x: number) => 0.16 + 0.12 * (x + 1) + (x > 0.55 ? 0.3 * (x - 0.55) : 0); // scar half-width grows downslope
  const scarDepth = (x: number, z: number) => { const w = W(x), q = 1 - (z / w) ** 2; if (q <= 0) return 0; return (x < 0.5 ? 0.09 : -0.07 * Math.min((x - 0.5) / 0.3, 1)) * Math.sqrt(q); };
  const y = (x: number, z: number) => H(x, z) - scarDepth(x, z);
  const deb = (p: G): G => { p[4] = DEBRIS; p[5] = p[0]; return p; };
  const form = compose('Landslide', N, r, [
    [0.36, n => many(n, () => { const x = -1.1 + 2.2 * r(), z = -1 + 2 * r(); return Math.abs(z) < W(x) ? null : [x, y(x, z), z, 0.3] as G; })],
    [0.34, n => many(n, () => { const x = -0.95 + 1.95 * r(), z = (r() * 2 - 1) * W(x); return deb([x, y(x, z), z, 0.75]); })],
    [0.14, n => [-0.6, -0.3, 0, 0.3, 0.6].flatMap(f => curve(r, n / 5, t => { const x = -0.92 + 1.85 * t, z = f * W(x) * 0.9; return [x, y(x, z) + 0.004, z]; }, 1, 0.006)).map(deb)],
    [0.08, n => curve(r, n, t => { const a = Math.PI * (t - 0.5), x = -0.95 - 0.06 * Math.cos(a), z = W(-0.95) * Math.sin(a) * 1.05; return [x, H(x, z) + 0.01, z]; }, 1, 0.006)],
    [0.08, n => [-1, 1].flatMap(s => curve(r, n / 2, t => { const x = -0.95 + 1.9 * t, z = s * W(x); return [x, H(x, z), z]; }, 0.9, 0.006))],
  ]);
  form.holdMs = 7000;
  form.motion = (p, i, t, _ms, out) => {
    copy(p, out);
    if (p[4] !== DEBRIS) return;
    // before failure the mass sits intact on the upper slope; then it runs out downslope
    const run = smooth(0.15, 0.85, t), xf = p[5] ?? p[0], xi = -0.95 + (xf + 0.95) * 0.42;
    const lag = Math.min(1, run * (1.15 - 0.3 * ((i * 0.618) % 1)));
    const x = xi + (xf - xi) * lag, z = p[2] * (0.75 + 0.25 * lag) * (W(x) / W(xf));
    out[0] = x; out[2] = z; out[1] = H(x, z) - scarDepth(x, z) * lag + 0.004;
  };
  return form;
}

export function platformForms(platform: Platform, N: number, seed = 5): Form[] {
  const r = rng(seed);
  if (platform === 'quest') return [question(N, r), network(N, r), brain(N, r)];
  if (platform === 'lumen') return lumen(N, r);
  return [code(N, r), monopile(N, r), tripod(N, r), footing('Shallow footing', N, r), landslide(N, r), liquefaction('Liquefaction', N, r, 'car')];
}

export const PLATFORM_LABELS: Record<Platform, string> = {
  quest: 'Grains form a question mark, then a neural network of input, hidden and output layers, then a brain above an open book.',
  lumen: 'Grains form constitutive model surfaces and a consolidation solution, each with its equation: Mohr–Coulomb, Drucker–Prager, Modified Cam-Clay and Terzaghi consolidation.',
  craft: 'Grains form binary digits, then rebuild one after another as a monopile wind turbine with turning blades, a tripod drawn into the seabed by suction caissons, a shallow footing settling under load as pressure bulbs spread, a landslide running out downslope, and a car that sinks when shaking raises the pore pressure in the sand beneath it.',
};

