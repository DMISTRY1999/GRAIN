/**
 * QUEST, LUMEN and CRAFT figures, built with the striped-surface engine.
 *
 * QUEST  question mark → neural network (input, two hidden layers, output) → brain
 * LUMEN  loose stripes → flat sheet → surface plot
 * CRAFT  binary digits (code) → monopile turbine → suction-caisson turbine
 *        → shallow footing with stress bulbs → slope failing on a circular slip surface
 *
 * The engineering scenes are schematic: proportions are chosen for legibility,
 * not to scale. The stress bulbs are drawn as circles through the footing edges,
 * which is the usual sketch of a pressure bulb, not a computed isobar.
 */
import {
  TAU, cylinderLong, cylinderX, planeX, polyline, ribbon, scene, sphereRings, tubeRings,
  type Body, type BodyFn, type FigureSpec, type Keyframe, type Vec3,
} from './engine';

export type Platform = 'quest' | 'lumen' | 'craft';
const rad = (d: number) => (d * Math.PI) / 180;
const hash = (n: number) => { const x = Math.sin(n * 91.7 + 7.3) * 43758.5; return x - Math.floor(x); };

/* ================================ QUEST ================================ */
const QS = 56, QW = 0.42;

// Question mark: a tube cut into rings, plus a dot.
const hook = polyline([
  ...Array.from({length: 36}, (_, i): [number, number] => { const a = rad(160 - 235 * i / 35); return [0.4 * Math.cos(a), 0.5 + 0.4 * Math.sin(a)]; }),
  [0, -0.02], [0, -0.3],
]);
const question = scene([
  {n: 48, f: tubeRings(hook, 0.095)},
  {n: 8, f: sphereRings([0, -0.6, 0], 0.11)},
], QS, QW);

// Neural network: four layers of nodes; every stripe is one connection.
export const NETWORK_LAYERS: Vec3[][] = [[-1.2, 4], [-0.4, 5], [0.4, 5], [1.2, 3]].map(([x, n]) =>
  Array.from({length: n}, (_, i): Vec3 => [x, ((n - 1) / 2 - i) * 0.42, 0]));
const allEdges: [Vec3, Vec3][] = [];
for (let l = 0; l < 3; l++) for (const A of NETWORK_LAYERS[l]) for (const B of NETWORK_LAYERS[l + 1]) allEdges.push([A, B]);
// 60 connections; keep 56 (a network need not be fully connected) so every stripe is one edge.
const keptEdges = allEdges.map((e, i) => ({e, h: hash(i + 11)})).sort((a, b) => a.h - b.h).slice(0, QS).map(x => x.e);
const network = scene(keptEdges.map(([A, B]): Body => {
  const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy);
  return {n: 1, f: ribbon(A, B, [-dy / l, dx / l, 0], 0.03 / QW)};
}), QS, QW);

// Brain, front to the left (−x). The cerebrum is cut into coronal rings; gyri are
// ripples whose phase drifts from ring to ring, so neighbouring rings read as folds.
const env = (x: number) => Math.sqrt(Math.max(1 - (x / 1.08) ** 2, 0));
const cerebrum: BodyFn = (t, v) => {
  const x = -1.04 + 2.06 * t, e = env(x), a = v * TAU;
  const top = 0.06 + 0.56 * e ** 0.6 + 0.05 * Math.exp(-(((x - 0.15) / 0.5) ** 2));
  const bot = -(0.2 + 0.24 * Math.exp(-(((x - 0.05) / 0.38) ** 2))) * e ** 0.5;
  const mid = (top + bot) / 2, half = (top - bot) / 2, wid = 0.74 * e ** 0.55;
  const fissure = 1 - 0.16 * Math.exp(-(((a - Math.PI / 2) / 0.13) ** 2)) * e;
  const gyri = 1 + (0.022 * Math.sin(7 * a + 5 * x) + 0.014 * Math.sin(12 * a - 7 * x + 1.3)) * e;
  // lateral sulcus: a groove on each side that separates the temporal lobe
  const ys = -0.06 + 0.3 * (x + 0.45), y0 = mid + half * Math.sin(a);
  const sulcus = x > -0.55 && x < 0.45 ? 1 - 0.09 * Math.exp(-(((y0 - ys) / 0.05) ** 2)) * Math.abs(Math.cos(a)) * Math.sin(Math.PI * (x + 0.55)) : 1;
  const r = fissure * gyri * sulcus;
  return [x, mid + half * Math.sin(a) * r, wid * Math.cos(a) * r];
};
const cerebellum: BodyFn = (t, v) => {
  const x = 0.42 + 0.56 * t, e = Math.sqrt(Math.max(1 - ((x - 0.7) / 0.29) ** 2, 0)), a = v * TAU;
  const r = 1 + 0.03 * Math.sin(18 * a);
  return [x, -0.4 + 0.17 * e * Math.sin(a) * r, 0.46 * e * Math.cos(a) * r];
};
const brain = scene([
  {n: 41, f: cerebrum},
  {n: 8, f: cerebellum},
  {n: 7, f: cylinderLong([0.34, 0, 0], 0.09, 0.115, -1.0, -0.36)},
], QS, QW);

