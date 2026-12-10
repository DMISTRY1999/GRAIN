/**
 * Modified Cam-Clay (Roscoe & Burland 1968), triaxial invariants p′, q.
 *   f = q² + M² p′ (p′ − p′c) = 0
 */
export type Pt = [number, number];

/** q on the yield ellipse at p′ (0 ≤ p′ ≤ p′c). */
export const yieldQ = (p: number, pc: number, M: number) => M * Math.sqrt(Math.max(p * (pc - p), 0));
export const yieldF = (p: number, q: number, pc: number, M: number) => q * q + M * M * p * (p - pc);
export const cslQ = (p: number, M: number) => M * p;

/** Apex of the yield ellipse: on the critical state line. */
export const apex = (pc: number, M: number): Pt => [pc / 2, (M * pc) / 2];

/** Sampled yield locus (upper half). */
export function yieldLocus(pc: number, M: number, n = 120): Pt[] {
  return Array.from({length: n + 1}, (_, i) => {
    const p = (pc * (1 - Math.cos((Math.PI * i) / n))) / 2; // cosine spacing for smooth ends
    return [p, yieldQ(p, pc, M)] as Pt;
  });
}

/**
 * Undrained effective stress path from a normally consolidated isotropic state p′0:
 *   p′/p′0 = (1 + η²/M²)^(−Λ),  Λ = (λ − κ)/λ,  η = q/p′
 * Ends on the CSL at p′ = 2^(−Λ) p′0.
 */
export function undrainedPathNC(p0: number, M: number, lambda: number, kappa: number, n = 80): Pt[] {
  const L = (lambda - kappa) / lambda;
  return Array.from({length: n + 1}, (_, i) => {
    const eta = (M * i) / n;
    const p = p0 * Math.pow(1 + (eta * eta) / (M * M), -L);
    return [p, eta * p] as Pt;
  });
}

/** Preconsolidation pressure of the yield surface passing through (p′, q). */
export const pcThrough = (p: number, q: number, M: number) => p + (q * q) / (M * M * p);

/** Γ = N − (λ − κ) ln 2 (MCC relation between CSL and NCL intercepts). */
export const gammaFromN = (N: number, lambda: number, kappa: number) => N - (lambda - kappa) * Math.log(2);
export const nclV = (p: number, N: number, lambda: number) => N - lambda * Math.log(p);
export const cslV = (p: number, Gamma: number, lambda: number) => Gamma - lambda * Math.log(p);
