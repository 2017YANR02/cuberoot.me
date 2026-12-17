/** Keep SQ1's shape-aware drag path intact while sharing the UI flow with SQ2/SQ4. */
import { speedTurnResponse } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import type * as THREE from 'three';
import Sq1Cube from './sq1/Sq1Cube';
import SquareFamilyCube from './squareFamily/SquareFamilyCube';
import {
  finishSq1Cap,
  sq1DragApply,
  sq1Track,
  sq1SliceRelease,
  sq1DragCommit,
  sq1DragDelta,
  sq1DragSnapBack,
  sq1DragStart,
  sq1SliceLiveApply,
  sq1SliceLiveSnapBack,
  sq1SliceLiveStart,
  type Sq1DragStart,
  type Sq1SliceLive,
  type Sq1TurnDrag,
} from './sq1/sq1Drag';
import { isSlashValid, moveToString } from './sq1/sq1State';
import {
  squareFamilyDragCommit,
  squareFamilyDragStart,
  squareFamilySliceLiveStart,
} from './squareFamily/squareFamilyDrag';
import { squareFamilyMoveToString } from './squareFamily/squareFamilyState';

export type SquarePuzzleCube = Sq1Cube | SquareFamilyCube;
export type SquareDragStart = Sq1DragStart;
export type SquareTurnDrag = Sq1TurnDrag;
export type SquareSliceLive = Sq1SliceLive;

export function isSquarePuzzleKind(kind: unknown): kind is 'sq1' | 'sq2' | 'sq4' {
  return kind === 'sq1' || kind === 'sq2' || kind === 'sq4';
}

export function isSquarePuzzleCube(cube: unknown): cube is SquarePuzzleCube {
  return cube instanceof Sq1Cube || cube instanceof SquareFamilyCube;
}

export function squareDragStart(
  cube: SquarePuzzleCube,
  scene: THREE.Scene,
  camera: THREE.Camera,
  x: number,
  y: number,
  width: number,
  height: number,
): SquareDragStart | null {
  return cube instanceof Sq1Cube
    ? sq1DragStart(cube, scene, camera, x, y, width, height)
    : squareFamilyDragStart(cube, scene, camera, x, y, width, height);
}

export { endSquareMotion } from './sq1/sq1Drag';
export const squareDragDelta = sq1DragDelta;
export function squareTrack(cube: object, drag: SquareTurnDrag, raw: number, exact: boolean) {
  if (cube instanceof Sq1Cube) sq1Track(cube, drag, raw, exact);
  else sq1DragApply(drag, raw);
}

export function squareHasSliceTrack(cube: SquarePuzzleCube) {
  return cube instanceof Sq1Cube && !!speedTurnResponse(cube, 'slice');
}

export function squareSliceRelease(cube: object, live: SquareSliceLive) {
  return cube instanceof Sq1Cube && sq1SliceRelease(cube, live);
}
export const squareDragSnapBack = sq1DragSnapBack;
export const squareSliceLiveApply = sq1SliceLiveApply;
export const squareSliceLiveSnapBack = sq1SliceLiveSnapBack;

export function squareDragCommit(
  cube: SquarePuzzleCube,
  drag: SquareTurnDrag,
  delta: number,
): string | null {
  if (cube instanceof Sq1Cube) {
    const move = sq1DragCommit(cube, drag, delta);
    return move ? moveToString(move) : null;
  }
  const move = squareFamilyDragCommit(cube, drag, delta);
  return move ? squareFamilyMoveToString(move) : null;
}

export function squareSliceLiveStart(
  cube: SquarePuzzleCube,
  dir: 1 | -1,
  downY: number,
): SquareSliceLive {
  return cube instanceof Sq1Cube
    ? sq1SliceLiveStart(cube, dir, downY)
    : squareFamilySliceLiveStart(cube, dir, downY);
}

export function squareSlashValid(cube: SquarePuzzleCube): boolean {
  return cube instanceof Sq1Cube ? isSlashValid(cube.state) : true;
}

export function squareTwistSlice(cube: SquarePuzzleCube, dir: 1 | -1, clearFreeze?: () => void): boolean {
  // A tap can arrive during seating or after an uncommitted partial
  // turn. Restore the real state before testing and selecting the cut.
  cube.twister.finish();
  if (cube instanceof Sq1Cube) finishSq1Cap(cube);
  clearFreeze?.();
  return cube.twister.twist({ kind: 'slice' }, false, false, dir);
}
