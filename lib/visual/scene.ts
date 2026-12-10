import type {GrainPose} from './geometry/assembly';
export type {GrainPose};

export type Pt = [number, number];

/** A ribbon: 6 spine control points, drawn as a constant-width band. */
export type RibbonSpine = {pts: Pt[]; opacity?: number};

/** One geometric state of a scene. Every field is optional and interpolated. */
export type SceneState = {
  grains?: GrainPose[];
  ribbons?: RibbonSpine[];
  /** Contact lines between grain ids. */
  contacts?: [number, number][];
  /** Thin construction lines [x1, y1, x2, y2]. */
  guides?: [number, number, number, number][];
  /** Pore-water tint opacity, 0..1. */
  water?: number;
  /** y of a load plate resting on the assembly. */
  plate?: number;
  /** Short caption describing the state (used for reduced-motion stills). */
  caption?: string;
};
