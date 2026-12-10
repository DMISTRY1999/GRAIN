/**
 * Scientific transformation sequences S1–S6 and the homepage hero.
 * Class A (artistic): symbolic states, never labelled with model names or axes.
 * Every sequence reuses the same fixed grain assemblies (same ids).
 */
import data from './data/assemblies.json';
import type {GrainPose, Pt, SceneState} from './scene';

type Assemblies = {
  loose: GrainPose[]; dense: GrainPose[]; sheared: GrainPose[]; scattered: GrainPose[];
  chain: number[]; contactsLoose: [number, number][]; contactsDense: [number, number][];
  loose30: GrainPose[]; dense30: GrainPose[]; crit30: GrainPose[];
};
export const A = data as unknown as Assemblies;

const shift = (gs: GrainPose[], dx: number, dy = 0, idOffset = 0) => gs.map(g => ({...g, id: g.id + idOffset, x: g.x + dx, y: g.y + dy}));
const topOf = (gs: GrainPose[]) => Math.min(...gs.map(g => g.y - 20 * g.size));
const mark = (gs: GrainPose[], ids: number[], extra: Partial<GrainPose> = {}) => gs.map(g => (ids.includes(g.id) ? {...g, active: 1, ...extra} : g));

/** Homepage hero: grains → assembly → dense → force chain → ribbon. */
export function heroStates(): SceneState[] {
  const byId = new Map(A.dense.map(g => [g.id, g]));
  const chainPts = A.chain.map(id => byId.get(id)!).map(g => [g.x, g.y] as Pt);
  const pick = [0, 2, 4, 6, 8].map(i => chainPts[Math.min(i, chainPts.length - 1)]);
  const spine: Pt[] = [...pick, [960, 640]];
  const ribbon = (opacity: number) => [{pts: spine, opacity}];
  return [
    {grains: A.scattered, ribbons: ribbon(0), caption: 'Individual grains'},
    {grains: A.loose, ribbons: ribbon(0), caption: 'A loose granular assembly'},
    {grains: A.dense, ribbons: ribbon(0), caption: 'A dense granular assembly'},
    {grains: mark(A.dense, A.chain), ribbons: ribbon(0), caption: 'A force chain through the grains'},
    {grains: mark(A.dense, A.chain, {opacity: 0.45}), ribbons: ribbon(1), caption: 'The chain becomes a continuous form'},
  ];
}

export type SequenceDef = {
  id: string;
  title: string;
  summary: string;
  states: SceneState[];
  /** Name of the Class B figure that accompanies the sequence, if any. */
  model?: 'mohr-coulomb' | 'cam-clay' | 'terzaghi';
};

const jiggle = (gs: GrainPose[], dx: number) => gs.map((g, i) => ({...g, x: g.x + (i % 2 ? dx : -dx * 0.6), rot: g.rot + dx}));
const float = (gs: GrainPose[]) => {
  const cy = 430;
  return gs.map((g, i) => ({...g, x: 500 + (g.x - 500) * 1.08, y: cy + (g.y - cy) * 1.18 - 30 + ((i * 37) % 11) - 5, rot: g.rot + 25}));
};

export const SEQUENCES: SequenceDef[] = [
  {
    id: 's1-assembly', title: 'Granular assembly',
    summary: 'Soil is a skeleton of touching particles with pore space between them.',
    states: [
      {grains: A.scattered, caption: 'Individual grains'},
      {grains: A.loose, contacts: A.contactsLoose, caption: 'Grains settle and touch: a loose assembly'},
    ],
  },
  {
    id: 's2-densification', title: 'Densification',
    summary: 'The same grains occupy less space. Densification is rearrangement, not grains shrinking.',
    states: [
      {grains: A.loose, caption: 'Loose structure'},
      {grains: A.dense, caption: 'Grains slide and rotate into the gaps'},
    ],
  },
  {
    id: 's3-shear', title: 'Shear deformation and failure',
    summary: 'A dense assembly dilates as it shears, and a band of rearranging grains forms.',
    model: 'mohr-coulomb',
    states: [
      {grains: A.dense, caption: 'Dense assembly'},
      {grains: A.sheared, caption: 'Shear: grains ride over each other and a band dilates'},
    ],
  },
  {
    id: 's4-critical-state', title: 'Critical state',
    summary: 'A loose and a dense sample sheared far enough reach the same packing.',
    model: 'cam-clay',
    states: [
      {grains: [...shift(A.loose30, 120), ...shift(A.dense30, 550, 0, 100)], caption: 'Loose sample (left), dense sample (right)'},
      {grains: [...shift(A.crit30, 120), ...shift(A.crit30, 550, 0, 100)], caption: 'Both reach the same critical-state packing'},
    ],
  },
  {
    id: 's5-liquefaction', title: 'Liquefaction',
    summary: 'Rising pore pressure removes the contact forces that give sand its strength; grains then re-sediment denser.',
    states: [
      {grains: A.loose, contacts: A.contactsLoose, water: 0.35, caption: 'Saturated loose sand: grains in contact'},
      {grains: jiggle(A.loose, 8), contacts: A.contactsLoose.filter((_, i) => i % 2 === 0), water: 0.5, caption: 'Cyclic loading: contacts are lost'},
      {grains: float(A.loose), water: 0.7, caption: 'Grains float apart in the pore water'},
      {grains: A.dense, contacts: A.contactsDense, water: 0.3, caption: 'Grains re-sediment into a denser state'},
    ],
  },
  {
    id: 's6-consolidation', title: 'Consolidation',
    summary: 'Under load, settlement follows the time it takes water to leave the pores.',
    model: 'terzaghi',
    states: [
      {grains: A.loose, water: 0.7, plate: topOf(A.loose) - 14, caption: 'Load applied: pore water carries it'},
      {grains: A.dense, water: 0.15, plate: topOf(A.dense) - 14, caption: 'Water drains, grains settle'},
    ],
  },
];

export const liquefactionStill = (): SceneState => SEQUENCES[4].states[2];
