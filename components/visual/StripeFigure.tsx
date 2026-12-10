'use client';
import {useEffect, useRef} from 'react';
import {FIGURES, FIGURE_LABELS, type Platform} from '@/lib/visual/stripes/figures';
import {computeFit, drawFigure, parseColour, type Fit} from '@/lib/visual/stripes/render';
import {prefersReducedMotion, useCanvasLoop} from './useCanvasLoop';

/**
 * QUEST / LUMEN / CRAFT striped figure. Plays once when it first comes into
 * view; hovering the surrounding card (or tapping the figure) plays it again.
 */
export default function StripeFigure({platform, className = ''}: {platform: Platform; className?: string}) {
  const spec = FIGURES[platform];
  const start = useRef<number | null>(null);
  const fit = useRef<{fit: Fit[]; w: number; h: number} | null>(null);
  const reduced = useRef(false);

  const ref = useCanvasLoop((g, size, now, theme, firstSeen) => {
    if (start.current === null) start.current = firstSeen;
    if (!fit.current || fit.current.w !== size.w || fit.current.h !== size.h) {
      fit.current = {fit: computeFit(spec, size.w, size.h), w: size.w, h: size.h};
    }
    const elapsed = reduced.current ? Infinity : now - start.current;
    drawFigure(g, spec, fit.current.fit, size, elapsed, now, {ink: parseColour(theme.ink), paper: parseColour(theme.paper)}, reduced.current);
  });

  useEffect(() => {
    reduced.current = prefersReducedMotion();
    const root = ref.current?.closest('[data-replay-root]');
    const replay = () => { start.current = performance.now(); };
    root?.addEventListener('mouseenter', replay);
    ref.current?.addEventListener('click', replay);
    const c = ref.current;
    return () => { root?.removeEventListener('mouseenter', replay); c?.removeEventListener('click', replay); };
  }, [ref]);

  return <canvas ref={ref} role="img" aria-label={`${platform.toUpperCase()}: ${FIGURE_LABELS[platform]}`} className={`block w-full h-full ${className}`} />;
}
