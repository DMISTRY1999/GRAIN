/** Draws and animates a cloud of grains that moves between 3D forms. */
import type {Form} from './sample';
import {rng} from './sample';

export type View = {yaw: number; pitch: number; sway: number; periodMs: number};
export type Timing = {moveMs: number; holdMs: number; staggerMs: number};
type Fit = {k: number; mx: number; my: number};

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const camera = (yaw: number, pitch: number) => {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  return (x: number, y: number, z: number): [number, number, number] => {
    const X = x * cy + z * sy, Z0 = -x * sy + z * cy;
    return [X, -(y * cp + Z0 * sp), -y * sp + Z0 * cp];
  };
};

export class GrainCloud {
  readonly N: number;
  cur = 0;
  private t0 = 0;
  private from: Float32Array;
  private pos: Float32Array;
  private look: Float32Array; // per grain: size, eccentricity, angle, phase
  private fits: Fit[] = [];
  private fitFrom: Fit | null = null;
  private fitFor = '';

  constructor(readonly forms: Form[], readonly view: View, readonly timing: Timing, seed = 3) {
    this.N = forms[0].pts.length;
    this.from = new Float32Array(this.N * 4);
    this.pos = new Float32Array(this.N * 4);
    this.look = new Float32Array(this.N * 4);
    const r = rng(seed);
    forms[0].pts.forEach((p, i) => { this.pos.set(p, i * 4); this.from.set(p, i * 4); });
    for (let i = 0; i < this.N; i++) this.look.set([0.55 + r() * 0.8, 0.35 + r() * 0.5, r() * Math.PI, r() * 6.28], i * 4);
  }

  /** Start moving to form i from wherever the grains are now. */
  go(i: number, now: number) {
    this.from.set(this.pos);
    this.fitFrom = this.currentFit(now);
    this.cur = i; this.t0 = now;
  }

  /** Show form i at once (no motion). */
  set(i: number, now: number) {
    this.forms[i].pts.forEach((p, j) => this.pos.set(p, j * 4));
    this.from.set(this.pos); this.cur = i; this.t0 = now - 1e7; this.fitFrom = null;
  }

  get cycleMs() { return this.timing.moveMs + this.timing.staggerMs + this.timing.holdMs; }

  private progress(now: number) { const {moveMs, staggerMs} = this.timing; return Math.min(Math.max((now - this.t0) / (moveMs + staggerMs), 0), 1); }

  private currentFit(now: number): Fit {
    const to = this.fits[this.cur];
    if (!to) return {k: 1, mx: 0, my: 0};
    if (!this.fitFrom) return to;
    const f = ease(this.progress(now)), a = this.fitFrom;
    return {k: a.k + (to.k - a.k) * f, mx: a.mx + (to.mx - a.mx) * f, my: a.my + (to.my - a.my) * f};
  }

  private fit(w: number, h: number, pad: number) {
    const key = `${w}x${h}x${pad}`;
    if (key === this.fitFor) return;
    this.fitFor = key;
    const {yaw, pitch, sway} = this.view;
    this.fits = this.forms.map(f => {
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const yw of [yaw - sway, yaw, yaw + sway]) {
        const cam = camera(yw, pitch);
        for (let i = 0; i < f.pts.length; i += 3) { const p = f.pts[i], [X, Y] = cam(p[0], p[1], p[2]); if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; }
      }
      return {k: Math.min((w - 2 * pad) / (x1 - x0), (h - 2 * pad) / (y1 - y0)), mx: (x0 + x1) / 2, my: (y0 + y1) / 2};
    });
  }

  /** Advance and draw one frame. Returns true when the current form has finished its hold. */
  draw(g: CanvasRenderingContext2D, size: {w: number; h: number; d: number}, now: number, ink: string, opts: {still: boolean; pointer?: [number, number] | null; pad?: number; scale?: number}) {
    const {w, h, d} = size, {moveMs, staggerMs} = this.timing, still = opts.still;
    this.fit(w, h, (opts.pad ?? 12) * d);
    const fit = this.currentFit(now), sc = fit.k, cx = w / 2 - fit.mx * sc, cy = h / 2 - fit.my * sc;
    const yaw = this.view.yaw + (still ? 0 : this.view.sway * Math.sin((now / this.view.periodMs) * Math.PI * 2));
    const cam = camera(yaw, this.view.pitch), T = this.forms[this.cur].pts, el = now - this.t0, N = this.N, P = this.pos, F = this.from, L = this.look;
    g.clearRect(0, 0, w, h);
    g.fillStyle = ink;
    const ptr = opts.pointer, rr = (60 * d) ** 2, gs = opts.scale ?? 1;
    for (let i = 0; i < N; i++) {
      const t = T[i], o = i * 4, delay = (i / N) * staggerMs;
      const k = still ? 1 : ease(Math.min(Math.max((el - delay) / moveMs, 0), 1));
      for (let c = 0; c < 4; c++) P[o + c] = F[o + c] + (t[c] - F[o + c]) * k;
      const [X, Y, Z] = cam(P[o], P[o + 1], P[o + 2]);
      let x = cx + X * sc, y = cy + Y * sc;
      if (!still) { x += Math.sin(now / 1400 + L[o + 3]) * 0.9 * d; y += Math.cos(now / 1700 + L[o + 3]) * 0.9 * d; }
      if (ptr) { const dx = x - ptr[0] * d, dy = y - ptr[1] * d, q = dx * dx + dy * dy; if (q < rr) { const f = ((1 - q / rr) * 14 * d) / Math.sqrt(q + 1); x += dx * f; y += dy * f; } }
      const wgt = P[o + 3], depth = Math.min(Math.max((Z + 1.5) / 3, 0), 1);
      g.globalAlpha = (0.28 + 0.72 * wgt) * (1 - 0.45 * depth);
      const s = L[o] * d * (1 + 0.45 * wgt) * gs;
      g.beginPath(); g.ellipse(x, y, s, s * L[o + 1], L[o + 2] + yaw, 0, 6.283); g.fill();
    }
    g.globalAlpha = 1;
    return !still && el > moveMs + staggerMs + this.timing.holdMs;
  }
}
