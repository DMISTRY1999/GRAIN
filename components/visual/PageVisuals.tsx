/** Maps catch-all page slugs to their visuals. Server component. */
import type {ReactNode} from 'react';
import PlatformMark from './PlatformMark';
import type {Platform} from '@/lib/visual/grains/platforms';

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
