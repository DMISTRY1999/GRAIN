import {describe, expect, it} from 'vitest';
import {heroForms} from '@/lib/visual/grains/forms';
import {NETWORK_LAYERS, platformForms} from '@/lib/visual/grains/platforms';
import {LIQ, MOHR, SLOPE} from '@/lib/visual/grains/geotech';
import {Mcompression, Mextension} from '@/lib/visual/models/mohrCoulomb';

const N = 800;
const sets = {hero: heroForms(N), quest: platformForms('quest', N), lumen: platformForms('lumen', N), craft: platformForms('craft', N)};

describe('grain forms', () => {
  for (const [name, forms] of Object.entries(sets)) {
    it(`${name}: every form has exactly N finite, bounded grains`, () => {
      for (const f of forms) {
        expect(f.pts.length).toBe(N);
        for (const p of f.pts) for (const c of p.slice(0, 4)) { if (c === undefined) continue; expect(Number.isFinite(c)).toBe(true); expect(Math.abs(c)).toBeLessThan(3); }
        // motion stays finite and bounded through the hold
        if (f.motion) { const out = [0, 0, 0, 0]; for (const t of [0, 0.3, 0.6, 1]) f.pts.forEach((p, i) => { f.motion!(p, i, t, 12345, out); for (const c of out) { expect(Number.isFinite(c)).toBe(true); expect(Math.abs(c)).toBeLessThan(3.2); } }); }
      }
    });
  }
  it('CRAFT runs code → monopile → suction caissons → footing → landslide → liquefaction', () => {
    expect(sets.craft.map(f => f.name)).toEqual(['01', 'Monopile', 'Suction caissons', 'Shallow footing', 'Landslide', 'Liquefaction']);
  });
  it('QUEST runs question → network → brain, with input, two hidden layers and output', () => {
    expect(sets.quest.map(f => f.name)).toEqual(['Question', 'Neural network', 'Brain']);
    expect(NETWORK_LAYERS.map(l => l.length)).toEqual([4, 5, 5, 3]);
  });
});

describe('geotechnical geometry', () => {
  it('slip circle passes through the toe and cuts the crest behind its edge', () => {
    const {centre, radius, toe, crestX, crestY} = SLOPE;
    expect(Math.hypot(toe[0] - centre[0], toe[1] - centre[1])).toBeCloseTo(radius, 9);
    expect(Math.hypot(crestX - centre[0], crestY - centre[1])).toBeCloseTo(radius, 9);
    expect(crestX).toBeLessThan(-0.35);
  });
  it('Mohr circles are ordered σ3 < σ2 < σ1 and the envelope is tangent to the largest circle', () => {
    const {s1, s2r, s3, x0, c, R, phi} = MOHR, s2 = s3 + s2r * (s1 - s3);
    expect(s3).toBeLessThan(s2); expect(s2).toBeLessThan(s1);
    // distance from the circle centre to the envelope line equals the radius
    expect((c - x0) * Math.sin(phi)).toBeCloseTo(R, 9);
  });
  it('Mohr–Coulomb section: compression/extension radius ratio is 1.4 at φ′ = 30°', () => {
    expect(Mcompression(30) / Mextension(30)).toBeCloseTo(1.4, 9);
  });
  it('slope failure: the slip mass rotates about the circle centre, so grains on the slip circle stay on it', () => {
    const f = sets.hero.find(x => x.name.startsWith('Slope'))!, {centre: C, radius: R} = SLOPE, out = [0, 0, 0, 0];
    f.pts.forEach((p, i) => { if (p[4] !== 1) return; const d0 = Math.hypot(p[0] - C[0], p[1] - C[1]); f.motion!(p, i, 1, 0, out); expect(Math.hypot(out[0] - C[0], out[1] - C[1])).toBeCloseTo(d0, 9); expect(d0).toBeLessThan(R); });
  });
  it('liquefaction: the piezometer head rises from the water table to above the ground', () => {
    const f = sets.craft.find(x => x.name === 'Liquefaction')!, out = [0, 0, 0, 0];
    const top = (t: number) => Math.max(...f.pts.filter(p => p[4] === 3).map((p, i) => { f.motion!(p, i, t, 0, out); return out[1]; }));
    expect(top(0)).toBeCloseTo(LIQ.waterTable, 1);
    expect(top(1)).toBeGreaterThan(0);
  });
  it('Modified Cam-Clay grains lie on the yield surface (most of them)', () => {
    const mcc = sets.hero.find(f => f.name.startsWith('Modified Cam-Clay'))!, M = 1.2;
    let on = 0;
    for (const [x, y, z] of mcc.pts) {
      const p = (x + 0.85) / Math.sqrt(3), q = Math.hypot(y, z) / Math.sqrt(2 / 3);
      if (Math.abs(q * q + M * M * p * (p - 1)) < 1e-6) on++;
    }
    expect(on / mcc.pts.length).toBeGreaterThan(0.5);
  });
});
