/**
 * ScienceFigure: frame for Class B (scientific) figures.
 * Geometry passed in must come from lib/visual/models/*, computed from the
 * model equations. Axes, units and a model caption tag are always drawn.
 */
import type {ReactNode} from 'react';
import {PALETTE} from '@/lib/visual/tokens';

export type Scales = {
  X: (v: number) => number;
  Y: (v: number) => number;
  /** SVG path through data points. */
  path: (pts: [number, number][], close?: boolean) => string;
  /** Data → pixel length along x (for circles drawn with equal scales). */
  kx: number;
  box: {x0: number; y0: number; x1: number; y1: number};
};

type Props = {
  title: string;
  model: string;
  params: string;
  caption: ReactNode;
  /** Plain-text alternative stating the equation and what is shown. */
  alt: string;
  xLabel: string;
  yLabel: string;
  x: [number, number];
  y: [number, number];
  xTicks: number[];
  yTicks: number[];
  /** Same data scale on both axes (needed for Mohr circles). */
  equal?: boolean;
  /** y grows downward (depth). */
  yDown?: boolean;
  children: (s: Scales) => ReactNode;
};

const W = 600, H = 430;
const fmt = (v: number) => String(+v.toFixed(2));

export default function ScienceFigure({title, model, params, caption, alt, xLabel, yLabel, x, y, xTicks, yTicks, equal, yDown, children}: Props) {
  let box = {x0: 74, y0: 66, x1: W - 28, y1: H - 62};
  let kx = (box.x1 - box.x0) / (x[1] - x[0]);
  let ky = (box.y1 - box.y0) / (y[1] - y[0]);
  if (equal) {
    const k = Math.min(kx, ky);
    kx = ky = k;
    box = {...box, x1: box.x0 + k * (x[1] - x[0]), y0: box.y1 - k * (y[1] - y[0])};
  }
  const X = (v: number) => box.x0 + (v - x[0]) * kx;
  const Y = (v: number) => (yDown ? box.y0 + (v - y[0]) * ky : box.y1 - (v - y[0]) * ky);
  const path = (pts: [number, number][], close = false) =>
    pts.map(([a, b], i) => `${i ? 'L' : 'M'}${X(a).toFixed(2)} ${Y(b).toFixed(2)}`).join('') + (close ? 'Z' : '');
  const x0line = x[0] <= 0 && x[1] >= 0 ? X(0) : box.x0;
  const axisY = yDown ? box.y0 : box.y1;
  return (
    <figure className="m-0 border rule bg-white p-4 md:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="serif text-[19px]">{title}</div>
        <span className="text-[11px] text-[#5d6c72] border border-[#cfd6d4] px-2 py-1"><span className="text-[9px] tracking-[.16em] uppercase">Model</span> · {model} · {params}</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto mt-3" role="img" aria-label={alt} fontFamily="Arial, Helvetica, sans-serif">
        <g stroke="#eef1ee" strokeWidth="1">
          {xTicks.map(t => <line key={`gx${t}`} x1={X(t)} x2={X(t)} y1={box.y0} y2={box.y1} />)}
          {yTicks.map(t => <line key={`gy${t}`} x1={box.x0} x2={box.x1} y1={Y(t)} y2={Y(t)} />)}
        </g>
        <g stroke={PALETTE.ink} strokeWidth="1.2" fill="none">
          <line x1={box.x0} x2={box.x1} y1={axisY} y2={axisY} />
          <line x1={x0line} x2={x0line} y1={box.y0} y2={box.y1} />
        </g>
        <g fill="#5d6a6e" fontSize="14">
          {xTicks.map(t => <text key={`tx${t}`} x={X(t)} y={yDown ? box.y0 - 10 : box.y1 + 20} textAnchor="middle">{fmt(t)}</text>)}
          {yTicks.map(t => <text key={`ty${t}`} x={x0line - 8} y={Y(t) + 5} textAnchor="end">{fmt(t)}</text>)}
        </g>
        <text x={box.x1} y={yDown ? box.y0 - 30 : box.y1 + 44} textAnchor="end" fontSize="15" fill={PALETTE.ink} fontFamily="Georgia, serif" fontStyle="italic">{xLabel}</text>
        {yDown
          ? <text x={x0line - 8} y={box.y1 + 26} textAnchor="end" fontSize="15" fill={PALETTE.ink} fontFamily="Georgia, serif" fontStyle="italic">{yLabel}</text>
          : <text x={x0line + 8} y={box.y0 + 16} fontSize="15" fill={PALETTE.ink} fontFamily="Georgia, serif" fontStyle="italic">{yLabel}</text>}
        {children({X, Y, path, kx, box})}
      </svg>
      <figcaption className="text-[12px] leading-6 text-[#5f6b6f] mt-2">{caption}</figcaption>
    </figure>
  );
}
