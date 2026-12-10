/** Homepage hero: a cloud of grains that organises into 3D geotechnical forms. */
import {camClay3D, footing, liquefaction, mohr, mohrCoulomb3D, slope} from './geotech';
import {compose, many, rng, type Form, type G} from './sample';

export function heroForms(N: number, seed = 7): Form[] {
  const r = rng(seed);
  return [
    compose('Loose grains', N, r, [[1, n => many(n, () => {
      const u = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u), d = Math.cbrt(r()) * (0.75 + 0.25 * r());
      return [d * s * Math.cos(a) * 1.05, d * u * 0.85, d * s * Math.sin(a) * 0.9, 0.5] as G;
    })]]),
    slope('Slope failure on a slip circle', N, r),
    footing('Footing under load, with pressure bulbs', N, r),
    liquefaction('Liquefaction under earthquake shaking', N, r, 'building'),
    mohr('Mohr circles growing to the failure envelope', N, r),
    mohrCoulomb3D('Mohr–Coulomb failure surface in principal stress space (φ′ = 30°, c′ = 0)', N, r),
    camClay3D('Modified Cam-Clay yield surface in principal stress space (M = 1.2)', N, r),
  ];
}
