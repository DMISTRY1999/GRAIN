/** Maps catch-all page slugs to their visuals. Server component. */
import type {ReactNode} from 'react';
import PlatformMark from './PlatformMark';
import {SequenceCard, SequenceGallery} from './SequenceGallery';
import {CamClayFigure, MohrCoulombFigure, TerzaghiFigure} from './ModelFigures';
import type {Platform} from '@/lib/visual/data/platforms';

const PLATFORMS: Platform[] = ['quest', 'lumen', 'craft'];

export function PageHeaderVisual({slug, children}: {slug: string; children: ReactNode}) {
  if (!PLATFORMS.includes(slug as Platform)) return <>{children}</>;
  return (
    <div className="grid md:grid-cols-[1.1fr_.9fr] gap-10 items-center">
      <div>{children}</div>
      <PlatformMark platform={slug as Platform} size="header" />
    </div>
  );
}

function Label({children}: {children: ReactNode}) {
  return <div className="eyebrow flex items-center gap-3"><span className="w-7 h-px bg-[#aab5a9]" />{children}</div>;
}

export function PageExtraVisuals({slug}: {slug: string}) {
  if (slug === 'lumen') {
    return (
      <>
        <section className="wrap py-14 md:py-16">
          <Label>GRANULAR TRANSFORMATIONS</Label>
          <h2 className="serif text-3xl md:text-[36px] mt-4">One set of grains, many mechanisms.</h2>
          <p className="text-[13px] leading-7 text-[#6e7b7f] mt-4 max-w-2xl">These illustrations are symbolic. The same 64 grains are rearranged to show assembly, densification, shear, critical state, liquefaction and consolidation. Where a mechanism has an exact model, the model is drawn separately below from its equations.</p>
          <div className="mt-8"><SequenceGallery /></div>
        </section>
        <section className="border-y rule bg-[#f8faf8]">
          <div className="wrap py-14 md:py-16">
            <Label>CONSTITUTIVE MODELS</Label>
            <h2 className="serif text-3xl md:text-[36px] mt-4">Drawn from the equations.</h2>
            <p className="text-[13px] leading-7 text-[#6e7b7f] mt-4 max-w-2xl">Every curve below is computed in code from the stated model and parameters, and checked by automated tests against the model equations.</p>
            <div className="grid lg:grid-cols-2 gap-4 mt-8">
              <MohrCoulombFigure />
              <CamClayFigure />
              <TerzaghiFigure />
            </div>
          </div>
        </section>
      </>
    );
  }
  if (slug === 'lumen/liquefaction') {
    return (
      <section className="wrap py-14 md:py-16">
        <Label>VISUAL EXPLAINER</Label>
        <div className="grid md:grid-cols-2 gap-4 mt-6"><SequenceCard id="s5-liquefaction" /><SequenceCard id="s2-densification" /></div>
      </section>
    );
  }
  return null;
}
