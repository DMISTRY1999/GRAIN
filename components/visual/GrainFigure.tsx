'use client';
import {useEffect, useRef, useState} from 'react';
import {GrainCloud, type Timing, type View} from '@/lib/visual/grains/render';
import type {Form} from '@/lib/visual/grains/sample';
import {prefersReducedMotion, useCanvasLoop} from './useCanvasLoop';

type Props = {
  /** Builds the forms for a given grain count (called once, in the browser). */
  build: (N: number) => Form[];
  grains: {desktop: number; mobile: number};
  view: View;
  timing: Timing;
  /** Form shown first when the device asks for reduced motion. */
  stillIndex: number;
  label: (current: string) => string;
  /** Show buttons to pick a form, and push grains aside under the pointer. */
  interactive?: boolean;
  /** Form to move to first (0 shows the first form and holds it). */
  startAt?: number;
  /** Grain size multiplier. */
  grainScale?: number;
  className?: string;
};

/** A cloud of grains that cycles through 3D forms while it is on screen. */
export default function GrainFigure({build, grains, view, timing, stillIndex, label, interactive = false, startAt = 0, grainScale = 1, className = ''}: Props) {
  const cloud = useRef<GrainCloud | null>(null);
  const pointer = useRef<[number, number] | null>(null);
  const reduced = useRef(false);
  const [names, setNames] = useState<string[]>([]);
  const [cur, setCur] = useState(0);

  useEffect(() => {
    reduced.current = prefersReducedMotion();
    const N = window.innerWidth < 760 ? grains.mobile : grains.desktop;
    const c = new GrainCloud(build(N), view, timing);
    cloud.current = c;
    setNames(c.forms.map(f => f.name));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const started = useRef(false);
  const ref = useCanvasLoop((g, size, now, theme) => {
    const c = cloud.current;
    if (!c) return;
    if (!started.current) { started.current = true; c.go((reduced.current ? stillIndex : startAt) % c.forms.length, now); setCur(c.cur); }
    // Reduced motion keeps the mechanisms but drops the camera sway and grain shimmer.
    const done = c.draw(g, size, now, theme.ink, {still: false, calm: reduced.current, pointer: pointer.current, scale: grainScale});
    if (done) { c.go((c.cur + 1) % c.forms.length, now); setCur(c.cur); }
  });

  const pick = (i: number) => { const c = cloud.current; if (!c) return; c.go(i, performance.now()); setCur(i); };

  return (
    <div className={`relative ${className}`}
      onPointerMove={interactive ? e => { if (e.pointerType !== 'mouse') return; const r = e.currentTarget.getBoundingClientRect(); pointer.current = [e.clientX - r.left, e.clientY - r.top]; } : undefined}
      onPointerLeave={interactive ? () => { pointer.current = null; } : undefined}>
      <canvas ref={ref} role="img" aria-label={label(names[cur] ?? '')} className="absolute inset-0 w-full h-full" />
      {interactive && names.length > 0 && (
        <div className="absolute bottom-0 right-0 flex" role="group" aria-label="Choose a form">
          {names.map((n, i) => (
            <button key={n} type="button" aria-label={n} aria-current={i === cur} onClick={() => pick(i)} className="hero-dot w-7 h-7 grid place-items-center">
              <span className={`block w-[7px] h-[7px] rounded-full border border-current transition-colors ${i === cur ? 'bg-current' : ''}`} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
