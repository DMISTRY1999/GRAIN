/**
 * GRAIN visual-system tokens (V1.1, approved design proposal).
 * Camera, light, palette and motion are fixed here and are deliberately
 * NOT component props: this is how every scene stays consistent.
 */
export const FRAME = {width: 1000, height: 640, margin: 48} as const;

/** Nominal grain diameter in scene units. Same in every scene. */
export const GRAIN_D = 40;

/** Single light direction for the whole site: from the upper left (135°). */
export const LIGHT = {
  /** Offset of the highlight relative to grain radius, toward the light. */
  highlightOffset: -0.2,
  highlightScale: 0.55,
  highlightOpacity: 0.55,
} as const;

export const PALETTE = {
  paper: '#fbfbf9',
  ink: '#252b2d',
  blue: '#718895',
  sage: '#aab5a9',
  grainFill: '#e6ebe8',
  /** Darkened from the old hero stroke (#8fa1a4) so outlines reach 3:1 on paper. */
  grainEdge: '#7a8c8f',
  pore: '#f3f5f3',
  water: '#dfe6e6',
  clay: '#b9ae9f',
} as const;

/** Platform tints: hue differs, value is matched so all reach 3:1 on paper. */
export const TINTS = {
  quest: '#6b8290',
  lumen: '#738472',
  craft: '#857a6b',
  neutral: '#7a8c8f',
} as const;
export type Tint = keyof typeof TINTS;

export const MOTION = {
  stepMs: 1200,
  holdMs: 1800,
  microMs: 240,
  staggerMs: 18,
  maxStaggerMs: 400,
  /** cubic-bezier(0.22, 1, 0.36, 1) */
  easeSettle: [0.22, 1, 0.36, 1] as const,
  /** cubic-bezier(0.45, 0, 0.55, 1) */
  easeFlow: [0.45, 0, 0.55, 1] as const,
} as const;

export const RIBBON_WIDTH = 18;

/** WCAG relative luminance / contrast helpers (used by tests). */
export function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