/* ================================ LUMEN ================================ */
// Unchanged from the approved mockup.
const LS = 36, LW = 0.52;
const lu = (k: number, s: number) => (k + s * LW) / LS;
const lumenKeys: Keyframe[] = [
  (k, s, v) => { const u = lu(k, s); return [(u - 0.5) * 0.9 + 0.2 * Math.sin(7 * v + u * 11), -(v - 0.5) * 2, 0.25 * Math.cos(5 * v + u * 9)]; },
  (k, s, v) => { const u = lu(k, s); return [(u - 0.5) * 2, 0, (v - 0.5) * 2]; },
  (k, s, v) => { const u = lu(k, s), x = (u - 0.5) * 2, z = (v - 0.5) * 2, r = Math.hypot(x, z); return [x, 0.55 * Math.cos(3.2 * r) * Math.exp(-r * r * 0.9), z]; },
];

/* ================================ CRAFT ================================ */
const CS = 60, CW = 0.42;

// Code: a field of standing binary digits.
const ONE = polyline([[-0.05, 0.15], [0.02, 0.2], [0.02, 0]]);
const digit = (col: number, row: number, bit: boolean): BodyFn => (_t, v, _time, s) => {
  const x0 = -1.1 + col * 0.44, z0 = -0.95 + row * 0.21, o = s - 0.5;
  if (!bit) { const a = v * TAU, r = 1 + o * 0.28; return [x0 + 0.06 * r * Math.sin(a), 0.1 + 0.095 * r * Math.cos(a), z0]; }
  const [x, y, tx, ty] = ONE(v);
  return [x0 + x - ty * o * 0.025, y + tx * o * 0.025, z0];
};
const code = scene(Array.from({length: CS}, (_, k): Body => ({n: 1, f: digit(k % 6, Math.floor(k / 6), hash(k * 3 + 1) > 0.45)})), CS, CW);

const flat = () => 0;
const seabed = (n: number): Body => ({n, f: planeX(-1.4, 1.4, -1, 1, flat)});
const nacelle = (y: number): Body => ({n: 4, f: cylinderX(-0.13, 0.22, y, 0, 0.055)});
/** Three tapered blades in the y–z plane, turning slowly. Each blade is 4 stripes. */
const rotor = (y: number): Body => ({n: 12, f: (t, v, time) => {
  const b = Math.min(Math.floor(t * 3), 2), tb = t * 3 - b, a = rad(90 + 120 * b) + time / 2600;
  const L = 0.95 * v + 0.04, w = 0.11 * (1 - v) + 0.025, d = [0, Math.sin(a), Math.cos(a)], p = [0, Math.cos(a), -Math.sin(a)], o = (tb - 0.5) * w;
  return [-0.15, y + d[1] * L + p[1] * o, d[2] * L + p[2] * o];
}});
const monopile = scene([
  seabed(30),
  {n: 14, f: cylinderLong([0, 0, 0], 0.075, 0.05, -0.85, 2.0)},
  nacelle(2.05), rotor(2.05),
], CS, CW);

const lid: BodyFn = (t, v) => { const r = 0.1 + 0.32 * t, a = v * TAU; return [r * Math.cos(a), 0.1, r * Math.sin(a)]; };
const caisson = scene([
  seabed(22),
  {n: 10, f: cylinderLong([0, 0, 0], 0.42, 0.42, -0.5, 0.1)},
  {n: 3, f: lid},
  {n: 9, f: cylinderLong([0, 0, 0], 0.065, 0.048, 0.1, 2.0)},
  nacelle(2.05), rotor(2.05),
], CS, CW);

