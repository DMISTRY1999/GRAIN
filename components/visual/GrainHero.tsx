'use client';
import {useEffect, useMemo, useRef, useState} from 'react';
import {buildForms} from '@/lib/visual/field/forms';
import {prefersReducedMotion, useCanvasLoop} from './useCanvasLoop';

const HOLD = 3000, MOVE = 1300, STAGGER = 380;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

type Grain = {x: number; y: number; a: number; fx: number; fy: number; fa: number; s: number; e: number; ph: number; al: number};

/** Homepage hero: a cloud of grains that organises into geotechnical forms. */
export default function GrainHero() {
  const [count, setCount] = useState(3200);
  useEffect(() => { if (window.innerWidth < 760) setCount(1500); }, []);
  const forms = useMemo(() => buildForms(count), [count]);
  const grains = useMemo<Grain[]>(() => {
    let s = 11;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    return forms[0].pts.map(t => ({x: t[0], y: t[1], a: t[2], fx: t[0], fy: t[1], fa: t[2], s: 0.6 + rnd() * 0.9, e: 0.35 + rnd() * 0.5, ph: rnd() * 6.28, al: t[3]}));
  }, [forms]);
  const [cur, setCur] = useState(0);
  const state = useRef({cur: 0, t0: 0, pointer: null as null | [number, number], reduced: false});

  const go = (i: number) => {
    for (const p of grains) { p.fx = p.x; p.fy = p.y; p.fa = p.a; }
    state.current.cur = i; state.current.t0 = performance.now(); setCur(i);
  };
  useEffect(() => {
    state.current.reduced = prefersReducedMotion();
    state.current.cur = 0; setCur(0);
    const id = window.setTimeout(() => go(1), 700);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grains]);

  const ref = useCanvasLoop((g, {w, h, d}, now, theme) => {
    const st = state.current, F = forms[st.cur], T = F.pts, pad = 34 * d, side = Math.min(w - pad, h - 2 * pad), ox = (w - side) / 2, oy = (h - side) / 2;
    g.clearRect(0, 0, w, h); g.fillStyle = theme.ink;
    const el = now - st.t0;
    if (F.p3) {
      const yaw = 0.55 + (st.reduced ? 0 : 0.45 * Math.sin(now / 5200)), pit = 0.32, cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pit), sp = Math.sin(pit);
      const pr = (P: number, B: number, C: number) => { const X = P * cy + C * sy, Z = -P * sy + C * cy, Y = B * cp - Z * sp; return [0.16 + X * 0.34, 0.55 - Y * 0.34]; };
      F.p3.forEach((q, i) => { const [x, y] = pr(q[0], q[1], q[2]), [x2, y2] = pr(q[0] + q[3] * 0.01, q[1] + q[4] * 0.01, q[2] + q[5] * 0.01), t = T[i]; t[0] = x; t[1] = y; t[2] = Math.atan2(y2 - y, x2 - x); t[3] = q[6]; });
    }
    const p0 = st.pointer;
    for (let i = 0; i < grains.length; i++) {
      const p = grains[i], t = T[i], delay = Math.min(Math.max(t[0], 0), 1) * STAGGER, k = st.reduced ? 1 : ease(Math.min(Math.max((el - delay) / MOVE, 0), 1));
      p.x = p.fx + (t[0] - p.fx) * k; p.y = p.fy + (t[1] - p.fy) * k; p.a = p.fa + (t[2] - p.fa) * k; p.al = 0.35 + 0.65 * t[3];
      let x = ox + p.x * side, y = oy + p.y * side;
      if (!st.reduced) { x += Math.sin(now / 1400 + p.ph) * 1.2 * d; y += Math.cos(now / 1700 + p.ph) * 1.2 * d; }
      if (p0) { const dx = x - p0[0] * d, dy = y - p0[1] * d, q = dx * dx + dy * dy, rr = (60 * d) ** 2; if (q < rr) { const f = ((1 - q / rr) * 14 * d) / Math.sqrt(q + 1); x += dx * f; y += dy * f; } }
      g.globalAlpha = p.al * 0.8; g.beginPath(); g.ellipse(x, y, p.s * d * 1.5, p.s * d * p.e * 1.5, p.a, 0, 6.283); g.fill();
    }
    g.globalAlpha = 1;
    if (!st.reduced && el > HOLD + MOVE) go((st.cur + 1) % forms.length);
  });

  return (
    <div className="relative w-full h-[350px] md:h-[430px] overflow-hidden grid-paper border rule figure-bg"
      onPointerMove={e => { const r = e.currentTarget.getBoundingClientRect(); state.current.pointer = [e.clientX - r.left, e.clientY - r.top]; }}
      onPointerLeave={() => { state.current.pointer = null; }}>
      <canvas ref={ref} role="img" aria-label={`Thousands of grains drift together and organise into geotechnical forms. Now showing: ${forms[cur].name}.`} className="absolute inset-0 w-full h-full" />
      <div className="absolute top-4 left-5 text-[9px] tracking-[.18em] text-[#6f8084]" aria-hidden>FIELD STUDY / 01</div>
      <div className="absolute top-4 right-5 text-[9px] tracking-[.18em] text-[#6f8084]" aria-hidden>GRAIN · 2026</div>
      <div className="absolute bottom-5 left-5 text-[9px] tracking-[.18em] text-[#77888a]" aria-hidden>GEOMETRY · MATTER · MECHANICS</div>
      <div className="absolute bottom-3 right-3 flex" role="group" aria-label="Choose a form">
        {forms.map((f, i) => (
          <button key={f.name} type="button" aria-label={f.name} aria-current={i === cur} onClick={() => go(i)} className="hero-dot w-7 h-7 grid place-items-center">
            <span className={`block w-[7px] h-[7px] rounded-full border border-current transition-colors ${i === cur ? 'bg-current' : ''}`} />
          </button>
        ))}
      </div>
    </div>
  );
}
