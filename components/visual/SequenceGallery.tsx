'use client';
import GeoScene from './GeoScene';
import {SEQUENCES, liquefactionStill} from '@/lib/visual/sequences';

/** Class A sequences S1–S6. Symbolic: no axes, no model names. */
export function SequenceCard({id}: {id: string}) {
  const s = SEQUENCES.find(x => x.id === id);
  if (!s) return null;
  return (
    <figure className="m-0 border rule bg-white p-4">
      <div className="flex items-baseline justify-between gap-2">
        <div className="serif text-[19px]">{s.title}</div>
        <span className="text-[9px] tracking-[.16em] uppercase text-[#7a8587]">Illustration · symbolic</span>
      </div>
      <GeoScene states={s.states} label={`${s.title}: ${s.summary}`} tint="lumen" play="on-visible" controls reducedMotion="strip" className="aspect-[25/16] mt-3 bg-[#fbfbf9]" />
      <figcaption className="text-[12px] leading-6 text-[#5f6b6f] mt-2">{s.summary}</figcaption>
    </figure>
  );
}

export function SequenceGallery({ids}: {ids?: string[]}) {
  const list = ids ?? SEQUENCES.map(s => s.id);
  return <div className="grid md:grid-cols-2 gap-4">{list.map(id => <SequenceCard key={id} id={id} />)}</div>;
}

const STILL = [liquefactionStill()];
/** Still Class A frame of liquefaction (grains losing contact). */
export function LiquefactionStill() {
  return (
    <div className="aspect-[25/16] border-b rule bg-white">
      <GeoScene states={STILL} label="Illustration: during liquefaction, grains lose contact and float apart in the pore water." tint="quest" play="manual" className="h-full" />
    </div>
  );
}
