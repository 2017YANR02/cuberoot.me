import { MathUtils, Matrix4, Quaternion, Ray, SkinnedMesh, Triangle, Vector3 } from 'three';
import { HAND_DIGITS, type HandModel } from './handModel';
import { JOINT_CHAINS } from './handModelGltf';
import type { StudioAppearance } from './humanoitStudio';
import type { SmplxOnePieceData } from './smplxBody';

type Hand = { jointIdx: number[]; tips: number[] };
export const HUMANOIT_DIGITS = ['index', 'middle', 'pinky', 'ring', 'thumb'] as const;

// Both exports use the MANO kinematic order. The shader uses thumb first.
// -1 marks the palm, an absent key is outside the hand.
export function handDigitMap({ jointIdx, tips }: Hand) {
  const digits = new Map([[jointIdx[0], -1]]);
  HUMANOIT_DIGITS.forEach((name, i) => {
    const digit = HAND_DIGITS.indexOf(name);
    for (let j = 0; j < 3; j++) digits.set(jointIdx[1 + i * 3 + j], digit);
    digits.set(tips[i], digit);
  });
  return digits;
}

export type HumanoitData = Pick<SmplxOnePieceData, 'parents' | 'counts' | 'heightM' | 'named'> & {
  studio?: StudioAppearance;
  position: string | Float32Array;
  normal: string | Float32Array;
  uv: string | Float32Array;
  joints: string | Float32Array;
  skinWeight: string | Float32Array;
  skinIndex: string | Uint8Array;
  index: string | Uint32Array;
  format: 'cuberoot-humanoit@1';
  hands: { right: Hand; left: Hand };
};

const modelCache = 'cuberoot-humanoit-v1';
const localModel = '/sim/hands/humanoit/local.glb';

export function studioPreview() {
  return process.env.NODE_ENV === 'development' && typeof window !== 'undefined' &&
    ['127.0.0.1', 'localhost'].includes(location.hostname) && new URLSearchParams(location.search).get('humanoit') === 'studio';
}

export async function savedStudioModel() {
  if (typeof caches === 'undefined') return;
  const model = await caches.match(localModel, {cacheName: modelCache}).catch(() => undefined);
  if (model) return { draft: model.headers.get('X-CubeRoot-Draft') ?? '' };
}

export async function saveStudioModel(file: File | null, draft = '') {
  const cache = await caches.open(modelCache);
  if (!file) return cache.delete(localModel);
  if (file.size > 96 * 1024 * 1024) throw Error('File too large');
  // Validate before replacing the last functioning export.
  const {readStudio} = await import('./humanoitStudio');
  const model = await readStudio(await file.arrayBuffer());
  model.studio!.dispose();
  await cache.put(localModel, new Response(file, {headers: {'X-CubeRoot-Draft': draft}}));
}

export async function loadHumanoit(signal?: AbortSignal): Promise<HumanoitData> {
  const saved = typeof caches !== 'undefined' && await caches.match(localModel, {cacheName: modelCache}).catch(() => undefined);
  if (saved || studioPreview()) {
    const response = saved || await fetch('http://127.0.0.1:5848/cuberoot.glb', {signal, cache:'no-store'});
    if (!response.ok) throw Error('Humanoit Studio export unavailable');
    const {readStudio} = await import('./humanoitStudio');
    const data = await readStudio(await response.arrayBuffer());
    if (signal?.aborted) data.studio?.dispose();
    signal?.throwIfAborted();
    return data;
  }
  const response = await fetch('/sim/hands/humanoit/neutral.v1.gz', { signal });
  if (!response.ok || !response.body) throw new Error(`Humanoit model unavailable (${response.status})`);
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
  const data: HumanoitData = await new Response(stream).json();
  signal?.throwIfAborted();
  if (data.studio || data.format !== 'cuberoot-humanoit@1') throw new Error('Unsupported Humanoit model');
  return data;
}

/** Seat the existing nail plates. Cast from inside each distal phalanx
 * towards the controller surface, blending the fit out towards the knuckle.
 * Use the nearest exit only, since the next finger may be just behind it. */
function fingertip(mesh: SkinnedMesh, surface: Float32Array, start: Vector3, end: Vector3,
  wrist: Vector3, target: Vector3, inverse: Matrix4) {
  const axis = end.clone().sub(start);
  const length = axis.length();
  axis.normalize();
  const origin = start.clone().lerp(end, .48);
  const index = mesh.geometry.getIndex()!;
  const triangles: Triangle[] = [];
  const vertex = (i: number) => new Vector3().fromArray(surface, index.getX(i) * 3)
    .sub(target).applyMatrix4(inverse).add(wrist);
  for (let i = 0; i < index.count; i += 3) {
    const a = vertex(i);
    if (a.distanceToSquared(origin) < length * length) triangles.push(new Triangle(a, vertex(i + 1), vertex(i + 2)));
  }
  const ray = new Ray(origin), hit = new Vector3();
  return (p: Vector3) => {
    ray.direction.subVectors(p, origin);
    const t = ray.direction.dot(axis) / length + .48;
    if (t <= 0) return;
    ray.direction.normalize();
    let distance = Infinity;
    for (const { a, b, c } of triangles) {
      if (ray.intersectTriangle(a, b, c, false, hit)) distance = Math.min(distance, hit.distanceTo(origin));
    }
    if (Number.isFinite(distance)) p.lerp(ray.at(distance, hit), MathUtils.smoothstep(t, 0, .43));
  };
}

