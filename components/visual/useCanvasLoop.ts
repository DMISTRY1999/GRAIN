'use client';
import {useEffect, useRef} from 'react';

export type CanvasSize = {w: number; h: number; d: number};
export type Theme = {ink: string; paper: string};

/** Reads the site's ink and paper colours (they change with the theme). */
export function readTheme(): Theme {
  const cs = getComputedStyle(document.documentElement);
  return {ink: cs.getPropertyValue('--ink').trim() || '#252b2d', paper: cs.getPropertyValue('--figure').trim() || '#ffffff'};
}

/**
 * Runs `draw` on animation frames while the canvas is on screen, keeps the
 * backing store matched to the element's size, and re-reads theme colours.
 */
export function useCanvasLoop(draw: (g: CanvasRenderingContext2D, size: CanvasSize, now: number, theme: Theme, firstSeen: number) => void) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef(draw);
  drawRef.current = draw;
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const g = c.getContext('2d');
    if (!g) return;
    let size: CanvasSize = {w: 0, h: 0, d: 1}, raf = 0, visible = false, firstSeen = -1, theme = readTheme(), themeAt = 0;
    const measure = () => {
      const r = c.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(r.width * d), h = Math.round(r.height * d);
      if (w !== size.w || h !== size.h) { c.width = w; c.height = h; size = {w, h, d}; }
    };
    const loop = (now: number) => {
      raf = 0;
      if (!visible) return;
      measure();
      if (now - themeAt > 400) { theme = readTheme(); themeAt = now; }
      if (firstSeen < 0) firstSeen = now;
      if (size.w > 0 && size.h > 0) drawRef.current(g, size, now, theme, firstSeen);
      raf = requestAnimationFrame(loop);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(loop);
    }, {threshold: 0.05});
    io.observe(c);
    const ro = new ResizeObserver(() => { measure(); if (visible && !raf) raf = requestAnimationFrame(loop); });
    ro.observe(c);
    return () => { io.disconnect(); ro.disconnect(); if (raf) cancelAnimationFrame(raf); };
  }, []);
  return ref;
}

export const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
