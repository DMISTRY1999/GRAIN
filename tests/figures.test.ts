import {describe, expect, it} from 'vitest';
import {FIGURES, NETWORK_LAYERS, SLOPE} from '@/lib/visual/stripes/figures';
import {timeline} from '@/lib/visual/stripes/engine';
import {buildForms, mcRadii} from '@/lib/visual/field/forms';

describe('striped figures', () => {
  for (const [name, spec] of Object.entries(FIGURES)) {
    it(`${name}: every keyframe gives finite points for every stripe`, () => {
      for (const key of spec.keys) for (let k = 0; k < spec.stripes; k++) for (const s of [0, 1]) for (let v = 0; v <= 1; v += 0.1) {
        for (const c of key(k, s, v, 1234)) expect(Number.isFinite(c)).toBe(true);
      }
    });
    it(`${name}: stays inside the drawing box`, () => {
      for (const key of spec.keys) for (let k = 0; k < spec.stripes; k++) for (let v = 0; v <= 1; v += 0.1) {
        for (const c of key(k, 0.5, v, 0)) expect(Math.abs(c)).toBeLessThan(3.2);
      }
    });
  }
  it('plays each keyframe in order and ends on the last', () => {
    const spec = FIGURES.craft, seg = spec.morphMs + spec.holdMs;
    expect(timeline(spec, 0)).toMatchObject({i: 0, f: 0});
    expect(timeline(spec, seg + spec.morphMs)).toMatchObject({i: 1, f: 1});
    const end = timeline(spec, 1e9);
    expect(end).toMatchObject({i: spec.keys.length - 2, f: 1, done: true});
  });
  it('QUEST network has input, two hidden layers and output', () => {
    expect(NETWORK_LAYERS.map(l => l.length)).toEqual([4, 5, 5, 3]);
  });
  it('CRAFT slip circle passes through the toe and cuts the crest', () => {
    const {centre, radius, crestX, toe} = SLOPE;
    expect(Math.hypot(toe[0] - centre[0], toe[1] - centre[1])).toBeCloseTo(radius, 9);
    expect(Math.hypot(crestX - centre[0], 1 - centre[1])).toBeCloseTo(radius, 9);
    expect(crestX).toBeLessThan(-0.45); // behind the crest edge
  });
});

describe('hero grain forms', () => {
  const forms = buildForms(600);
  it('every form has the same number of grains', () => {
    for (const f of forms) expect((f.p3 ?? f.pts).length).toBe(600);
  });
  it('Mohr–Coulomb section: compression radius exceeds extension radius (φ′ = 30° gives 1.4)', () => {
    const r = mcRadii(30);
    expect(r.compression / r.extension).toBeCloseTo(1.4, 9);
  });
  it('Modified Cam-Clay grains lie on the yield surface or the CSL cone or axes', () => {
    const mcc = forms.find(f => f.name.startsWith('Modified Cam-Clay'))!;
    const M = 1.2;
    let onSurface = 0;
    for (const [P, B, C] of mcc.p3!) {
      const p = P / Math.sqrt(3), rho = Math.hypot(B, C), q = rho / Math.sqrt(2 / 3);
      if (Math.abs(q * q + M * M * p * (p - 1)) < 1e-9) onSurface++;
    }
    expect(onSurface / mcc.p3!.length).toBeGreaterThan(0.5);
  });
});
