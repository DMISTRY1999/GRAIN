/**
 * Grain-cloud hero forms. Each form is N target grains in a unit box (y down):
 * [x, y, angle, weight]. 3D forms carry points in principal stress space and are
 * projected every frame so they can turn slowly.
 *
 * 3D coordinates (P, B, C): P = √3·p′ along the hydrostatic axis; (B, C) is the
 * deviatoric radius ρ = √(2/3)·q at Lode angle θ (θ = 0 toward σ′1).
 */
import {Mcompression, Mextension} from '../models/mohrCoulomb';

export type Grain2 = [number, number, number, number];
/** P, B, C, then the direction used for the grain's orientation, then weight. */
export type Grain3 = [number, number, number, number, number, number, number];
export type Form = {name: string; pts: Grain2[]; p3?: Grain3[]};

const rad = (d: number) => (d * Math.PI) / 180;

export function buildForms(N: number, seed = 7): Form[] {
  let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  type F2 = (t: number) => [number, number];
  const inPoly = (p: [number, number][], x: number, y: number) => {
    let c = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, yi] = p[i], [xj, yj] = p[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; }
    return c;
  };
  const fill = (n: number, test: (x: number, y: number) => boolean, bb = [0, 0, 1, 1], ang = 0): Grain2[] => {
    const out: Grain2[] = []; let g = 0;
    while (out.length < n && g++ < n * 60) { const x = bb[0] + rnd() * (bb[2] - bb[0]), y = bb[1] + rnd() * (bb[3] - bb[1]); if (test(x, y)) out.push([x, y, ang + (rnd() - 0.5) * 0.9, 0.55]); }
    return out;
  };
  const curve = (n: number, f: F2, jit = 0.006): Grain2[] => Array.from({length: Math.round(n)}, () => {
    const t = rnd(), [x, y] = f(t), [x2, y2] = f(Math.min(t + 0.002, 1));
    return [x + (rnd() - 0.5) * jit, y + (rnd() - 0.5) * jit, Math.atan2(y2 - y, x2 - x), 1];
  });
  const seg = (a: [number, number], b: [number, number]): F2 => t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const arc = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number): F2 => t => { const a = a0 + (a1 - a0) * t; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; };

  const F: Form[] = [];
  // 0 loose grains
  F.push({name: 'Loose grains', pts: fill(N, (x, y) => (x - 0.5) ** 2 / 0.2 + (y - 0.5) ** 2 / 0.16 < 1 && rnd() < 0.55 + 0.45 * Math.exp(-((x - 0.5) ** 2 + (y - 0.5) ** 2) * 6))});

  // 1 slope with a circular slip surface (centre and radius chosen so the arc meets crest and toe)
  const ground: [number, number][] = [[0, 0.35], [0.38, 0.35], [0.68, 0.75], [1, 0.75], [1, 0.98], [0, 0.98]];
  F.push({name: 'Slope and slip surface', pts: [
    ...fill(N * 0.62, (x, y) => inPoly(ground, x, y), [0, 0.3, 1, 1], 0),
    ...curve(N * 0.16, arc(0.928, 0, 0.79, 0.79, rad(153.7), rad(108.3))),
    ...curve(N * 0.08, seg([0, 0.35], [0.38, 0.35])), ...curve(N * 0.08, seg([0.38, 0.35], [0.68, 0.75])), ...curve(N * 0.06, seg([0.68, 0.75], [1, 0.75]))]});

  // 2 footing and stress bulbs
  const bulbs = [0.05, 0.15, 0.3].flatMap(h => { const rr = Math.hypot(0.1, h), a = Math.atan2(-h, 0.1); return curve(N * 0.07, arc(0.5, 0.42 + h, rr, rr, a, Math.PI - a)); });
  F.push({name: 'Footing and stress bulbs', pts: [
    ...fill(N * 0.52, (_x, y) => y > 0.44, [0, 0.42, 1, 0.98], 0),
    ...fill(N * 0.1, () => true, [0.4, 0.33, 0.6, 0.42], 0), ...fill(N * 0.06, () => true, [0.47, 0.1, 0.53, 0.33], Math.PI / 2),
    ...bulbs, ...curve(N * 0.05, seg([0, 0.43], [1, 0.43]))]});

  // 3 liquefaction: tilted building, sand boil, liquefied layer, water table, seismic input
  const surf = (x: number) => 0.38 - 0.06 * Math.max(0, 1 - Math.abs(x - 0.74) / 0.08);
  const rot = (x: number, y: number, cx0: number, cy0: number, a: number): [number, number] => [cx0 + (x - cx0) * Math.cos(a) - (y - cy0) * Math.sin(a), cy0 + (x - cx0) * Math.sin(a) + (y - cy0) * Math.cos(a)];
  const bx = ([[0.22, 0.2], [0.38, 0.2], [0.38, 0.43], [0.22, 0.43]] as [number, number][]).map(([x, y]) => rot(x, y, 0.3, 0.43, rad(7)));
  const dash = (f: F2): F2 => t => f(Math.floor(t * 28) % 2 ? t : Math.min(t + 1 / 28, 1));
  F.push({name: 'Liquefaction under earthquake shaking', pts: [
    ...fill(N * 0.22, (x, y) => y > surf(x) + 0.01 && y < 0.5 && !inPoly(bx, x, y), [0, 0.3, 1, 0.5], 0),
    ...fill(N * 0.2, () => rnd() < 0.55, [0, 0.53, 1, 0.79]).map((p): Grain2 => [p[0], p[1], rnd() * 6.28, 0.45]),
    ...fill(N * 0.14, () => true, [0, 0.81, 1, 0.92], 0),
    ...curve(N * 0.09, t => [t, surf(t)]),
    ...curve(N * 0.07, dash(seg([0, 0.515], [1, 0.515]))),
    ...curve(N * 0.05, t => [0.74 + 0.008 * Math.sin(t * 20), 0.53 - 0.2 * t]),
    ...curve(N * 0.12, t => { const k = Math.min(Math.floor(t * 4), 3), f2 = t * 4 - k, A = bx[k], B = bx[(k + 1) % 4]; return [A[0] + (B[0] - A[0]) * f2, A[1] + (B[1] - A[1]) * f2]; }),
    ...curve(N * 0.08, t => [t, 0.965 + 0.018 * Math.sin(t * 2 * Math.PI * 7)])]});

  // 4 Mohr circle tangent to a straight failure line
  const ox = 0.1, oy = 0.8, sc = 0.43, R = 0.27, phi = rad(28), c = (R - sc * Math.sin(phi)) / Math.cos(phi);
  F.push({name: 'Mohr circle and failure line', pts: [
    ...fill(N * 0.32, (x, y) => y < oy && Math.hypot(x - ox - sc, y - oy) < R, [ox + sc - R, oy - R, ox + sc + R, oy], 0),
    ...curve(N * 0.24, arc(ox + sc, oy, R, R, Math.PI, 2 * Math.PI)),
    ...curve(N * 0.2, seg([ox, oy - c], [ox + 0.86, oy - c - 0.86 * Math.tan(phi)])),
    ...curve(N * 0.14, seg([0.04, oy], [0.96, oy])), ...curve(N * 0.1, seg([ox, 0.08], [ox, oy + 0.04]))]});

  const SQ3 = Math.sqrt(3), K23 = Math.sqrt(2 / 3);
  const axes3 = (): Grain3[] => ([[1 / SQ3, 2 / Math.sqrt(6), 0], [1 / SQ3, -1 / Math.sqrt(6), 1 / Math.SQRT2], [1 / SQ3, -1 / Math.sqrt(6), -1 / Math.SQRT2]] as const)
    .flatMap(d => Array.from({length: Math.round(N * 0.025)}, (): Grain3 => { const t = rnd() * 1.25; return [d[0] * t, d[1] * t, d[2] * t, d[0], d[1], d[2], 0.7]; }));
  const hydro = (n: number) => Array.from({length: n}, (): Grain3 => [rnd() * 2.05, 0, 0, 1, 0, 0, 0.8]);

  // 5 Mohr–Coulomb, c′ = 0, φ′ = 30°: hexagonal pyramid; compression/extension radii from Mc and Me.
  const PHI = 30, rcC = K23 * Mcompression(PHI), rcE = K23 * Mextension(PHI);
  const hexR = (th: number): [number, number] => {
    const k = Math.floor(th / (Math.PI / 3)) % 6, f2 = th / (Math.PI / 3) - Math.floor(th / (Math.PI / 3));
    const r0 = k % 2 ? rcE : rcC, r1 = k % 2 ? rcC : rcE, a0 = (k * Math.PI) / 3, a1 = a0 + Math.PI / 3;
    const A = [r0 * Math.cos(a0), r0 * Math.sin(a0)], B = [r1 * Math.cos(a1), r1 * Math.sin(a1)];
    return [A[0] + (B[0] - A[0]) * f2, A[1] + (B[1] - A[1]) * f2];
  };
  const mcPt = (pm: number, th: number, al: number): Grain3 => { const [b, cc] = hexR(th); return [SQ3 * pm, b * pm, cc * pm, 0, -Math.sin(th), Math.cos(th), al]; };
  F.push({name: 'Mohr–Coulomb failure surface in principal stress space (φ′ = 30°, c′ = 0)', pts: [], p3: [
    ...Array.from({length: Math.round(N * 0.3)}, () => mcPt(Math.sqrt(rnd()), rnd() * 2 * Math.PI, 0.45)),
    ...[0.5, 1].flatMap(pm => Array.from({length: Math.round(N * 0.12)}, () => mcPt(pm, rnd() * 2 * Math.PI, 1))),
    ...Array.from({length: Math.round(N * 0.18)}, (): Grain3 => { const k = Math.floor(rnd() * 6), p3 = mcPt(rnd(), (k * Math.PI) / 3 + 1e-6, 1); return [p3[0], p3[1], p3[2], 1, 0, 0, 1]; }),
    ...hydro(Math.round(N * 0.08)), ...axes3()]});

  // 6 Modified Cam-Clay: ellipsoid about the hydrostatic axis, ρ = √(2/3)·M·√(p′(p′c − p′)), M = 1.2, p′c = 1
  const M3 = 1.2, rhoM = (pm: number) => K23 * M3 * Math.sqrt(Math.max(pm * (1 - pm), 0));
  const mccPt = (pm: number, th: number, al: number): Grain3 => { const r = rhoM(pm); return [SQ3 * pm, r * Math.cos(th), r * Math.sin(th), 0, -Math.sin(th), Math.cos(th), al]; };
  const mcc3: Grain3[] = [];
  while (mcc3.length < N * 0.34) { const pm = rnd(); if (rnd() < rhoM(pm) / rhoM(0.5)) mcc3.push(mccPt(pm, rnd() * 2 * Math.PI, 0.45)); }
  [0.2, 0.5, 0.8].forEach(pm => { for (let i = 0; i < N * 0.07; i++) mcc3.push(mccPt(pm, rnd() * 2 * Math.PI, 1)); });
  [0, Math.PI / 2, Math.PI, Math.PI * 1.5].forEach(th => { for (let i = 0; i < N * 0.05; i++) { const p3 = mccPt(rnd(), th, 1); mcc3.push([p3[0], p3[1], p3[2], 1, 0, 0, 1]); } });
  // critical state line cone, ρ = √(2/3)·M·p′
  for (let k = 0; k < 6; k++) { const th = (k * Math.PI) / 3; for (let i = 0; i < N * 0.012; i++) { const pm = rnd() * 0.8; mcc3.push([SQ3 * pm, K23 * M3 * pm * Math.cos(th), K23 * M3 * pm * Math.sin(th), 1, 0, 0, 0.5]); } }
  mcc3.push(...hydro(Math.round(N * 0.07)), ...axes3());
  F.push({name: 'Modified Cam-Clay yield surface in principal stress space (M = 1.2)', pts: [], p3: mcc3});

  for (const f of F) {
    if (f.p3) {
      const p3 = f.p3;
      while (p3.length < N) p3.push([...p3[Math.floor(rnd() * p3.length)]] as Grain3);
      p3.length = N; p3.sort((a, b) => a[0] - b[0]);
      f.pts = p3.map((): Grain2 => [0, 0, 0, 1]);
      continue;
    }
    while (f.pts.length < N) f.pts.push([...f.pts[Math.floor(rnd() * f.pts.length)]] as Grain2);
    f.pts.length = N; f.pts.sort((a, b) => a[0] - b[0]);
  }
  return F;
}

/** Radius of the Mohr–Coulomb section at compression and extension meridians (deviatoric plane, p′ = 1). */
export const mcRadii = (phiDeg: number) => ({compression: Math.sqrt(2 / 3) * Mcompression(phiDeg), extension: Math.sqrt(2 / 3) * Mextension(phiDeg)});
