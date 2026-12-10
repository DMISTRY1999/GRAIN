'use client';
import GeoScene from './GeoScene';
import {heroStates} from '@/lib/visual/sequences';

const STATES = heroStates();

/** Homepage hero: individual grains → assembly → dense packing → force chain → ribbon. */
export default function GrainHero() {
  return (
    <div className="relative w-full h-[350px] md:h-[430px] overflow-hidden grid-paper border border-[#e3e7e3] bg-[#f8faf8]">
      <GeoScene
        states={STATES}
        label="Abstract granular geometry: individual grains settle into a loose assembly, densify, and a chain of grains becomes one continuous ribbon."
        tint="quest" play="once" controls className="absolute inset-0 p-4 md:p-6" durationMs={1100} holdMs={700}
      />
      <div className="absolute top-4 left-5 text-[9px] tracking-[.18em] text-[#6f8084]" aria-hidden>FIELD STUDY / 01</div>
      <div className="absolute bottom-5 left-5 text-[9px] tracking-[.18em] text-[#77888a]" aria-hidden>GEOMETRY · MATTER · MECHANICS</div>
    </div>
  );
}
