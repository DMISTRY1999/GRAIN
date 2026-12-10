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
import {camClay3D, footing, mohrCoulomb3D} from './geotech';
import {TAU, box, boxEdges, compose, curve, cylinder, disc, finish, many, path, rad, rect, segment, sphere, text, tube, type Form, type G, type Rng, rng} from './sample';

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
  return compose('Question', N, r, [[0.86, n => tube(r, n, hook, 0.085, 0.85)], [0.14, n => sphere(r, n, [0, -0.56, 0], 0.1, 0.9)]]);
}

function network(N: number, r: Rng): Form {
  const nodes = NETWORK_LAYERS.flat(), edges: V3[][] = [];
  for (let l = 0; l < 3; l++) for (const A of NETWORK_LAYERS[l]) for (const B of NETWORK_LAYERS[l + 1]) edges.push([A, B]);
  return compose('Neural network', N, r, [
    [0.46, n => nodes.flatMap(c => sphere(r, n / nodes.length, c, 0.07, 1))],
    [0.54, n => edges.flatMap(([A, B]) => curve(r, n / edges.length, segment(A, B), 0.5, 0.006))],
  ]);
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
  return compose('Brain', N, r, [
    [0.54, gyri], [0.14, shell], [0.1, cerebellum],
    [0.04, n => tube(r, n, stem, 0.07, 0.7)],
    [0.18, book],
  ]);
}

