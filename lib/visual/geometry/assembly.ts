/**
 * Deterministic generation of the fixed grain assemblies.
 * Run `npm run build:grains` to regenerate lib/visual/data/assemblies.json.
 * No physics runs in the browser: these poses are precomputed data.
 */
import {SHAPES, SIZE_CLASSES, radiusStats, rng} from './grain.ts';

export type GrainPose = {
  id: number;
  /** Index into SHAPES (0–11). */
  shape: number;
  /** Size class multiplier (0.7, 1.0, 1.3). */
  size: number;
  x: number;
  y: number;
  /** Rotation in degrees. */
  rot: number;
  /** 1 = highlighted with the scene tint. */
  active?: number;
  opacity?: number;
};

type Box = {x0: number; y0: number; x1: number; y1: number};
const D = 40;
const EFF = SHAPES.map(s => {
  const r = radiusStats(s);
  return 0.5 * (r.mean + r.max);
});
export const effectiveRadius = (g: Pick<GrainPose, 'shape' | 'size'>) => (D / 2) * g.size * EFF[g.shape];

const round = (v: number) => Math.round(v * 10) / 10;
const tidy = (gs: GrainPose[]): GrainPose[] => gs.map(g => ({...g, x: round(g.x), y: round(g.y), rot: Math.round(g.rot)}));

export function makeGrains(n: number, seed: number, idOffset = 0): GrainPose[] {
  const r = rng(seed);
  return Array.from({length: n}, (_, i) => {
    const u = r();
    const size = u < 0.25 ? SIZE_CLASSES[0] : u < 0.75 ? SIZE_CLASSES[1] : SIZE_CLASSES[2];
    return {id: i + idOffset, shape: Math.floor(r() * SHAPES.length), size, x: 0, y: 0, rot: Math.floor(r() * 360)};
  });
}

/** Random sequential addition, largest grains first. */
export function rsa(grains: GrainPose[], box: Box, gap: number, seed: number): GrainPose[] {
  const r = rng(seed);
  const order = [...grains].sort((a, b) => b.size - a.size || a.id - b.id);
  const placed: GrainPose[] = [];
  for (const g of order) {
    const rg = effectiveRadius(g);
    let ok = false;
    for (let t = 0; t < 40000 && !ok; t++) {
      const x = box.x0 + rg + r() * (box.x1 - box.x0 - 2 * rg);
      const y = box.y0 + rg + r() * (box.y1 - box.y0 - 2 * rg);
      ok = placed.every(p => Math.hypot(p.x - x, p.y - y) >= rg + effectiveRadius(p) + gap);
      if (ok) placed.push({...g, x, y});
    }
    if (!ok) throw new Error(`RSA could not place grain ${g.id}`);
  }
  return placed.sort((a, b) => a.id - b.id);
}

/** Pairwise overlap removal, optionally clamped to a box. */
export function relax(grains: GrainPose[], box: Box | null, iters: number, gap = 0.5): GrainPose[] {
  const gs = grains.map(g => ({...g}));
  for (let it = 0; it < iters; it++) {
    for (let i = 0; i < gs.length; i++) {
      for (let j = i + 1; j < gs.length; j++) {
        const a = gs[i], b = gs[j];
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.01;
        const need = effectiveRadius(a) + effectiveRadius(b) + gap;
        if (d < need) {
          const push = (need - d) / 2;
          a.x -= (dx / d) * push; a.y -= (dy / d) * push;
          b.x += (dx / d) * push; b.y += (dy / d) * push;
        }
      }
    }
    if (box) for (const g of gs) {
      const rg = effectiveRadius(g);
      g.x = Math.min(Math.max(g.x, box.x0 + rg), box.x1 - rg);
      g.y = Math.min(Math.max(g.y, box.y0 + rg), box.y1 - rg);
    }
  }
  return gs;
}

/** Map an assembly from one box into another, then relax. */
export function compress(grains: GrainPose[], from: Box, to: Box, seed: number): GrainPose[] {
  const r = rng(seed);
  const sx = (to.x1 - to.x0) / (from.x1 - from.x0), sy = (to.y1 - to.y0) / (from.y1 - from.y0);
  const mapped = grains.map(g => ({...g, x: to.x0 + (g.x - from.x0) * sx, y: to.y0 + (g.y - from.y0) * sy, rot: g.rot + (r() - 0.5) * 50}));
  return relax(mapped, to, 400);
}

