import { createFeatureNetwork } from './locator-network';
import { fitCubePoints, type PointConstraint } from './locator-refine-fit';
import { cross, dot, project, type CameraPose } from './projection';
import type { Vec3 } from './geometry';
import type { PixelFrame } from './types';
import type { CubePoseEstimate } from './locator-pose-estimator';

/** A face is sampled in its local axes. The two in-plane coordinates always
 * run right and down when viewed from outside, including negative normals. */
function facePoint(axis: number, sign: number, u: number, v: number): Vec3 {
  const point: [number, number, number] = [0, 0, 0];
  point[axis] = sign * 1.5;
  point[(axis + 1) % 3] = sign * u;
  point[(axis + 2) % 3] = -v;
  return point;
}

function rectifiedFace(
  frame: PixelFrame, pose: CameraPose, order: number, axis: number, sign: number, input: Float32Array,
) {
  const {width, height, data} = frame;
  const {x, y, scale, perspective, right, up, toward} = pose;
  const u = (axis + 1) % 3, v = (axis + 2) % 3;
  const start = facePoint(axis, sign, -23.5 * 3/32, -23.5 * 3/32);
  const du = sign * 3/32, dv = -3/32;
  const dx = du * right[u], dy = du * up[u], dz = -du * perspective * toward[u];
  const x0 = dot(start, right), y0 = dot(start, up), z0 = 1 - perspective * dot(start, toward);
  const orderValue = (32 + 64 * (order - 4)) / 127.5 - 1;
  for (let i = 0; i < 48; i++) {
    let a = x0 + i * dv * right[v], b = y0 + i * dv * up[v], c = z0 - i * dv * perspective * toward[v];
    let out = 4 * (50 * (i + 1) + 1);
    for (let j = 0; j < 48; j++, out += 4, a += dx, b += dy, c += dz) {
      const r = scale / c;
      const fx = x - .5 + r*a, fy = y - .5 - r*b;
      input[out+3] = orderValue;
      if (!(fx >= 0 && fx < width-1 && fy >= 0 && fy < height-1)) {
        input[out] = input[out+1] = input[out+2] = 0;
        continue;
      }
      const col = Math.floor(fx), row = Math.floor(fy), sx = fx-col, sy = fy-row;
      const p = (row * width + col) * 4, q = p + width * 4;
      for (let k = 0; k < 3; k++) {
        const top = data[p+k] + (data[p+k+4] - data[p+k]) * sx;
        const bottom = data[q+k] + (data[q+k+4] - data[q+k]) * sx;
        input[out+k] = (top + (bottom-top) * sy) / 127.5 - 1;
      }
    }
  }
}

type Model = Parameters<typeof createFeatureNetwork>[0] & {stride: number; base: number};

/** Uniform video frames still have a prior camera when tracking. Reject an
 * empty crop before the padded CNN can hallucinate an outline at its border. */
function hasContrast({data,width,height}: PixelFrame, prior: CameraPose): boolean {
  const step = prior.scale * .48;
  const center = 4 * (Math.floor(prior.y)*width + Math.floor(prior.x));
  for (let i=-4; i<=4; i++) {
    const y = Math.floor(prior.y + i*step);
    if (y < 0 || y >= height) continue;
    for (let j=-4; j<=4; j++) {
      const x = Math.floor(prior.x + j*step);
      if (x < 0 || x >= width) continue;
      const p = 4 * (y*width+x);
      if (Math.abs(data[p]-data[center]) > 5 || Math.abs(data[p+1]-data[center+1]) > 5 ||
          Math.abs(data[p+2]-data[center+2]) > 5) return true;
    }
  }
  return false;
}

/** Predict the local grid constraints before fitting the camera. */
export function createCubeCorrespondences(model: Model) {
  if (model.width !== 48 || model.stride !== 16 || model.base !== 32) throw new Error('Unexpected face dimensions');
  const infer = createFeatureNetwork(model, 4);
  return function measure(frame: PixelFrame, order: number, prior: CameraPose) {
    if (!Number.isInteger(order) || order < 4 || order > 7) return;
    const {width, height, data} = frame;
    if (!(width > 0 && height > 0 && data.length === width * height * 4 &&
        prior.x >= 0 && prior.x < width && prior.y >= 0 && prior.y < height &&
        prior.scale >= 4 && prior.scale < Math.max(width, height) * .5 &&
        prior.perspective >= 0 && prior.perspective <= .15 &&
        Math.abs(dot(cross(prior.right, prior.up), prior.toward) - 1) < .05)) return;
    if (!hasContrast(frame,prior)) return;
    const points: PointConstraint[] = [];
    let total = 0, quality = 0;
    for (let axis = 0; axis < 3; axis++) {
      const visible = Math.abs(prior.toward[axis]) - 1.5 * prior.perspective;
      if (visible <= .16) continue;
      const sign = Math.sign(prior.toward[axis]);
      const values = infer(input => rectifiedFace(frame, prior, order, axis, sign, input));
      for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
        const i = 4 * ((row + 1) * 5 + col + 1);
        const u = (col-1) * 1.5, v = (row-1) * 1.5;
        const du = .375 * values[i], dv = .375 * values[i+1];
        const uncertainty = .5 * (Math.exp(values[i+2]) + Math.exp(values[i+3]));
        const weight = 1 / (1 + (uncertainty / .34) ** 2);
        total += visible;
        quality += visible * weight;
        if (!(weight > .06 && Math.abs(du) <= 1.2 && Math.abs(dv) <= 1.2)) continue;
        const [x, y] = project(prior, facePoint(axis, sign, u+du, v+dv));
        points.push({world: facePoint(axis, sign, u, v), x, y, weight});
      }
    }
    if (points.length >= 4 && total > 0) return {points,confidence:quality/total};
  };
}

/** Local estimator for a pose from tracking or the global single-frame head.
 * The orientation stays in the same cube symmetry class as the input. */
export function createCubeRefiner(model: Model) {
  const measure = createCubeCorrespondences(model);
  return function refine(
    frame: PixelFrame, order: number, prior: CameraPose, mode: 'initial' | 'tracking' = 'initial',
  ): CubePoseEstimate | undefined {
    const prediction = measure(frame,order,prior);
    if (!prediction) return;
    const {width,height} = frame;
    // A nearby tracked pose carries more information than a global estimate.
    // Give uncertain landmarks less influence during a turn or occlusion.
    if (mode === 'tracking') for (const pin of prediction.points) pin.weight *= pin.weight;
    const pose = fitCubePoints(prior, prediction.points, 3, mode === 'tracking' ? 4 : 1);
    if (!pose || !(pose.x >= 0 && pose.x < width && pose.y >= 0 && pose.y < height)) return;
    return {...pose, confidence: prediction.confidence};
  };
}