/* ================================ LUMEN ================================ */
const EQ_Y = -1.2;
const K23 = Math.sqrt(2 / 3), SQ3 = Math.sqrt(3);
function withEquation(f: Form, eq: string, N: number, r: Rng, share = 0.16): Form {
  const t = text(r, N * share, eq, [0.1, EQ_Y, 0], 0.2);
  if (!t.length) return f;
  return finish(f.name, [...f.pts.slice(0, N - t.length), ...t], N, r);
}
function druckerPrager(N: number, r: Rng): Form {
  // Cone through the Mohr–Coulomb compression meridian (φ′ = 30°, c′ = 0).
  const k = K23 * Mcompression(30), pt = (pm: number, th: number, w: number): G => [SQ3 * pm - 0.85, k * pm * Math.cos(th), k * pm * Math.sin(th), w];
  return compose('Drucker–Prager cone', N, r, [
    [0.45, n => many(n, () => pt(Math.sqrt(r()), r() * TAU, 0.4))],
    [0.3, n => [0.35, 0.7, 1].flatMap(pm => many(n / 3, () => pt(pm, r() * TAU, 1)))],
    [0.15, n => [0, 1, 2, 3, 4, 5].flatMap(j => curve(r, n / 6, t => { const g = pt(t, (j * Math.PI) / 3, 0); return [g[0], g[1], g[2]]; }, 0.9, 0.004))],
    [0.1, n => curve(r, n, t => [t * 1.95 - 0.85, 0, 0], 0.8, 0.004)],
  ]);
}
function consolidation(N: number, r: Rng): Form {
  // u/u0 over depth Z = z/Hdr ∈ [0, 2] (double drainage) and time factor Tv ∈ [0, 1], drawn as a surface.
  const pt = (Z: number, T: number, w: number): G => { const u = excessPorePressureRatio(Z, Math.max(T, 0.002), 40); return [(T - 0.5) * 2, u * 0.9 - 0.3, (Z - 1) * 0.9, w]; };
  return compose('Terzaghi consolidation', N, r, [
    [0.6, n => [0.02, 0.05, 0.1, 0.2, 0.35, 0.6].flatMap(T => curve(r, n / 6, Z => { const g = pt(Z * 2, T, 0); return [g[0], g[1], g[2]]; }, 1, 0.004))],
    [0.4, n => many(n, () => pt(r() * 2, r() ** 1.6, 0.3))],
  ]);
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

function monopile(N: number, r: Rng): Form {
  const R = 0.11, hub: V3 = [-0.06, 2.0, 0];
  const blade = (a: number) => segment(hub, [hub[0], hub[1] + 0.95 * Math.sin(a), 0.95 * Math.cos(a)]);
  return compose('Monopile', N, r, [
    [0.24, n => soil(r, n, [[0, 0, R + 0.02]], 1.3, 0.9)],
    [0.3, n => cylinder(r, n, [0, 0, 0], R, R, -1.2, 0.35, 1)],
    [0.03, n => curve(r, n, t => [R * Math.cos(t * TAU), -1.2, R * Math.sin(t * TAU)], 1)],
    [0.05, n => [...cylinder(r, n * 0.6, [0, 0, 0], R * 1.3, R * 1.3, 0.35, 0.45, 1), ...disc(r, n * 0.4, [0, 0.45, 0], R, R * 2.2, 0.8)]],
    [0.06, n => many(n, () => { const x = -0.9 + 1.8 * r(), z = -0.9 + 1.8 * r(); return [x, 0.3 + 0.02 * Math.sin(x * 9 + z * 4), z, 0.14] as G; })],
    [0.16, n => cylinder(r, n, [0, 0, 0], 0.085, 0.055, 0.45, 2.0, 0.45)],
    [0.04, n => box(r, n, [0.08, 2.02, 0], [0.16, 0.06, 0.06], 0.5)],
    [0.12, n => [-90, 30, 150].flatMap(d => curve(r, n / 3, blade(rad(d)), 0.45, 0.012))],
  ]);
}

function tripod(N: number, r: Rng): Form {
  const Rc = 0.26, rad0 = 0.72, top = 0.06, tip = -0.5;
  const legs = [90, 210, 330].map(d => [rad0 * Math.cos(rad(d)), rad0 * Math.sin(rad(d))] as [number, number]);
  return compose('Suction caissons', N, r, [
    [0.22, n => soil(r, n, legs.map(([x, z]) => [x, z, Rc + 0.02]), 1.1)],
    [0.33, n => legs.flatMap(([x, z]) => cylinder(r, n / 3, [x, 0, z], Rc, Rc, tip, top, 1))],
    [0.08, n => legs.flatMap(([x, z]) => disc(r, n / 3, [x, top, z], 0, Rc, 0.85))],
    [0.04, n => legs.flatMap(([x, z]) => curve(r, n / 3, t => [x + Rc * Math.cos(t * TAU), tip, z + Rc * Math.sin(t * TAU)], 1))],
    [0.13, n => legs.flatMap(([x, z]) => tube(r, n / 3, segment([x * 0.18, 0.42, z * 0.18], [x, top + 0.04, z]), 0.05, 0.75))],
    [0.16, n => cylinder(r, n, [0, 0, 0], 0.13, 0.11, 0.25, 1.45, 0.6)],
    [0.04, n => disc(r, n, [0, 1.45, 0], 0, 0.26, 0.7)],
  ]);
}

/** A hillside with a long landslide scar running down the fall line, ending in a debris lobe. */
function landslide(N: number, r: Rng): Form {
  const H = (x: number, z: number) => 0.9 * (1 / (1 + Math.exp(5 * x))) - 0.35 + 0.05 * Math.sin(3 * z + 2 * x);
  const W = (x: number) => 0.16 + 0.12 * (x + 1) + (x > 0.55 ? 0.3 * (x - 0.55) : 0); // scar half-width grows downslope
  const scarDepth = (x: number, z: number) => { const w = W(x), q = 1 - (z / w) ** 2; if (q <= 0) return 0; return (x < 0.5 ? 0.09 : -0.07 * Math.min((x - 0.5) / 0.3, 1)) * Math.sqrt(q); };
  const y = (x: number, z: number) => H(x, z) - scarDepth(x, z);
  return compose('Landslide', N, r, [
    [0.36, n => many(n, () => { const x = -1.1 + 2.2 * r(), z = -1 + 2 * r(); return Math.abs(z) < W(x) ? null : [x, y(x, z), z, 0.3] as G; })],
    [0.34, n => many(n, () => { const x = -0.95 + 1.95 * r(), z = (r() * 2 - 1) * W(x); return [x, y(x, z), z, 0.8] as G; })],
    [0.14, n => [-0.6, -0.3, 0, 0.3, 0.6].flatMap(f => curve(r, n / 5, t => { const x = -0.92 + 1.85 * t, z = f * W(x) * 0.9; return [x, y(x, z) + 0.004, z]; }, 1, 0.006))],
    [0.08, n => curve(r, n, t => { const a = Math.PI * (t - 0.5), x = -0.95 - 0.06 * Math.cos(a), z = W(-0.95) * Math.sin(a) * 1.05; return [x, H(x, z) + 0.01, z]; }, 1, 0.006)],
    [0.08, n => [-1, 1].flatMap(s => curve(r, n / 2, t => { const x = -0.95 + 1.9 * t, z = s * W(x); return [x, H(x, z), z]; }, 0.9, 0.006))],
  ]);
}

/** A car sunk nose-first into liquefied sand, with sand ejecta, a sand boil and a section through the liquefied layer. */
function carInSand(N: number, r: Rng): Form {
  const tilt = rad(-30), sink = -0.18, Zb = -0.8;
  const place = (p: V3): V3 => { const c = Math.cos(tilt), s = Math.sin(tilt); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c + sink, p[2]]; };
  const fade = (pts: G[]) => pts.map(p => p[1] < 0 ? [p[0], p[1], p[2], p[3] * 0.3] as G : p);
  const placed = (pts: G[]) => fade(pts.map(p => { const q = place([p[0], p[1], p[2]]); return [q[0], q[1], q[2], p[3]] as G; }));
  const wheel = (x: number, z: number, n: number) => fade(curve(r, n, t => place([x + 0.13 * Math.cos(t * TAU), 0.02 + 0.13 * Math.sin(t * TAU), z]), 1, 0.005));
  // cabin: a frustum (narrower roof), edges only
  const cabin = (n: number) => { const lo = 0.3, hi = 0.56, b: V3[] = [[-0.38, lo, -0.27], [0.3, lo, -0.27], [0.3, lo, 0.27], [-0.38, lo, 0.27]], t: V3[] = [[-0.22, hi, -0.22], [0.12, hi, -0.22], [0.12, hi, 0.22], [-0.22, hi, 0.22]];
    const E: [V3, V3][] = [0, 1, 2, 3].flatMap(i => [[b[i], b[(i + 1) % 4]], [t[i], t[(i + 1) % 4]], [b[i], t[i]]] as [V3, V3][]);
    return fade(E.flatMap(([A, B]) => curve(r, n / E.length, u => place(segment(A, B)(u)), 0.95, 0.005))); };
  return compose('Liquefaction', N, r, [
    [0.2, n => fade(boxEdges(r, n, [-0.04, 0.17, 0], [0.62, 0.14, 0.28], 0.95, place))],
    [0.12, n => placed(box(r, n, [-0.04, 0.17, 0], [0.62, 0.14, 0.28], 0.4))],
    [0.12, cabin],
    [0.08, n => [[-0.38, 0.29], [0.38, 0.29], [-0.38, -0.29], [0.38, -0.29]].flatMap(([x, z]) => wheel(x, z, n / 4))],
    [0.2, n => many(n, () => { const x = -1.2 + 2.4 * r(), z = -0.8 + 1.6 * r(); if (Math.abs(z) < 0.32 && x > -0.62 && x < 0.5) return null; const d = Math.hypot((x + 0.05) / 1.2, z / 0.75); return [x, 0.06 * Math.exp(-(((d - 0.55) / 0.12) ** 2)), z, 0.38] as G; })],
    [0.05, n => many(n, () => { const a = r() * TAU, d = 0.13 * Math.sqrt(r()); return [0.85 + d * Math.cos(a), 0.05 * (1 - d / 0.13), 0.45 + d * Math.sin(a), 0.85] as G; })],
    [0.06, n => rect(r, n, [-1.2, -0.3, Zb], [2.4, 0, 0], [0, 0.3, 0], 0.3)],
    [0.1, n => rect(r, n, [-1.2, -0.85, Zb], [2.4, 0, 0], [0, 0.5, 0], 0.18).map(p => [p[0] + (r() - 0.5) * 0.03, p[1] + (r() - 0.5) * 0.03, p[2], p[3]] as G)],
    [0.04, n => curve(r, n, t => { const x = -1.2 + 2.4 * (Math.floor(t * 30) % 2 ? t : Math.min(t + 1 / 30, 1)); return [x, -0.32, Zb]; }, 0.9)],
    [0.03, n => curve(r, n, t => [-1.2 + 2.4 * t, -1.0 + 0.035 * Math.sin(t * TAU * 7), Zb], 0.9)],
  ]);
}

export function platformForms(platform: Platform, N: number, seed = 5): Form[] {
  const r = rng(seed);
  if (platform === 'quest') return [question(N, r), network(N, r), brain(N, r)];
  if (platform === 'lumen') return lumen(N, r);
  return [code(N, r), monopile(N, r), tripod(N, r), footing('Shallow footing', N, r), landslide(N, r), carInSand(N, r)];
}

export const PLATFORM_LABELS: Record<Platform, string> = {
  quest: 'Grains form a question mark, then a neural network of input, hidden and output layers, then a brain above an open book.',
  lumen: 'Grains form constitutive model surfaces and a consolidation solution, each with its equation: Mohr–Coulomb, Drucker–Prager, Modified Cam-Clay and Terzaghi consolidation.',
  craft: 'Grains form binary digits, then rebuild one after another as a monopile wind turbine, a tripod on suction caissons, a shallow footing with pressure bulbs, a landslide, and a car sunk in liquefied sand.',
};

