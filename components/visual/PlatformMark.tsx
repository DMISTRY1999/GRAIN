'use client';
import GeoScene from './GeoScene';
import {PLATFORM_LABELS, PLATFORM_STATES, type Platform} from '@/lib/visual/data/platforms';

type Props = {
  platform: Platform;
  size?: 'card' | 'header';
  /** Card marks in one row share a group so they animate together. */
  group?: string;
  delayMs?: number;
};

/** QUEST / LUMEN / CRAFT identity mark built from the shared ribbon family. */
export default function PlatformMark({platform, size = 'card', group, delayMs = 0}: Props) {
  const card = size === 'card';
  return (
    <div className={card ? 'h-[120px] -mx-2' : 'aspect-[25/16] w-full border rule bg-white grid-paper'} aria-hidden={card || undefined}>
      <GeoScene
        states={PLATFORM_STATES[platform]}
        label={PLATFORM_LABELS[platform]}
        tint={platform}
        play="on-visible"
        group={group}
        delayMs={delayMs}
        durationMs={card ? 850 : 1000}
        holdMs={card ? 150 : 500}
        replayOnHover={card}
        controls={!card}
        reducedMotion={card ? 'final' : 'strip'}
        className="h-full"
      />
    </div>
  );
}
