/** Class B figures computed from lib/visual/models. Server components. */
import ScienceFigure from './ScienceFigure';
import {PALETTE, TINTS} from '@/lib/visual/tokens';
import {failurePlaneAngle, mohrCircle, sigma1AtFailure, tangentPoint, tensileIntercept, Mcompression} from '@/lib/visual/models/mohrCoulomb';
import {apex, undrainedPathNC, yieldLocus} from '@/lib/visual/models/camClay';
import {averageDegree, isochrone} from '@/lib/visual/models/terzaghi';

const label = {fontSize: 14, fill: PALETTE.ink} as const;
const quiet = {fontSize: 13, fill: '#5d6a6e'} as const;

export function MohrCoulombFigure({phi = 30, c = 10, sigma3 = 50}: {phi?: number; c?: number; sigma3?: number}) {
  const s1 = sigma1AtFailure(sigma3, phi, c);
  const {centre, radius} = mohrCircle(s1, sigma3);
  const tp = tangentPoint(s1, sigma3, phi);
  const xi = tensileIntercept(phi, c);
  const env = (s: number) => c + s * Math.tan((phi * Math.PI) / 180);
  return (
    <ScienceFigure
      title="Mohr–Coulomb failure" model="Mohr–Coulomb" params={`φ′ = ${phi}°, c′ = ${c} kPa`}
      alt={`Mohr–Coulomb failure envelope tau = c' + sigma' tan phi' with phi' = ${phi} degrees and c' = ${c} kPa, and the Mohr circle at failure for sigma'3 = ${sigma3} kPa, sigma'1 = ${s1.toFixed(1)} kPa, tangent to the envelope.`}
      xLabel="σ′ (kPa)" yLabel="τ (kPa)" x={[-30, 200]} y={[0, 130]} xTicks={[0, 50, 100, 150, 200]} yTicks={[50, 100]} equal
      caption={<>The Mohr circle at failure (σ′₃ = {sigma3} kPa, σ′₁ = {s1.toFixed(1)} kPa) is tangent to τ<sub>f</sub> = c′ + σ′ tan φ′. The failure plane is inclined at 45° + φ′/2 = {failurePlaneAngle(phi)}° to the major principal plane. Both axes use the same scale, so the circle is a true circle.</>}
    >
      {({X, Y, kx}) => (
        <>
          <path d={`M${X(sigma3)} ${Y(0)}A${radius * kx} ${radius * kx} 0 0 1 ${X(s1)} ${Y(0)}`} fill={TINTS.lumen} fillOpacity="0.1" stroke={TINTS.lumen} strokeWidth="2" />
          <line x1={X(xi)} y1={Y(0)} x2={X(195)} y2={Y(env(195))} stroke={TINTS.quest} strokeWidth="2.5" />
          <line x1={X(centre)} y1={Y(0)} x2={X(tp.sigma)} y2={Y(tp.tau)} stroke={PALETTE.grainEdge} strokeDasharray="4 4" />
          <circle cx={X(tp.sigma)} cy={Y(tp.tau)} r="4.5" fill={TINTS.quest} />
          <text x={X(tp.sigma) - 10} y={Y(tp.tau) - 10} textAnchor="end" {...quiet}>tangent point</text>
          <text x={X(150)} y={Y(env(150)) - 14} textAnchor="end" {...label} fontFamily="Georgia, serif" fontStyle="italic">τf = c′ + σ′ tan φ′</text>
          <text x={X(sigma3)} y={Y(0) - 8} textAnchor="middle" {...quiet}>σ′₃</text>
          <text x={X(s1)} y={Y(0) - 8} textAnchor="middle" {...quiet}>σ′₁</text>
        </>
      )}
    </ScienceFigure>
  );
}