/** Fit the T-pose once. The native MHR mesh and skin weights stay continuous
 * through the wrists. All target joints come from inverse binds, never the
 * current frame, so switching models mid-turn cannot bake in a bent finger. */
export function fitHumanoit(data: HumanoitData, hands: { R: HandModel; L: HandModel },
  joints: Float32Array, positions: Float32Array, ids: Uint8Array, weights: Float32Array) {
  const joint = (i: number) => new Vector3().fromArray(joints, 3 * i);
  function fit(side: 'right' | 'left') {
    const { jointIdx, tips } = data.hands[side];
    const mesh = hands[side === 'right' ? 'R' : 'L'].meshes[0] as SkinnedMesh;
    const bind = (name: string) => {
      const i = mesh.skeleton.bones.findIndex(b => b.name === name);
      if (i < 0) throw new Error('Missing hand controller ' + name);
      return new Vector3().setFromMatrixPosition(mesh.skeleton.boneInverses[i].clone().invert());
    };
    const wrist = joint(jointIdx[0]), target = bind('wrist');
    const frame = (x: Vector3, index: Vector3, pinky: Vector3) => {
      x.normalize();
      const z = side === 'right' ? index.cross(pinky) : pinky.cross(index);
      const y = new Vector3().crossVectors(z, x).normalize();
      return new Matrix4().makeBasis(x, y, z.crossVectors(x, y));
    };
    const sourceFrame = frame(wrist.clone().sub(joint(data.named[side + '_elbow'])),
      joint(jointIdx[1]).sub(wrist), joint(jointIdx[7]).sub(wrist));
    const roots = HUMANOIT_DIGITS.slice(0, 4).map(name => bind(JOINT_CHAINS[name].drive[0]).sub(target));
    const forward = roots.reduce((sum, root) => sum.add(root), new Vector3());
    const rotation = frame(forward, roots[0], roots[2]).multiply(sourceFrame.transpose());
    const inverse = rotation.clone().transpose();
    const fitTips = new Map<number, (v: Vector3) => void>();
    const surface = hands[side === 'right' ? 'R' : 'L'].bindSurface;
    const transforms = new Map<number, Matrix4>();
    for (const [f, name] of HUMANOIT_DIGITS.entries()) {
      const start = 1 + f * 3;
      const chain = JOINT_CHAINS[name];
      const src = [...jointIdx.slice(start, start + 3), tips[f]].map(joint);
      const dst = [...chain.drive, chain.end].map(b => bind(b).sub(target).applyMatrix4(inverse).add(wrist));
      if (surface && !data.studio?.hasNails) fitTips.set(jointIdx[start + 2], fingertip(mesh, surface, dst[2], dst[3], wrist, target, inverse));
      for (let j = 0; j < 3; j++) {
        const a = src[j + 1].clone().sub(src[j]), b = dst[j + 1].clone().sub(dst[j]);
        const stretch = b.length() / a.length() - 1;
        const q = new Quaternion().setFromUnitVectors(a.normalize(), b.normalize());
        // Stretch only along the bone. Keeping cross-sections avoids thinning
        // the pads on a shorter phalanx.
        const axis = new Matrix4().makeScale(1, 1, 1);
        for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++)
          axis.elements[r + 4*c] += stretch * a.getComponent(r) * a.getComponent(c);
        transforms.set(jointIdx[start + j], new Matrix4().makeTranslation(dst[j])
          .multiply(new Matrix4().makeRotationFromQuaternion(q)).multiply(axis)
          .multiply(new Matrix4().makeTranslation(src[j].clone().negate())));
      }
    }
    if (data.studio) for (const [id, transform] of transforms) data.studio.fingerFit.set(id, transform);
    const v = new Vector3(), p = new Vector3(), delta = new Vector3();
    for (let i = 0; i < positions.length / 3; i++) {
      v.fromArray(positions, i * 3);
      if (Math.abs(v.x - wrist.x) > .22) continue;
      p.copy(v);
      for (let c = i * 4; c < i * 4 + 4; c++) {
        const transform = transforms.get(ids[c]);
        if (transform) p.addScaledVector(delta.copy(v).applyMatrix4(transform).sub(v), weights[c]);
      }
      fitTips.get(ids[i * 4])?.(p);
      p.toArray(positions, i * 3);
    }
    const m = rotation.elements;
    const M = [0, 1, 2].map(i => [m[i], m[i + 4], m[i + 8]]);
    return { jointIdx, map: { M, k: 1, wristBody: wrist.toArray(), wristAsset: target.toArray() } };
  }
  return { R: fit('right'), L: fit('left') };
}
