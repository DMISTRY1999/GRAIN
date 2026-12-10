'use client';
import GrainFigure from './GrainFigure';
import {PLATFORM_LABELS, platformForms, type Platform} from '@/lib/visual/grains/platforms';

const VIEWS = {
  quest: {yaw: 0.45, pitch: 0.18, sway: 0.4, periodMs: 14000},
  lumen: {yaw: 0.6, pitch: 0.5, sway: 0.3, periodMs: 15000},
  craft: {yaw: 0.6, pitch: 0.28, sway: 0.38, periodMs: 15000},
} as const;

/** QUEST / LUMEN / CRAFT grain figure, for a platform card or a page header. */
export default function PlatformMark({platform, size = 'card'}: {platform: Platform; size?: 'card' | 'header'}) {
  const card = size === 'card';
  return (
    <GrainFigure
      build={N => platformForms(platform, N)}
      grains={card ? {desktop: 2800, mobile: 1800} : {desktop: 3800, mobile: 2000}}
      grainScale={card ? 0.62 : 0.8}
      view={VIEWS[platform]}
      timing={{moveMs: 1300, holdMs: 2800, staggerMs: 350}}
      stillIndex={platform === 'craft' ? 1 : 2}
      interactive={!card}
      label={name => `${platform.toUpperCase()}: ${PLATFORM_LABELS[platform]} Now showing: ${name}.`}
      className={card ? 'h-[230px] md:h-[250px] -mx-2' : 'aspect-[25/18] w-full'}
    />
  );
}
