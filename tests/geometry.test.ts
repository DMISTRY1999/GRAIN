import {describe, expect, it} from 'vitest';
import {GRAIN_POINTS, SHAPES, aspectRatio, grainPoints, isConvex} from '@/lib/visual/geometry/grain';
import {buildAssemblies, effectiveRadius} from '@/lib/visual/geometry/assembly';
import {cubicBezier, timeline} from '@/lib/visual/geometry/tween';
import {PLATFORM_STATES} from '@/lib/visual/data/platforms';
import {SEQUENCES, heroStates} from '@/lib/visual/sequences';
import {between} from '@/lib/visual/interpolate';
import {PALETTE, TINTS, contrast} from '@/lib/visual/tokens';
import data from '@/lib/visual/data/assemblies.json';

describe('grain catalogue', () => {
  it('12 convex shapes, 48 points each, aspect ratios per group', () => {
    expect(SHAPES).toHaveLength(12);
    for (const s of SHAPES) {
      expect(grainPoints(s)).toHaveLength(GRAIN_POINTS);
      expect(isConvex(s)).toBe(true);
      const ar = aspectRatio(s);
      if (s.group === 'rounded') expect(ar).toBeLessThanOrEqual(1.15);
      if (s.group === 'elongated') expect(ar).toBeGreaterThanOrEqual(1.2);
      expect(ar).toBeLessThanOrEqual(1.45);
    }
  });
});

describe('assemblies', () => {
  it('committed JSON matches the deterministic generator', () => {
    expect(JSON.parse(JSON.stringify(buildAssemblies()))).toEqual(data);
  });
  it('dense packing is denser than loose and has no significant overlaps', () => {
    const a = buildAssemblies();
    const top = (gs: typeof a.loose) => Math.min(...gs.map(g => g.y));
    expect(top(a.dense)).toBeGreaterThan(top(a.loose));
    for (const gs of [a.dense, a.loose]) {
      for (let i = 0; i < gs.length; i++) for (let j = i + 1; j < gs.length; j++) {
        const d = Math.hypot(gs[i].x - gs[j].x, gs[i].y - gs[j].y);
        expect(d).toBeGreaterThan(effectiveRadius(gs[i]) + effectiveRadius(gs[j]) - 2);
      }
    }
  });
  it('same grain ids in every 64-grain assembly', () => {
    const ids = (gs: {id: number}[]) => gs.map(g => g.id).sort((x, y) => x - y).join();
    expect(ids(data.dense)).toBe(ids(data.loose));
    expect(ids(data.sheared)).toBe(ids(data.loose));
    expect(ids(data.scattered)).toBe(ids(data.loose));
  });
});

describe('platform ribbons', () => {
  it('all platforms use seven 6-point ribbons in every state and share the seed shape', () => {
    for (const states of Object.values(PLATFORM_STATES)) {
      for (const s of states) {
        expect(s.ribbons).toHaveLength(7);
        for (const r of s.ribbons!) expect(r.pts).toHaveLength(6);
      }
    }
    const norm = (st: typeof PLATFORM_STATES.quest) => {
      const pts = st[0].ribbons!.flatMap(r => r.pts);
      const cx = pts.reduce((p, q) => p + q[0], 0) / pts.length;
      return pts.map(([x, y]) => [Math.round(x - cx), Math.round(y)]);
    };
    expect(norm(PLATFORM_STATES.lumen)).toEqual(norm(PLATFORM_STATES.quest));
    expect(norm(PLATFORM_STATES.craft)).toEqual(norm(PLATFORM_STATES.quest));
  });
  it('states stay inside the 1000 × 640 frame', () => {
    const all = [...Object.values(PLATFORM_STATES).flat(), ...heroStates().slice(0, 4), ...SEQUENCES.flatMap(s => s.states)];
    for (const s of all) {
      for (const r of s.ribbons ?? []) for (const [x, y] of r.pts) { expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThanOrEqual(1000); expect(y).toBeGreaterThanOrEqual(0); expect(y).toBeLessThanOrEqual(640); }
      for (const g of s.grains ?? []) { expect(g.x).toBeGreaterThan(0); expect(g.x).toBeLessThan(1000); expect(g.y).toBeGreaterThan(0); expect(g.y).toBeLessThan(640); }
    }
  });
});

describe('motion', () => {
  it('easing hits the end points and is monotonic for the token curves', () => {
    const e = cubicBezier(0.22, 1, 0.36, 1);
    expect(e(0)).toBe(0); expect(e(1)).toBe(1);
    let prev = 0;
    for (let i = 1; i <= 100; i++) { const v = e(i / 100); expect(v).toBeGreaterThanOrEqual(prev - 1e-9); prev = v; }
  });
  it('timeline ends on the final state', () => {
    const tl = timeline(4, 1000, 500, 400);
    expect(tl.at(tl.total + 1).from).toBe(3);
    expect(tl.at(0).from).toBe(0);
  });
  it('interpolation endpoints equal the states', () => {
    const [a, b] = SEQUENCES[1].states;
    const f0 = between(a, b, 0, 1000), f1 = between(a, b, 5000, 1000);
    expect(f0.grains.find(g => g.id === 5)!.x).toBeCloseTo(a.grains!.find(g => g.id === 5)!.x, 6);
    expect(f1.grains.find(g => g.id === 5)!.x).toBeCloseTo(b.grains!.find(g => g.id === 5)!.x, 6);
  });
});

describe('accessibility of tokens', () => {
  it('graphic colours reach 3:1 against the paper background (WCAG 1.4.11)', () => {
    for (const c of [PALETTE.grainEdge, ...Object.values(TINTS)]) expect(contrast(c, PALETTE.paper)).toBeGreaterThanOrEqual(3);
  });
});
