/**
 * QUEST / LUMEN / CRAFT ribbon states.
 * All three use the same seven ribbons and start from the same seed:
 * a closed grain-shaped loop. Only paths, timing and tint differ.
 *
 * The third visual reference has not been supplied yet, so these forms
 * follow the assumed reading (interconnected curved bars / ribbons).
 * Everything that defines the look is in this file, so the forms can be
 * re-tuned to the reference without touching any component.
 */
import type {GrainPose, Pt, RibbonSpine, SceneState} from '../scene';

export type Platform = 'quest' | 'lumen' | 'craft';
const N = 7;
const SPINE = 6;

/** Seed: seven arcs forming one slightly irregular (grain-like) loop. */
function seed(cx: number, cy: number, r = 92): RibbonSpine[] {
  const shape = (t: number) => 1 + 0.06 * Math.cos(2 * t + 0.6) + 0.03 * Math.cos(3 * t + 1.9);
  return Array.from({length: N}, (_, i) => {
    const a0 = (i * 2 * Math.PI) / N - 0.06, a1 = ((i + 1) * 2 * Math.PI) / N + 0.06;
    const pts = Array.from({length: SPINE}, (_, k) => {
      const t = a0 + ((a1 - a0) * k) / (SPINE - 1);
      const rr = r * shape(t);
      return [cx + rr * Math.cos(t), cy + rr * 0.82 * Math.sin(t)] as Pt;
    });
    return {pts};
  });
}

/** 6 points from p to q, bowed sideways by `bend` (scene units). */
function line(p: Pt, q: Pt, bend = 0): Pt[] {
  const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  return Array.from({length: SPINE}, (_, k) => {
    const t = k / (SPINE - 1), b = bend * Math.sin(Math.PI * t);
    return [p[0] + dx * t + nx * b, p[1] + dy * t + ny * b] as Pt;
  });
}

function wave(i: number, amp: number, phase: number, x0 = 130, x1 = 870): Pt[] {
  const y = 170 + i * 50;
  return Array.from({length: SPINE}, (_, k) => {
    const t = k / (SPINE - 1);
    return [x0 + (x1 - x0) * t, y + amp * Math.sin(2 * Math.PI * t * 1.1 + phase)] as Pt;
  });
}

const node = (id: number, x: number, y: number, opacity: number, shape = 0): GrainPose => ({id, shape, size: 1, x, y, rot: id * 47, active: 1, opacity});

function quest(): SceneState[] {
  const s = seed(330, 320);
  const nodes: Pt[] = [[210, 330], [450, 160], [470, 490], [780, 205], [800, 455]];
  const [n1, n2, n3, n4, n5] = nodes;
  const edges: [Pt, Pt, number][] = [[n1, n2, 20], [n1, n3, -20], [n2, n3, 24], [n2, n4, 18], [n3, n5, -18], [n4, n5, 22], [n2, n5, -16]];
  const grains = (o: number) => nodes.map(([x, y], i) => node(i, x, y, o, [0, 2, 9, 1, 10][i]));
  const question: RibbonSpine[] = s.map((r, i) => (i === 0 ? {pts: line([300, 320], [780, 300], -30)} : {pts: r.pts.map(([x, y]) => [330 + (x - 330) * 0.6, 320 + (y - 320) * 0.6] as Pt)}));
  const branch: RibbonSpine[] = [
    {pts: line([180, 330], [420, 325], 10)},
    {pts: line([420, 325], [640, 165], 30)},
    {pts: line([420, 325], [690, 330], -12)},
    {pts: line([420, 325], [630, 480], -30)},
    {pts: line([290, 330], [470, 140], 24)},
    {pts: line([290, 330], [480, 510], -24)},
    {pts: line([690, 330], [850, 250], 16)},
  ];
  const net: RibbonSpine[] = edges.map(([p, q, b]) => ({pts: line(p, q, b)}));
  return [
    {ribbons: s, grains: grains(0), caption: 'A common starting point'},
    {ribbons: question, grains: grains(0), caption: 'A question opens outward'},
    {ribbons: branch, grains: grains(0), caption: 'Lines branch in many directions'},
    {ribbons: net, grains: grains(0), caption: 'Separate branches connect'},
    {ribbons: net, grains: grains(1), caption: 'A coherent knowledge network'},
  ];
}

