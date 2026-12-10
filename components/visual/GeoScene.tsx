'use client';
/**
 * GeoScene: the single reusable renderer for every GRAIN visual.
 * Camera (1000 × 640 orthographic frame), light, palette and motion come
 * from lib/visual/tokens.ts and are intentionally not props.
 */
import {useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore} from 'react';
import {FRAME, LIGHT, MOTION, PALETTE, RIBBON_WIDTH, TINTS, type Tint} from '@/lib/visual/tokens';
import {GRAIN_POINTS, SHAPES, closedPath, grainPoints, openPath} from '@/lib/visual/geometry/grain';
import {timeline} from '@/lib/visual/geometry/tween';
import {between, stateFrame, type Frame} from '@/lib/visual/interpolate';
import type {SceneState} from '@/lib/visual/scene';
import {requestSlot, tryInstantSlot} from '@/lib/visual/scheduler';

const SHAPE_PATHS = SHAPES.map(s => closedPath(grainPoints(s, GRAIN_POINTS), 4));

export type GeoSceneProps = {
  states: SceneState[];
  /** Accessible name (required). */
  label: string;
  description?: string;
  tint?: Tint;
  /** once: plays after load. on-visible: plays when scrolled into view. manual: only via controls/hover. */
  play?: 'once' | 'on-visible' | 'manual';
  /** Scenes with the same group animate together under one scheduler slot. */
  group?: string;
  /** Delay before this member starts (ms), e.g. card stagger. */
  delayMs?: number;
  durationMs?: number;
  holdMs?: number;
  /** Replay when the closest [data-replay-root] is hovered or focused. */
  replayOnHover?: boolean;
  /** Show pause / replay button. */
  controls?: boolean;
  /** What reduced-motion users see: the final still, or a strip of all states. */
  reducedMotion?: 'final' | 'strip';
  className?: string;
  onStateChange?: (index: number) => void;
};

function subscribeReduced(cb: () => void) {
  const m = window.matchMedia('(prefers-reduced-motion: reduce)');
  m.addEventListener('change', cb);
  return () => m.removeEventListener('change', cb);
}
const getReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export function usePrefersReducedMotion() {
  return useSyncExternalStore(subscribeReduced, getReduced, () => false);
}

export function SceneSvg({frame, tint = 'neutral', label, description, idBase}: {frame: Frame; tint?: Tint; label?: string; description?: string; idBase: string}) {
  const color = TINTS[tint];
  const descId = description ? `${idBase}-desc` : undefined;
  return (
    <svg viewBox={`0 0 ${FRAME.width} ${FRAME.height}`} preserveAspectRatio="xMidYMid meet" className="block w-full h-full"
      role={label ? 'img' : undefined} aria-label={label} aria-describedby={descId} aria-hidden={label ? undefined : true}>
      {description && <desc id={descId}>{description}</desc>}
      {frame.water > 0.005 && <rect x="0" y="0" width={FRAME.width} height={FRAME.height} fill={PALETTE.water} opacity={0.55 * frame.water} />}
      {frame.guides.map((g, i) => (
        <line key={i} x1={g.l[0]} y1={g.l[1]} x2={g.l[2]} y2={g.l[3]} stroke={PALETTE.grainEdge} strokeWidth="1" vectorEffect="non-scaling-stroke" opacity={0.75 * g.alpha} />
      ))}
      {frame.ribbons.map((r, i) => {
        const d = openPath(r.pts);
        return (
          <g key={i} opacity={r.opacity ?? 1}>
            <path d={d} fill="none" stroke={color} strokeWidth={RIBBON_WIDTH} strokeLinecap="round" strokeLinejoin="round" />
            <path d={d} fill="none" stroke="#fff" strokeOpacity={0.32} strokeWidth={RIBBON_WIDTH * 0.28} strokeLinecap="round" transform="translate(-2 -3)" />
          </g>
        );
      })}
      {frame.grains.map(g => {
        const s = 20 * g.size;
        const o = g.opacity ?? 1;
        if (o < 0.01) return null;
        const act = g.active ?? 0;
        const rot = `rotate(${g.rot.toFixed(1)}) scale(${s.toFixed(2)})`;
        const d = SHAPE_PATHS[g.shape];
        const off = LIGHT.highlightOffset * s;
        return (
          <g key={g.id} transform={`translate(${g.x.toFixed(1)} ${g.y.toFixed(1)})`} opacity={o}>
            <path d={d} transform={rot} fill={PALETTE.grainFill} stroke={PALETTE.grainEdge} strokeWidth="1" vectorEffect="non-scaling-stroke" />
            {act > 0.01 && <path d={d} transform={rot} fill={color} opacity={0.85 * act} />}
            <path d={d} transform={`translate(${off.toFixed(1)} ${off.toFixed(1)}) rotate(${g.rot.toFixed(1)}) scale(${(s * LIGHT.highlightScale).toFixed(2)})`} fill="#fff" opacity={LIGHT.highlightOpacity * (1 - 0.6 * act)} />
          </g>
        );
      })}
      {frame.contacts.map((c, i) => (
        <line key={i} x1={c.a.x} y1={c.a.y} x2={c.b.x} y2={c.b.y} stroke={color} strokeWidth="2.2" strokeLinecap="round" opacity={0.55 * c.alpha} />
      ))}
      {frame.plate && (
        <g opacity={frame.plate.alpha}>
          <rect x="190" y={frame.plate.y - 12} width="620" height="12" fill={color} />
          {[300, 500, 700].map(x => (
            <path key={x} d={`M${x} ${frame.plate!.y - 52}V${frame.plate!.y - 20}m-7 -9l7 9l7 -9`} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          ))}
        </g>
      )}
    </svg>
  );
}

