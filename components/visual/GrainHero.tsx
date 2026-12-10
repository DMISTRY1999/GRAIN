'use client';
import GrainFigure from './GrainFigure';
import {heroForms} from '@/lib/visual/grains/forms';

/** Homepage hero: grains drift together into 3D geotechnical forms, on the page itself. */
export default function GrainHero() {
  return (
    <GrainFigure
      build={heroForms}
      grains={{desktop: 3400, mobile: 1600}}
      view={{yaw: 0.55, pitch: 0.3, sway: 0.42, periodMs: 16000}}
      timing={{moveMs: 1300, holdMs: 3200, staggerMs: 380}}
      stillIndex={1}
      interactive
      startAt={1}
      label={name => `Thousands of grains drift together and organise into geotechnical forms. Now showing: ${name}.`}
      className="w-full h-[360px] md:h-[460px]"
    />
  );
}