export function CamClayFigure({M = 1.2, lambda = 0.2, kappa = 0.04}: {M?: number; lambda?: number; kappa?: number}) {
  const L = (lambda - kappa) / lambda;
  const path = undrainedPathNC(1, M, lambda, kappa);
  const end = path[path.length - 1];
  const pcF = end[0] * 2; // final yield surface has its apex at the end point
  const phi = (Math.asin((3 * M) / (6 + M)) * 180) / Math.PI;
  return (
    <ScienceFigure
      title="Modified Cam-Clay yield surface" model="Modified Cam-Clay" params={`M = ${M}, λ = ${lambda}, κ = ${kappa}`}
      alt={`Modified Cam-Clay yield ellipse q squared + M squared p'(p' - p'c) = 0 with M = ${M}, normalised by p'c0. The critical state line q = M p' passes through the ellipse apex. The undrained path of a normally consolidated sample ends on the critical state line at p' = ${end[0].toFixed(2)} p'c0.`}
      xLabel="p′ / p′c0" yLabel="q / p′c0" x={[0, 1.2]} y={[0, 0.8]} xTicks={[0, 0.25, 0.5, 0.75, 1]} yTicks={[0.2, 0.4, 0.6, 0.8]}
      caption={<>Yield locus f = q² + M² p′(p′ − p′c) = 0, an ellipse through the origin and p′c with its apex on the critical state line q = M p′ (M = {M} ↔ φ′ ≈ {phi.toFixed(1)}° in triaxial compression; Mohr–Coulomb gives M = {Mcompression(30).toFixed(2)} for φ′ = 30°). The undrained path of a normally consolidated sample, p′/p′0 = (1 + η²/M²)<sup>−Λ</sup> with Λ = {L.toFixed(2)}, ends on the CSL at p′ = 2<sup>−Λ</sup>p′c0 ≈ {end[0].toFixed(2)} p′c0, at the apex of the hardened yield surface (p′c ≈ {pcF.toFixed(2)} p′c0).</>}
    >
      {({X, Y, path: pth}) => {
        const a = apex(1, M);
        return (
          <>
            <path d={pth(yieldLocus(1, M))} fill={TINTS.quest} fillOpacity="0.08" stroke={TINTS.quest} strokeWidth="2.5" />
            <path d={pth(yieldLocus(pcF, M))} fill="none" stroke={TINTS.quest} strokeWidth="1.5" strokeDasharray="6 5" />
            <path d={pth([[0, 0], [0.8 / M, 0.8]])} stroke={PALETTE.ink} strokeWidth="1.6" fill="none" />
            <path d={pth(path)} fill="none" stroke={TINTS.craft} strokeWidth="2.5" />
            <circle cx={X(1)} cy={Y(0)} r="4.5" fill={TINTS.craft} />
            <circle cx={X(end[0])} cy={Y(end[1])} r="4.5" fill={TINTS.craft} />
            <circle cx={X(a[0])} cy={Y(a[1])} r="3.5" fill={TINTS.quest} />
            <text x={X(0.8 / M) + 8} y={Y(0.8) + 16} {...label} fontFamily="Georgia, serif" fontStyle="italic">CSL: q = M p′</text>
            <text x={X(0.92)} y={Y(0.2)} {...quiet} textAnchor="end">undrained path</text>
            <text x={X(0.12)} y={Y(0.2)} {...quiet}>initial yield surface</text>
            <text x={X(0.63)} y={Y(0.73)} {...quiet}>hardened yield surface</text>
          </>
        );
      }}
    </ScienceFigure>
  );
}

export function TerzaghiFigure({times = [0.1, 0.3, 0.5, 0.8]}: {times?: number[]}) {
  return (
    <ScienceFigure
      title="Terzaghi consolidation isochrones" model="Terzaghi 1D" params="double drainage"
      alt={`Isochrones of excess pore pressure ratio u/u0 against normalised depth z/Hdr for time factors ${times.join(', ')}, from the Terzaghi series solution. Pressure dissipates first near the drainage boundaries.`}
      xLabel="u / u0" yLabel="z / Hdr" x={[0, 1.05]} y={[0, 2]} xTicks={[0, 0.25, 0.5, 0.75, 1]} yTicks={[0.5, 1, 1.5, 2]} yDown
      caption={<>Isochrones u/u₀ = Σ (2/M) sin(Mz/H<sub>dr</sub>) e<sup>−M²T<sub>v</sub></sup>, M = π(2m+1)/2, for a layer drained at top and bottom. Curves are labelled with T<sub>v</sub> = c<sub>v</sub>t/H<sub>dr</sub>²; the average degree of consolidation is {times.map(t => `U = ${Math.round(averageDegree(t) * 100)}% at Tv ${t}`).join(', ')}.</>}
    >
      {({X, Y, path}) => (
        <>
          {times.map((Tv, i) => {
            const pts = isochrone(Tv);
            const mid = pts[Math.floor(pts.length / 2)];
            return (
              <g key={Tv}>
                <path d={path(pts)} fill="none" stroke={i % 2 ? TINTS.lumen : TINTS.quest} strokeWidth="2.2" />
                <text x={X(mid[0]) + 7} y={Y(mid[1]) - 7} fontSize="13" fill="#4f5b5f">Tv {Tv}</text>
              </g>
            );
          })}
        </>
      )}
    </ScienceFigure>
  );
}
