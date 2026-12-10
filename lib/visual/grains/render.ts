/** Draws and animates a cloud of grains that moves between 3D forms, and runs each form's own motion. */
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
  private out = [0, 0, 0, 0];

  constructor(readonly forms: Form[], readonly view: View, readonly timing: Timing, seed = 3) {
    this.N = forms[0].pts.length;
    this.from = new Float32Array(this.N * 4);
    this.pos = new Float32Array(this.N * 4);
    this.look = new Float32Array(this.N * 4);
    const r = rng(seed);
    forms[0].pts.forEach((p, i) => { this.pos.set((p.slice(0, 4) as number[]), i * 4); this.from.set((p.slice(0, 4) as number[]), i * 4); });
    for (let i = 0; i < this.N; i++) this.look.set([0.55 + r() * 0.7, 0.4 + r() * 0.45, r() * Math.PI, r() * 6.28], i * 4);
  }

  go(i: number, now: number) {
    this.from.set(this.pos);
    this.fitFrom = this.currentFit(now);
    this.cur = i; this.t0 = now;
  }

  /** Show form i at once, at the end of its motion (used when motion is reduced). */
  set(i: number, now: number) {
    const f = this.forms[i];
    f.pts.forEach((p, j) => { if (f.motion) { f.motion(p, j, 1, 0, this.out); this.pos.set(this.out, j * 4); } else this.pos.set((p.slice(0, 4) as number[]), j * 4); });
    this.from.set(this.pos); this.cur = i; this.t0 = now - 1e7; this.fitFrom = null;
  }

  holdOf(i: number) { return this.forms[i].holdMs ?? this.timing.holdMs; }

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
    const {yaw, pitch, sway} = this.view, o = this.out;
    this.fits = this.forms.map(f => {
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (let q = 0; q <= 6; q++) {
        const cam = camera(yaw - sway + (sway * q) / 3, pitch);
        for (const t of f.motion ? [0, 0.5, 1] : [0]) for (let i = 0; i < f.pts.length; i += 3) {
          const p = f.pts[i];
          if (f.motion) f.motion(p, i, t, 0, o); else { o[0] = p[0]; o[1] = p[1]; o[2] = p[2]; o[3] = p[3]; }
          if (o[3] < 0.05) continue;
          const [X, Y] = cam(o[0], o[1], o[2]);
          if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y;
        }
      }
      return {k: Math.min((w - 2 * pad) / (x1 - x0), (h - 2 * pad) / (y1 - y0)), mx: (x0 + x1) / 2, my: (y0 + y1) / 2};
    });
  }

  /** Advance and draw one frame. Returns true when the current form has finished its hold. */
  draw(g: CanvasRenderingContext2D, size: {w: number; h: number; d: number}, now: number, ink: string, opts: {still: boolean; calm?: boolean; pointer?: [number, number] | null; pad?: number; scale?: number}) {
    const {w, h, d} = size, {moveMs, staggerMs} = this.timing, still = opts.still, calm = still || !!opts.calm;
    this.fit(w, h, (opts.pad ?? 12) * d);
    const fit = this.currentFit(now), sc = fit.k, cx = w / 2 - fit.mx * sc, cy = h / 2 - fit.my * sc;
    const yaw = this.view.yaw + (calm ? 0 : this.view.sway * Math.sin((now / this.view.periodMs) * Math.PI * 2));
    const form = this.forms[this.cur], T = form.pts, motion = form.motion, hold = this.holdOf(this.cur);
    const cam = camera(yaw, this.view.pitch), el = now - this.t0, N = this.N, P = this.pos, F = this.from, L = this.look, o = this.out;
    const th = still ? 1 : Math.min(Math.max((el - moveMs - staggerMs) / hold, 0), 1);
    g.clearRect(0, 0, w, h);
    g.fillStyle = ink;
    const ptr = opts.pointer, rr = (60 * d) ** 2, gs = opts.scale ?? 1;
    for (let i = 0; i < N; i++) {
      const t = T[i], j = i * 4, delay = (i / N) * staggerMs;
      if (motion) motion(t, i, th, still ? 0 : now, o); else { o[0] = t[0]; o[1] = t[1]; o[2] = t[2]; o[3] = t[3]; }
      const k = still ? 1 : ease(Math.min(Math.max((el - delay) / moveMs, 0), 1));
      for (let c = 0; c < 4; c++) P[j + c] = F[j + c] + (o[c] - F[j + c]) * k;
      const wgt = P[j + 3];
      if (wgt < 0.02) continue;
      const [X, Y, Z] = cam(P[j], P[j + 1], P[j + 2]);
      let x = cx + X * sc, y = cy + Y * sc;
      if (!calm) { x += Math.sin(now / 1400 + L[j + 3]) * 0.7 * d; y += Math.cos(now / 1700 + L[j + 3]) * 0.7 * d; }
      if (ptr) { const dx = x - ptr[0] * d, dy = y - ptr[1] * d, q = dx * dx + dy * dy; if (q < rr) { const f = ((1 - q / rr) * 14 * d) / Math.sqrt(q + 1); x += dx * f; y += dy * f; } }
      const depth = Math.min(Math.max((Z + 1.5) / 3, 0), 1);
      // key lines (high weight) are dark and slightly larger; fills stay light so the lines read clearly
      g.globalAlpha = (wgt > 0.85 ? 0.95 : 0.1 + 0.75 * wgt) * (1 - 0.4 * depth);
      const s = L[j] * d * (0.85 + 0.6 * wgt) * gs;
      g.beginPath(); g.ellipse(x, y, s, s * L[j + 1], L[j + 2] + yaw, 0, 6.283); g.fill();
    }
    g.globalAlpha = 1;
    return !still && el > moveMs + staggerMs + hold;
  }
}