/** Simple shear about the base line plus a dilated band at mid height. */
export function shear(grains: GrainPose[], gamma: number, baseY: number, bandY: number, bandHalf: number, seed: number): GrainPose[] {
  const r = rng(seed);
  const moved = grains.map(g => {
    const h = baseY - g.y;
    const inBand = Math.abs(g.y - bandY) < bandHalf;
    const lift = g.y < bandY ? -10 : 0;
    return {...g, x: g.x + gamma * h, y: g.y + lift + (inBand ? (r() - 0.5) * 10 : 0), rot: g.rot + (inBand ? (r() - 0.5) * 90 : (r() - 0.5) * 20)};
  });
  return relax(moved, null, 300);
}

export function contacts(grains: GrainPose[], tol = 1.12): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < grains.length; i++)
    for (let j = i + 1; j < grains.length; j++) {
      const a = grains[i], b = grains[j];
      if (Math.hypot(a.x - b.x, a.y - b.y) < (effectiveRadius(a) + effectiveRadius(b)) * tol) out.push([a.id, b.id]);
    }
  return out;
}

/** Greedy chain of touching grains from lower left toward upper right. */
export function chain(grains: GrainPose[], n: number): number[] {
  const start = [...grains].sort((a, b) => a.x - a.y * 0.6 - (b.x - b.y * 0.6))[0];
  const path = [start];
  while (path.length < n) {
    const cur = path[path.length - 1];
    const next = grains
      .filter(g => !path.includes(g) && Math.hypot(g.x - cur.x, g.y - cur.y) < (effectiveRadius(g) + effectiveRadius(cur)) * 1.35)
      .sort((a, b) => (b.x - cur.x) * 0.8 - (b.y - cur.y) * 0.6 - ((a.x - cur.x) * 0.8 - (a.y - cur.y) * 0.6))[0];
    if (!next) break;
    path.push(next);
  }
  return path.map(g => g.id);
}

export function scatter(grains: GrainPose[], box: Box, seed: number): GrainPose[] {
  const r = rng(seed);
  const cols = 10, rows = Math.ceil(grains.length / cols);
  const cw = (box.x1 - box.x0) / cols, ch = (box.y1 - box.y0) / rows;
  const cells = grains.map((_, i) => i).sort(() => r() - 0.5);
  return grains.map((g, i) => {
    const c = cells[i];
    return {...g, x: box.x0 + (c % cols + 0.5) * cw + (r() - 0.5) * cw * 0.4, y: box.y0 + (Math.floor(c / cols) + 0.5) * ch + (r() - 0.5) * ch * 0.4, rot: g.rot + 40};
  });
}

export const translate = (gs: GrainPose[], dx: number, dy: number, idOffset = 0): GrainPose[] =>
  gs.map(g => ({...g, id: g.id + idOffset, x: g.x + dx, y: g.y + dy}));

export function buildAssemblies() {
  const base = makeGrains(64, 7);
  const looseBox = {x0: 200, y0: 230, x1: 800, y1: 600};
  const denseBox = {x0: 275, y0: 330, x1: 725, y1: 600};
  const loose = rsa(base, looseBox, 3, 11);
  const dense = compress(loose, looseBox, denseBox, 13);
  const sheared = shear(dense, 0.28, 600, 465, 45, 17);
  const scattered = scatter(base, {x0: 70, y0: 70, x1: 930, y1: 570}, 19);
  const chainIds = chain(dense, 9);

  const small = makeGrains(30, 23);
  const sLooseBox = {x0: 0, y0: 300, x1: 330, y1: 600};
  const sDenseBox = {x0: 25, y0: 380, x1: 305, y1: 600};
  const sCritBox = {x0: 12, y0: 345, x1: 318, y1: 600};
  const loose30 = rsa(small, sLooseBox, 4, 29);
  const dense30 = compress(loose30, sLooseBox, sDenseBox, 31);
  const crit30 = shear(compress(loose30, sLooseBox, sCritBox, 37), 0.12, 600, 470, 50, 41);

  return {
    loose: tidy(loose),
    dense: tidy(dense),
    sheared: tidy(sheared),
    scattered: tidy(scattered),
    chain: chainIds,
    contactsLoose: contacts(loose, 1.25),
    contactsDense: contacts(dense, 1.04),
    loose30: tidy(loose30),
    dense30: tidy(dense30),
    crit30: tidy(crit30),
  };
}
