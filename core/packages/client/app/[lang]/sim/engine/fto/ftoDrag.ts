/** Pick a row on the touched triangle by dragging parallel to one of its edges. */
import * as THREE from 'three';
import type FtoCube from './FtoCube';
import { FACE_NORMAL, FACE_TOKEN, type FtoMove, type FaceToken } from './ftoState';
import type { FtoLayerMove } from '@cuberoot/puzzle-render-core/engine/fto/ftoAnimation';
import { worldToScreenPx } from '../cuberDrag';

export { applyPartial as ftoApplyPartial, snapBack as ftoSnapBack } from '../cuberDrag';

const _ndc = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
const _plane = new THREE.Plane();

// The first face in each pair names its middle slice in the simulator's notation.
const axisPairs: readonly (readonly [FaceToken, FaceToken])[] = [
  ['U', 'D'], ['F', 'B'], ['L', 'BR'], ['R', 'BL'],
];
const edgeDirections = FACE_NORMAL.map((normal, touched) => axisPairs.flatMap(([name, opposite]) => {
  const face = FACE_TOKEN.indexOf(name);
  const back = FACE_TOKEN.indexOf(opposite);
  if (face === touched || back === touched) return [];
  const along = new THREE.Vector3(...FACE_NORMAL[face]).cross(new THREE.Vector3(...normal)).normalize();
  return [{ face, back, along }];
}));

/** The hit face defines the drag plane. The grabbed piece determines the layer. */
export interface FtoPickHit {
  point: THREE.Vector3;
  face: number;
  capFaces: number[];
}

/** A cube-local point on the octahedron maximizes its dot product with the normal
 * of the face it lies on. This also identifies the current face on black sticker seams. */
export function ftoPickHit(
  cube: FtoCube,
  scene: THREE.Scene, camera: THREE.Camera,
  screenX: number, screenY: number, width: number, height: number,
): FtoPickHit | null {
  _ndc.set((screenX / width) * 2 - 1, -(screenY / height) * 2 + 1);
  scene.updateMatrixWorld();
  _raycaster.setFromCamera(_ndc, camera);
  const hits = _raycaster.intersectObject(cube, true);
  if (hits.length === 0) return null;
  let pivot = hits[0].object;
  // The speed mesh is a sibling of the logical pivots and is posed by
  // matrix. Read the live quaternion from the original piece after turns.
  const sourceId = pivot.userData.simPivotId;
  if (typeof sourceId === 'number') {
    const source = cube.pieces.find(p => p.pivot.id === sourceId);
    if (!source) return null;
    pivot = source.pivot;
  } else {
    while (pivot.parent && pivot.parent !== cube) pivot = pivot.parent;
  }
  if (!pivot.userData.ftoStickerFaces?.length) return null;
  const point = hits[0].point;
  const face = cube.nearestFace(cube.worldToLocal(point.clone()));
  return { point, face, capFaces: cube.capFacesOf(pivot) };
}

/** A resolved drag: the move to fire + the drag-aligned screen tangent (for live "hold
 *  partial turn" tracking). */
export interface FtoLivePlan {
  move: FtoMove | FtoLayerMove;
  tangentX: number;
  tangentY: number;
}

function sliceMove(face: number, dir: 1 | -1): FtoLayerMove {
  const token = FACE_TOKEN[face] + 's' + (dir === 1 ? "'" : '');
  return { kind: 'layer', layer: 'slice', face, dir, token };
}

export function reverseFtoDrag(move: FtoLivePlan['move']): FtoLivePlan['move'] {
  const dir = move.dir === 1 ? -1 : 1;
  return 'kind' in move ? sliceMove(move.face, dir) : { face: move.face, dir };
}

/** Resolve the swipe in the touched face plane, so perspective does not distort edge selection. */
export function ftoResolveLive(
  cube: FtoCube,
  hit: FtoPickHit,
  scene: THREE.Scene, camera: THREE.Camera,
  dxPx: number, dyPx: number, width: number, height: number,
): FtoLivePlan | null {
  const dragLength = Math.hypot(dxPx, dyPx);
  if (!Number.isFinite(dragLength) || dragLength === 0 || !(width > 0 && height > 0)) return null;
  scene.updateMatrixWorld();
  const normal = new THREE.Vector3(...FACE_NORMAL[hit.face]).transformDirection(cube.matrixWorld);
  const start = worldToScreenPx(hit.point, camera, width, height);
  _ndc.set(2 * (start.x + dxPx) / width - 1, 1 - 2 * (start.y + dyPx) / height);
  _raycaster.setFromCamera(_ndc, camera);
  _plane.setFromNormalAndCoplanarPoint(normal, hit.point);
  const end = _raycaster.ray.intersectPlane(_plane, new THREE.Vector3());
  if (!end) return null;

  const drag = cube.worldToLocal(end).sub(cube.worldToLocal(hit.point.clone())).normalize();
  const edges = edgeDirections[hit.face];
  let best = edges[0];
  let alignment = drag.dot(best.along);
  for (const edge of edges.slice(1)) {
    const score = drag.dot(edge.along);
    if (Math.abs(score) > Math.abs(alignment)) {
      best = edge;
      alignment = score;
    }
  }
  if (!Number.isFinite(alignment) || alignment === 0) return null;

  // Positive rotation moves the strip along axis × surface normal. The opposite
  // cap uses the opposite outward normal, so its notation has the opposite sign.
  const dir = alignment > 0 ? 1 : -1;
  let move: FtoMove | FtoLayerMove;
  if (hit.capFaces.includes(best.face)) {
    move = { face: best.face, dir };
  } else if (hit.capFaces.includes(best.back)) {
    move = { face: best.back, dir: dir === 1 ? -1 : 1 };
  } else {
    move = sliceMove(best.face, dir);
  }
  return {
    move,
    tangentX: dxPx / dragLength,
    tangentY: dyPx / dragLength,
  };
}

/** Back-compat discrete-fire path: just the move (no live tracking). */
export function ftoResolveMove(
  cube: FtoCube,
  hit: FtoPickHit,
  scene: THREE.Scene, camera: THREE.Camera,
  dxPx: number, dyPx: number, width: number, height: number,
): FtoLivePlan['move'] | null {
  return ftoResolveLive(cube, hit, scene, camera, dxPx, dyPx, width, height)?.move ?? null;
}