export default function GeoScene({
  states, label, description, tint = 'neutral', play = 'on-visible', group, delayMs = 0,
  durationMs = MOTION.stepMs, holdMs = MOTION.holdMs, replayOnHover = false, controls = false,
  reducedMotion = 'final', className = '', onStateChange,
}: GeoSceneProps) {
  const idBase = useId().replace(/:/g, '');
  const reduced = usePrefersReducedMotion();
  const tl = useMemo(() => timeline(states.length, durationMs, holdMs, MOTION.maxStaggerMs), [states.length, durationMs, holdMs]);
  /** null = resting on the final state. */
  const [ms, setMs] = useState<number | null>(null);
  const [status, setStatus] = useState<'idle' | 'playing' | 'paused' | 'done'>('idle');
  const root = useRef<HTMLDivElement>(null);
  const raf = useRef(0);
  const clock = useRef({ms: 0, last: 0, paused: false});
  const releaseRef = useRef<(() => void) | null>(null);
  const played = useRef(false);
  const lastIndex = useRef(-1);

  const finish = useCallback(() => {
    cancelAnimationFrame(raf.current);
    setMs(null);
    setStatus('done');
    releaseRef.current?.();
    releaseRef.current = null;
  }, []);

  const run = useCallback(() => {
    clock.current = {ms: -delayMs, last: performance.now(), paused: false};
    setStatus('playing');
    const tick = (now: number) => {
      const c = clock.current;
      const dt = Math.min(now - c.last, 50);
      c.last = now;
      if (!c.paused) c.ms += dt;
      if (c.ms >= tl.total) return finish();
      setMs(Math.max(c.ms, 0));
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  }, [delayMs, finish, tl.total]);

  const start = useCallback((instant = false) => {
    if (reduced || states.length < 2) return;
    played.current = true;
    const grant = () => run();
    const rel = instant ? tryInstantSlot(group ?? idBase, grant) : requestSlot(group ?? idBase, grant);
    if (rel) releaseRef.current = rel;
  }, [reduced, states.length, run, group, idBase]);

  // Autoplay triggers.
  useEffect(() => {
    if (reduced || play === 'manual') return;
    const el = root.current;
    if (!el) return;
    let idle = 0;
    if (play === 'once') {
      idle = window.setTimeout(() => start(), 350);
      const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting && releaseRef.current) finish(); });
      io.observe(el);
      return () => { clearTimeout(idle); io.disconnect(); };
    }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !played.current) start();
      else if (!e.isIntersecting && releaseRef.current) finish();
    }, {threshold: 0.35});
    io.observe(el);
    return () => io.disconnect();
  }, [play, reduced, start, finish]);

  // Hover / focus replay on the closest replay root (e.g. a platform card).
  useEffect(() => {
    if (!replayOnHover || reduced) return;
    const host = root.current?.closest('[data-replay-root]');
    if (!host) return;
    const onEnter = () => { if (!releaseRef.current) start(true); };
    host.addEventListener('mouseenter', onEnter);
    host.addEventListener('focusin', onEnter);
    return () => { host.removeEventListener('mouseenter', onEnter); host.removeEventListener('focusin', onEnter); };
  }, [replayOnHover, reduced, start]);

  useEffect(() => () => { cancelAnimationFrame(raf.current); releaseRef.current?.(); }, []);

  const frame = useMemo(() => {
    if (ms === null) return stateFrame(states[states.length - 1]);
    const {from, p, segMs} = tl.at(ms);
    if (p === 0) return stateFrame(states[from]);
    return between(states[from], states[from + 1], segMs, durationMs);
  }, [ms, states, tl, durationMs]);

  useEffect(() => {
    if (!onStateChange) return;
    const idx = ms === null ? states.length - 1 : tl.at(ms).from;
    if (idx !== lastIndex.current) { lastIndex.current = idx; onStateChange(idx); }
  }, [ms, onStateChange, states.length, tl]);

  if (reduced && reducedMotion === 'strip' && states.length > 1) {
    return (
      <div className={`grid gap-2 ${className}`} style={{gridTemplateColumns: `repeat(${Math.min(states.length, 4)}, minmax(0, 1fr))`}} role="group" aria-label={label}>
        {states.map((s, i) => (
          <figure key={i} className="m-0">
            <div className="aspect-[25/16] border rule bg-white"><SceneSvg frame={stateFrame(s)} tint={tint} idBase={`${idBase}-${i}`} /></div>
            <figcaption className="text-[10px] leading-4 text-[#6d797c] mt-1">{i + 1}. {s.caption}</figcaption>
          </figure>
        ))}
      </div>
    );
  }

  const togglePause = () => {
    if (status === 'playing') { clock.current.paused = true; setStatus('paused'); }
    else if (status === 'paused') { clock.current.paused = false; clock.current.last = performance.now(); setStatus('playing'); }
    else start();
  };

  return (
    <div ref={root} className={`relative ${className}`}>
      <div className={status === 'playing' ? 'geo-enter h-full' : 'h-full'}><SceneSvg frame={frame} tint={tint} label={label} description={description} idBase={idBase} /></div>
      {controls && !reduced && states.length > 1 && (
        <button type="button" onClick={togglePause} className="absolute right-2 bottom-2 text-[9px] tracking-[.16em] uppercase px-2.5 py-1.5 border border-[#bfc8c6] bg-white/90 text-[#59666a] hover:bg-[#edf0ed]">
          {status === 'playing' ? 'Pause' : status === 'paused' ? 'Resume' : 'Replay'}
        </button>
      )}
    </div>
  );
}