// Shallow footing: square pad, column, load arrow and three pressure bulbs.
const A = 0.4;
const padSides: BodyFn = (t, v) => {
  const q = v * 4, side = Math.min(Math.floor(q), 3), f = q - side, y = 0.12 * t;
  const P: [number, number][] = [[-A, -A], [A, -A], [A, A], [-A, A]], P0 = P[side], P1 = P[(side + 1) % 4];
  return [P0[0] + (P1[0] - P0[0]) * f, y, P0[1] + (P1[1] - P0[1]) * f];
};
const bulbs: BodyFn = (t, v) => {
  const b = Math.min(Math.floor(t * 3), 2), tb = t * 3 - b, D = [0.5, 0.95, 1.5][b];
  const c = (D * D - A * A) / (2 * D), R = D - c, d = D * (0.12 + 0.8 * tb), rho = Math.sqrt(Math.max(R * R - (c - d) ** 2, 0)), a = v * TAU;
  return [rho * Math.cos(a), -d, rho * Math.sin(a)];
};
const footing = scene([
  {n: 24, f: planeX(-1.4, 1.4, -1, 1, flat)},
  {n: 6, f: planeX(-A, A, -A, A, () => 0.12)},
  {n: 2, f: padSides},
  {n: 10, f: cylinderLong([0, 0, 0], 0.1, 0.1, 0.12, 1.25)},
  {n: 3, f: cylinderLong([0, 0, 0], 0.022, 0.022, 1.42, 1.85)},
  {n: 3, f: cylinderLong([0, 0, 0], 0.075, 0, 1.42, 1.3)},
  {n: 12, f: bulbs},
], CS, CW);

// Slope failure. Crest at y = 1 for x < −0.45, toe at y = 0 for x > 0.45.
// The slip circle (centre (0.6, 1.3), radius 1.309) passes through the toe and
// cuts the crest at x ≈ −0.674; the mass above it has rotated a little about the centre.
const SC: [number, number] = [0.6, 1.3], SR = Math.hypot(0.45 - SC[0], 0 - SC[1]), HALF = 0.55;
const profile = (x: number) => (x < -0.45 ? 1 : x > 0.45 ? 0 : (0.45 - x) / 0.9);
const terrain: BodyFn = (t, v) => {
  const x = -1.4 + 2.8 * v, z = -0.9 + 1.8 * t, y = profile(x), dx = x - SC[0], dy = y - SC[1];
  const w = Math.max(0, 1 - (Math.abs(z) / HALF) ** 4);
  if (Math.hypot(dx, dy) < SR && w > 0) {
    const d = 0.075 * w, c = Math.cos(d), s = Math.sin(d);
    return [SC[0] + dx * c - dy * s, SC[1] + dx * s + dy * c, z];
  }
  return [x, y, z];
};
const crestX = SC[0] - Math.sqrt(SR * SR - (1 - SC[1]) ** 2);
const a0 = Math.atan2(1 - SC[1], crestX - SC[0]), a1 = Math.atan2(-SC[1], 0.45 - SC[0]);
const slip: BodyFn = (t, v) => { const a = a0 + (a1 - a0) * v, z = -HALF + 2 * HALF * t; return [SC[0] + SR * Math.cos(a), SC[1] + SR * Math.sin(a), z]; };
const ARROW = polyline([[-0.55, 1.32], [0.02, 0.78], [-0.12, 0.8], [0.02, 0.78], [0.0, 0.92]]);
const arrow: BodyFn = (t, v) => { const [x, y] = ARROW(v); return [x, y, -0.06 + 0.12 * t]; };
const slope = scene([
  {n: 40, f: terrain},
  {n: 17, f: slip},
  {n: 3, f: arrow},
], CS, CW);

/* ================================ specs ================================ */
export const FIGURES: Record<Platform, FigureSpec> = {
  quest: {stripes: QS, width: QW, samples: 64, keys: [question, network, brain], view: {yaw: 0.55, pitch: 0.22, sway: 0.32}, morphMs: 1400, holdMs: 1700, nodes: {key: 1, points: NETWORK_LAYERS.flat()}},
  lumen: {stripes: LS, width: LW, samples: 44, keys: lumenKeys, view: {yaw: 0.6, pitch: 0.55, sway: 0.12}, morphMs: 1300, holdMs: 300},
  craft: {stripes: CS, width: CW, samples: 48, keys: [code, monopile, caisson, footing, slope], view: {yaw: 0.6, pitch: 0.3, sway: 0.28}, morphMs: 1400, holdMs: 1700},
};

export const FIGURE_LABELS: Record<Platform, string> = {
  quest: 'A striped question mark becomes a neural network of input, hidden and output layers, which folds into a three-dimensional brain.',
  lumen: 'Loose wavy stripes settle into a flat sheet, which rises into a smooth surface plot.',
  craft: 'Striped binary digits rebuild one after another as a wind turbine on a monopile, a turbine on a suction caisson, a shallow footing with pressure bulbs, and a slope sliding on a circular slip surface.',
};

/** Slip-circle geometry, exported for tests. */
export const SLOPE = {centre: SC, radius: SR, crestX, toe: [0.45, 0] as [number, number]};
