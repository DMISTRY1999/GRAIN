/**
 * Mohr–Coulomb failure criterion (effective stress, compression positive).
 *   τf = c′ + σ′n tan φ′
 * References: standard soil mechanics texts (e.g. Wood 1990, ch. 2–3).
 */
const rad = (deg: number) => (deg * Math.PI) / 180;

/** Shear strength on a plane with normal effective stress σ′n. */
export const shearStrength = (sigmaN: number, phiDeg: number, c: number) => c + sigmaN * Math.tan(rad(phiDeg));

/** Major principal stress at failure for a given σ′3 (Rankine passive coefficient form). */
export function sigma1AtFailure(sigma3: number, phiDeg: number, c: number): number {
  const kp = Math.tan(Math.PI / 4 + rad(phiDeg) / 2);
  return sigma3 * kp * kp + 2 * c * kp;
}

export const mohrCircle = (sigma1: number, sigma3: number) => ({centre: (sigma1 + sigma3) / 2, radius: (sigma1 - sigma3) / 2});

/** Point where the Mohr circle at failure touches the envelope. */
export function tangentPoint(sigma1: number, sigma3: number, phiDeg: number) {
  const {centre, radius} = mohrCircle(sigma1, sigma3);
  const p = rad(phiDeg);
  return {sigma: centre - radius * Math.sin(p), tau: radius * Math.cos(p)};
}

/** Failure plane inclination to the major principal plane (degrees). */
export const failurePlaneAngle = (phiDeg: number) => 45 + phiDeg / 2;

/** Intercept of the envelope on the σ′ axis (apex of the pyramid in principal stress space): −c′ cot φ′. */
export const tensileIntercept = (phiDeg: number, c: number) => -c / Math.tan(rad(phiDeg));

/** Critical-state / failure stress ratio in p′–q for c′ = 0. */
export const Mcompression = (phiDeg: number) => (6 * Math.sin(rad(phiDeg))) / (3 - Math.sin(rad(phiDeg)));
export const Mextension = (phiDeg: number) => (6 * Math.sin(rad(phiDeg))) / (3 + Math.sin(rad(phiDeg)));
/** Inverse of Mcompression. */
export const phiFromMcompression = (M: number) => (Math.asin((3 * M) / (6 + M)) * 180) / Math.PI;
