'use client';
import StripeFigure from './StripeFigure';
import type {Platform} from '@/lib/visual/stripes/figures';

/** QUEST / LUMEN / CRAFT striped figure, sized for a platform card or a page header. */
export default function PlatformMark({platform, size = 'card'}: {platform: Platform; size?: 'card' | 'header'}) {
  return (
    <div className={size === 'card' ? 'h-[230px] md:h-[250px] -mx-2' : 'aspect-[25/18] w-full border rule figure-bg'}>
      <StripeFigure platform={platform} />
    </div>
  );
}