/** Orthographic view of the hyperbolic paraboloid z = xy (a doubly ruled surface). */
const hypar = (x: number, y: number): Pt => [500 + (x - y) * 175, 330 + (x + y) * 55 - x * y * 150];
const RULES = Array.from({length: N}, (_, i) => -1 + (2 * i) / (N - 1));

function lumen(): SceneState[] {
  const emerge = Array.from({length: N}, (_, i) => ({pts: wave(i, 18 + (i % 3) * 10, i * 1.3)}));
  const organise = Array.from({length: N}, (_, i) => ({pts: wave(i, 26, 0.4)}));
  const surface = RULES.map(a => ({pts: Array.from({length: SPINE}, (_, k) => hypar(a, -1 + (2 * k) / (SPINE - 1)))}));
  const cross = RULES.map(b => {
    const [x1, y1] = hypar(-1, b), [x2, y2] = hypar(1, b);
    return [x1, y1, x2, y2] as [number, number, number, number];
  });
  return [
    {ribbons: seed(500, 320), caption: 'A common starting point'},
    {ribbons: emerge, caption: 'Flowing elements emerge'},
    {ribbons: organise, caption: 'They become organised'},
    {ribbons: surface, caption: 'A curved surface appears'},
    {ribbons: surface, guides: cross, caption: 'A coherent mathematical structure'},
  ];
}

function craft(): SceneState[] {
  const release = Array.from({length: N}, (_, i) => ({pts: wave(i, 22 + ((i + 1) % 3) * 8, -i * 1.1 + 2)}));
  const B0: Pt = [220, 450], B1: Pt = [500, 450], B2: Pt = [780, 450], T0: Pt = [360, 208], T1: Pt = [640, 208];
  const members: [Pt, Pt][] = [[B0, B1], [B1, B2], [T0, T1], [B0, T0], [T0, B1], [B1, T1], [T1, B2]];
  const shrink = (p: Pt, q: Pt, f: number, dy: number): Pt[] => {
    const a: Pt = [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f + dy];
    const b: Pt = [q[0] + (p[0] - q[0]) * f, q[1] + (p[1] - q[1]) * f + dy];
    return line(a, b);
  };
  const align = members.map(([p, q], i) => ({pts: shrink(p, q, 0.16, i % 2 ? -18 : 14)}));
  const truss = members.map(([p, q]) => ({pts: line(p, q)}));
  const joints = (o: number, dy = 0) => [B0, B1, B2, T0, T1].map(([x, y], i) => node(i, x, y + dy, o, [9, 10, 11, 0, 2][i]));
  const ground: [number, number, number, number][] = [
    [140, 486, 860, 486],
    [220, 468, 200, 486], [220, 468, 240, 486],
    [780, 468, 760, 486], [780, 468, 800, 486],
  ];
  return [
    {ribbons: seed(670, 320), grains: joints(0), caption: 'A common starting point'},
    {ribbons: release, grains: joints(0), caption: 'Flowing elements begin organising'},
    {ribbons: align, grains: joints(0), caption: 'Geometric components align'},
    {ribbons: truss, grains: joints(1), guides: ground, caption: 'Separate structures connect'},
    {ribbons: truss.map(r => ({pts: r.pts.map(([x, y]) => [x, y + 2] as Pt)})), grains: joints(1, 2), guides: ground, caption: 'A coherent, stable configuration'},
  ];
}

export const PLATFORM_STATES: Record<Platform, SceneState[]> = {quest: quest(), lumen: lumen(), craft: craft()};

export const PLATFORM_LABELS: Record<Platform, string> = {
  quest: 'QUEST, discover: seven ribbons open from a common seed, branch outward and connect into a knowledge network.',
  lumen: 'LUMEN, understand: flowing ribbons become organised into a curved saddle surface made of straight rulings.',
  craft: 'CRAFT, engineer: flowing ribbons straighten, align and join into a stable triangulated truss.',
};
