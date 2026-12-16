import type { Quaternion } from 'three';
import type { Side } from './types.ts';

export type Three = typeof import('three');
export type CubiePose = { pos: number[]; q: Quaternion };
export interface Transform {
  position: number[];
  quaternion: number[];
  scale: number[];
}
export interface Pose {
  wrist: Transform;
  joints: Record<string, Transform>;
}
export interface Home {
  pose: Pose;
}
export type Homes = Record<string, Home>;
export type Mask = { wrist: boolean; joints: string[] };
export interface Clip {
  side: Side;
  duration: number;
  start_pose: Pose;
  end_pose: Pose;
  drive_start?: number;
  components?: unknown[];
  roles: { write_mask: Mask };
  frames: { time: number; pose: Pose }[];
}
export interface Rig {
  bones: Record<string, { rest_matrix: number[][]; parent: string | null }>;
  parent_world?: number[][];
  matrix_parent_inverse: number[][];
}
export interface Skeleton {
  sides: Record<Side, Rig>;
  coordinate_system: { center: number[]; half_extent: number[] };
}
export interface PosePlayer {
  at(hand: Side, time: number): { pose: Pose };
  motionEnd?: number;
}
