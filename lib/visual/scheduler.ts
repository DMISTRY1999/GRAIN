/**
 * One-animation-at-a-time scheduler.
 * Scenes that share a `group` (for example the three platform cards) play
 * together under one slot; everything else waits its turn.
 */
type Waiter = {group: string; start: () => void};
let active: {group: string; holders: number} | null = null;
const queue: Waiter[] = [];

function next() {
  if (active) return;
  const w = queue.shift();
  if (!w) return;
  active = {group: w.group, holders: 1};
  w.start();
  // Members of the same group waiting in the queue join immediately.
  for (let i = queue.length - 1; i >= 0; i--) {
    if (queue[i].group === w.group) {
      const [m] = queue.splice(i, 1);
      active.holders++;
      m.start();
    }
  }
}

/** Ask to play. Returns a cancel function (removes from queue or releases the slot). */
export function requestSlot(group: string, start: () => void): () => void {
  if (active && active.group === group) {
    active.holders++;
    start();
    return once(release);
  }
  const w = {group, start};
  queue.push(w);
  let granted = false;
  w.start = () => { granted = true; start(); };
  next();
  return once(() => {
    if (granted) release();
    else {
      const i = queue.indexOf(w);
      if (i >= 0) queue.splice(i, 1);
    }
  });
}

/** Play only if nothing else is animating (used for hover replays). */
export function tryInstantSlot(group: string, start: () => void): (() => void) | null {
  if (active && active.group !== group) return null;
  return requestSlot(group, start);
}

function release() {
  if (!active) return;
  active.holders--;
  if (active.holders <= 0) {
    active = null;
    next();
  }
}

function once(fn: () => void) {
  let done = false;
  return () => { if (!done) { done = true; fn(); } };
}

/** Test helper. */
export function _resetScheduler() { active = null; queue.length = 0; }
