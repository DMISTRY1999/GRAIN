import {describe, expect, it} from 'vitest';
import {Mcompression, Mextension, failurePlaneAngle, mohrCircle, phiFromMcompression, shearStrength, sigma1AtFailure, tangentPoint, tensileIntercept} from '@/lib/visual/models/mohrCoulomb';
import {apex, cslQ, gammaFromN, pcThrough, undrainedPathNC, yieldF, yieldLocus} from '@/lib/visual/models/camClay';
import {averageDegree, excessPorePressureRatio, isochrone} from '@/lib/visual/models/terzaghi';

const rel = (a: number, b: number) => Math.abs(a - b) / Math.max(Math.abs(b), 1e-9);

describe('Mohr–Coulomb', () => {
  it('Mohr circle at failure is tangent to the envelope', () => {
    for (const [phi, c, s3] of [[30, 10, 50], [25, 0, 100], [38, 5, 20]]) {
      const s1 = sigma1AtFailure(s3, phi, c);
      const {centre, radius} = mohrCircle(s1, s3);
      const t = tangentPoint(s1, s3, phi);
      // tangent point lies on the envelope and on the circle
      expect(rel(t.tau, shearStrength(t.sigma, phi, c))).toBeLessThan(0.005);
      expect(rel(Math.hypot(t.sigma - centre, t.tau), radius)).toBeLessThan(0.005);
      // distance from centre to the envelope line equals the radius
      const a = Math.tan((phi * Math.PI) / 180);
      const dist = Math.abs(a * centre - 0 + c) / Math.hypot(a, 1);
      expect(rel(dist, radius)).toBeLessThan(0.005);
    }
  });
  it('known values', () => {
    expect(sigma1AtFailure(50, 30, 10)).toBeCloseTo(184.64, 1);
    expect(failurePlaneAngle(30)).toBe(60);
    expect(tensileIntercept(30, 10)).toBeCloseTo(-17.32, 2);
    expect(Mcompression(30)).toBeCloseTo(1.2, 6);
    expect(Mextension(30)).toBeCloseTo(6 * 0.5 / 3.5, 6);
    expect(phiFromMcompression(1.2)).toBeCloseTo(30, 6);
  });
});

describe('Modified Cam-Clay', () => {
  const M = 1.2;
  it('sampled yield locus satisfies f = 0 and passes through 0 and p′c', () => {
    const pts = yieldLocus(1, M);
    for (const [p, q] of pts) expect(Math.abs(yieldF(p, q, 1, M))).toBeLessThan(1e-9);
    expect(pts[0]).toEqual([0, 0]);
    expect(pts[pts.length - 1][0]).toBeCloseTo(1, 9);
  });
  it('apex lies on the critical state line and is the maximum q', () => {
    const [p, q] = apex(1, M);
    expect(q).toBeCloseTo(cslQ(p, M), 12);
    expect(Math.max(...yieldLocus(1, M).map(x => x[1]))).toBeLessThanOrEqual(q + 1e-9);
  });
  it('undrained NC path ends on the CSL at 2^(−Λ) p′0, at the apex of the hardened surface', () => {
    const lambda = 0.2, kappa = 0.04, L = (lambda - kappa) / lambda;
    const path = undrainedPathNC(1, M, lambda, kappa);
    const [pe, qe] = path[path.length - 1];
    expect(rel(pe, Math.pow(2, -L))).toBeLessThan(0.005);
    expect(rel(qe, cslQ(pe, M))).toBeLessThan(0.005);
    expect(rel(pcThrough(pe, qe, M) / 2, pe)).toBeLessThan(0.005);
    // constant volume: (λ−κ) ln p′c + κ ln p′ = λ ln p′0 along the path
    for (const [p, q] of path) expect(Math.abs((lambda - kappa) * Math.log(pcThrough(p, q, M)) + kappa * Math.log(p))).toBeLessThan(1e-9);
  });
  it('Γ = N − (λ − κ) ln 2', () => {
    expect(gammaFromN(2.5, 0.2, 0.04)).toBeCloseTo(2.5 - 0.16 * Math.LN2, 12);
  });
});

describe('Terzaghi consolidation', () => {
  it('standard U–Tv values', () => {
    expect(averageDegree(0.197)).toBeCloseTo(0.5, 2);
    expect(averageDegree(0.848)).toBeCloseTo(0.9, 2);
  });
  it('boundaries drained, symmetric about mid-depth', () => {
    expect(excessPorePressureRatio(0, 0.2)).toBeCloseTo(0, 9);
    expect(excessPorePressureRatio(2, 0.2)).toBeCloseTo(0, 6);
    const iso = isochrone(0.2);
    expect(iso[20][0]).toBeCloseTo(iso[60][0], 6);
  });
});
