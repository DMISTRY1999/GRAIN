/** Draws a striped figure on a 2D canvas: per-quad painter's sort with depth shading. */
import {lerp3, timeline, type FigureSpec, type Vec3} from './engine';

export type Fit = {k: number; mx: number; my: number};
export type Colours = {ink: [number, number, number]; paper: [number, number, number]};

export function parseColour(c: string): [number, number, number] {
  const m = c.trim().match(/^#([0-9a-f]{6})$/i);
  if (m) { const n = parseInt(m[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  const r = c.match(/[\d.]+/g);
  return r && r.length >= 3 ? [+r[0], +r[1], +r[2]] : [37, 43, 45];
}

function camera(yaw: number, pitch: number) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  // y up in the model; screen y grows downward. Z grows away from the viewer.
  return (p: Vec3): Vec3 => {
    const X = p[0] * cy + p[2] * sy, Z0 = -p[0] * sy + p[2] * cy;
    const Y = p[1] * cp + Z0 * sp, Z = -p[1] * sp + Z0 * cp;
    return [X, -Y, Z];
  };
}

/** Bounding box of every keyframe over the camera's sway, so the figure never leaves the frame. */
export function computeFit(spec: FigureSpec, w: number, h: number): Fit[] {
  return spec.keys.map(key => fitKeys(spec, [key], w, h));
}

function fitKeys(spec: FigureSpec, keys: FigureSpec['keys'], w: number, h: number): Fit {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const yaw of [spec.view.yaw - spec.view.sway, spec.view.yaw, spec.view.yaw + spec.view.sway]) {
    const cam = camera(yaw, spec.view.pitch);
    for (const key of keys) for (let k = 0; k < spec.stripes; k += 1) for (let v = 0; v <= 1; v += 0.05) {
      const [X, Y] = cam(key(k, 0.5, v, 0));
      x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y);
    }
  }
  return {k: Math.min((0.9 * w) / (x1 - x0), (0.86 * h) / (y1 - y0)), mx: (x0 + x1) / 2, my: (y0 + y1) / 2};
}

const LEVELS = 12;

export function drawFigure(g: CanvasRenderingContext2D, spec: FigureSpec, fits: Fit[], size: {w: number; h: number; d: number}, elapsed: number, now: number, colours: Colours, still: boolean) {
  const {w, h, d} = size, {i, f} = timeline(spec, elapsed);
  const yaw = spec.view.yaw + (still ? 0 : spec.view.sway * Math.sin(now / 4200));
  const F0 = fits[i], F1 = fits[i + 1], fit = {k: F0.k + (F1.k - F0.k) * f, mx: F0.mx + (F1.mx - F0.mx) * f, my: F0.my + (F1.my - F0.my) * f};
  const cam = camera(yaw, spec.view.pitch), sc = fit.k, cx = w / 2 - fit.mx * sc, cy = h / 2 - fit.my * sc;
  const A = spec.keys[i], B = spec.keys[i + 1], M = spec.samples, S = spec.stripes, t = still ? 0 : now;
  const at = (k: number, s: number, v: number) => { const p = cam(f <= 0 ? A(k, s, v, t) : f >= 1 ? B(k, s, v, t) : lerp3(A(k, s, v, t), B(k, s, v, t), f)); return [cx + p[0] * sc, cy + p[1] * sc, p[2]]; };

  const quads: {p: number[]; z: number}[] = [];
  let zmin = Infinity, zmax = -Infinity;
  for (let k = 0; k < S; k++) {
    let pa = at(k, 0, 0), pb = at(k, 1, 0);
    for (let m = 1; m <= M; m++) {
      const v = m / M, qa = at(k, 0, v), qb = at(k, 1, v), z = (pa[2] + pb[2] + qa[2] + qb[2]) / 4;
      quads.push({p: [pa[0], pa[1], qa[0], qa[1], qb[0], qb[1], pb[0], pb[1]], z});
      if (z < zmin) zmin = z; if (z > zmax) zmax = z;
      pa = qa; pb = qb;
    }
  }
  quads.sort((a, b) => b.z - a.z);
  const fills = Array.from({length: LEVELS}, (_, l) => {
    const m = 0.62 * (l / (LEVELS - 1)), c = colours.ink.map((v, j) => Math.round(v + (colours.paper[j] - v) * m));
    return `rgb(${c[0]},${c[1]},${c[2]})`;
  });
  g.clearRect(0, 0, w, h);
  g.lineWidth = 0.6 * d; g.lineJoin = 'round';
  const span = zmax - zmin || 1;
  for (const q of quads) {
    const c = fills[Math.min(LEVELS - 1, Math.floor(((q.z - zmin) / span) * LEVELS))];
    g.fillStyle = c; g.strokeStyle = c;
    const p = q.p;
    g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[2], p[3]); g.lineTo(p[4], p[5]); g.lineTo(p[6], p[7]); g.closePath(); g.fill(); g.stroke();
  }

  // Network nodes: rings drawn over the connections while the network keyframe shows.
  if (spec.nodes) {
    const wt = (i === spec.nodes.key ? 1 - f : 0) + (i + 1 === spec.nodes.key ? f : 0);
    if (wt > 0.01) {
      g.globalAlpha = wt;
      const r = Math.max(5 * d, 0.075 * sc);
      for (const n of spec.nodes.points) {
        const p = cam(n), x = cx + p[0] * sc, y = cy + p[1] * sc;
        g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2);
        g.fillStyle = `rgb(${colours.paper.join(',')})`; g.fill();
        g.lineWidth = 1.6 * d; g.strokeStyle = fills[0]; g.stroke();
        g.beginPath(); g.arc(x, y, r * 0.38, 0, Math.PI * 2); g.fillStyle = fills[0]; g.fill();
      }
      g.globalAlpha = 1;
    }
  }
}
