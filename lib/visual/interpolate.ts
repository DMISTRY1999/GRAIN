/** Pure interpolation of scene states (no React). */
import {MOTION} from './tokens';
import {clamp01, cubicBezier, lerp, lerpAngle} from './geometry/tween';
import type {GrainPose, Pt, RibbonSpine, SceneState} from './scene';

export type Frame = {
  grains: GrainPose[];
  ribbons: RibbonSpine[];
  contacts: {a: GrainPose; b: GrainPose; alpha: number}[];
  guides: {l: [number, number, number, number]; alpha: number}[];
  water: number;
  plate: {y: number; alpha: number} | null;
};

const settle = cubicBezier(...MOTION.easeSettle);
const flow = cubicBezier(...MOTION.easeFlow);

/** Frame for a resting state. */
export function stateFrame(s: SceneState): Frame {
  return between(s, s, 0, 0, 0, 0);
}

/**
 * Frame between states a → b.
 * @param segMs time since the transition started
 * @param stepMs duration of one element's movement
 */
export function between(a: SceneState, b: SceneState, segMs: number, stepMs: number, staggerMs: number = MOTION.staggerMs, maxStaggerMs: number = MOTION.maxStaggerMs): Frame {
  const still = stepMs === 0;
  const local = (delay: number, ease: (t: number) => number) => (still ? 1 : ease(clamp01((segMs - delay) / stepMs)));
  const gp = local(0, settle);

  // Grains, matched by id.
  const aMap = new Map((a.grains ?? []).map(g => [g.id, g]));
  const bList = b.grains ?? [];
  const bIds = new Set(bList.map(g => g.id));
  const grains: GrainPose[] = [];
  bList.forEach((gb, i) => {
    const t = local(Math.min(i * staggerMs, maxStaggerMs), settle);
    const ga = aMap.get(gb.id);
    const oa = ga ? ga.opacity ?? 1 : 0, ob = gb.opacity ?? 1;
    const s = ga ?? gb;
    grains.push({
      id: gb.id, shape: gb.shape,
      size: lerp(s.size, gb.size, t), x: lerp(s.x, gb.x, t), y: lerp(s.y, gb.y, t),
      rot: lerpAngle(s.rot, gb.rot, t),
      active: lerp(s.active ?? 0, gb.active ?? 0, t),
      opacity: lerp(oa, ob, t),
    });
  });
  for (const ga of a.grains ?? []) {
    if (!bIds.has(ga.id)) grains.push({...ga, opacity: lerp(ga.opacity ?? 1, 0, gp)});
  }
  const pos = new Map(grains.map(g => [g.id, g]));

  // Ribbons, matched by index.
  const ra = a.ribbons ?? [], rb = b.ribbons ?? [];
  const ribbons: RibbonSpine[] = [];
  for (let i = 0; i < Math.max(ra.length, rb.length); i++) {
    const t = local(Math.min(i * 90, maxStaggerMs), flow);
    const x = ra[i], y = rb[i];
    const from = x ?? {pts: y!.pts, opacity: 0}, to = y ?? {pts: x!.pts, opacity: 0};
    ribbons.push({
      pts: to.pts.map((p, k) => [lerp(from.pts[k][0], p[0], t), lerp(from.pts[k][1], p[1], t)] as Pt),
      opacity: lerp(from.opacity ?? 1, to.opacity ?? 1, t),
    });
  }

  // Contacts: union, faded.
  const key = (p: [number, number]) => `${p[0]}-${p[1]}`;
  const ca = new Set((a.contacts ?? []).map(key));
  const cb = new Set((b.contacts ?? []).map(key));
  const contacts: Frame['contacts'] = [];
  for (const c of [...(b.contacts ?? []), ...(a.contacts ?? []).filter(c => !cb.has(key(c)))]) {
    const ga = pos.get(c[0]), gb = pos.get(c[1]);
    if (!ga || !gb) continue;
    const alpha = lerp(ca.has(key(c)) ? 1 : 0, cb.has(key(c)) ? 1 : 0, gp);
    if (alpha > 0.01) contacts.push({a: ga, b: gb, alpha});
  }

  // Guides, matched by index.
  const ga = a.guides ?? [], gb = b.guides ?? [];
  const guides: Frame['guides'] = [];
  for (let i = 0; i < Math.max(ga.length, gb.length); i++) {
    const x = ga[i], y = gb[i];
    if (x && y) guides.push({l: x.map((v, k) => lerp(v, y[k], gp)) as Frame['guides'][number]['l'], alpha: 1});
    else guides.push({l: (y ?? x)!, alpha: y ? gp : 1 - gp});
  }

  const plate = a.plate !== undefined && b.plate !== undefined
    ? {y: lerp(a.plate, b.plate, gp), alpha: 1}
    : b.plate !== undefined ? {y: b.plate, alpha: gp} : a.plate !== undefined ? {y: a.plate, alpha: 1 - gp} : null;

  return {grains, ribbons, contacts, guides, water: lerp(a.water ?? 0, b.water ?? 0, gp), plate};
}
