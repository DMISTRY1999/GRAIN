/**
 * Terzaghi one-dimensional consolidation, series solution.
 *   u/u0 = Σ (2/M) sin(M z/Hdr) exp(−M² Tv),  M = π(2m+1)/2,  Tv = cv t / Hdr²
 * z measured from the drainage boundary.
 */
export function excessPorePressureRatio(Z: number, Tv: number, terms = 200): number {
  if (Tv <= 0) return Z > 0 ? 1 : 0;
  let u = 0;
  for (let m = 0; m < terms; m++) {
    const M = (Math.PI / 2) * (2 * m + 1);
    u += (2 / M) * Math.sin(M * Z) * Math.exp(-M * M * Tv);
  }
  return u;
}

/** Average degree of consolidation U(Tv) = 1 − Σ (2/M²) exp(−M² Tv). */
export function averageDegree(Tv: number, terms = 200): number {
  let s = 0;
  for (let m = 0; m < terms; m++) {
    const M = (Math.PI / 2) * (2 * m + 1);
    s += (2 / (M * M)) * Math.exp(-M * M * Tv);
  }
  return 1 - s;
}

/** Isochrone: [u/u0, Z] samples for Z = z/Hdr in [0, 2] (double drainage, layer thickness 2Hdr). */
export function isochrone(Tv: number, n = 80): [number, number][] {
  return Array.from({length: n + 1}, (_, i) => {
    const Z = (2 * i) / n;
    return [excessPorePressureRatio(Z, Tv), Z];
  });
}
