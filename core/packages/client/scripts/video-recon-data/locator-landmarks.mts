/** Fit camera references to visible sticker junctions on training-only
 * videos. The file contains measured pixels, never a predicted pose.
 * A point is [x,y,z,u,v] in a local cube of edge 3 and native video pixels. */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cross, normalize, project, type CameraPose } from '../../lib/video-recon/multi/projection';
import { fitCubePoints, type PointConstraint } from '../../lib/video-recon/multi/locator-refine-fit';
import type { Vec3 } from '../../lib/video-recon/multi/geometry';

export interface MarkedFrame {
  file: string;
  order: number;
  frame: number;
  width: number;
  height: number;
  stage: string;
  points: [number, number, number, number, number][];
}

/** Initialise with a 2 x 4 affine camera. Both faces must be observed, or
 * depth cannot be inferred unambiguously from a nearly frontal image. */
function approximate(observed: PointConstraint[]): CameraPose {
  const rows = Array.from({length: 4}, () => new Float64Array(6));
  for (const {world, x, y} of observed) {
    const a = [...world, 1, x, -y];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) rows[i][j] += a[i] * a[j];
  }
  for (let i = 0; i < 4; i++) {
    const norm = rows[i][i];
    if (!(norm > 1e-6)) throw new Error('Need multiple visible faces');
    for (let j = i+1; j < 6; j++) rows[i][j] /= norm;
    for (let k = 0; k < 4; k++) if (k !== i) {
      for (let j = i+1; j < 6; j++) rows[k][j] -= rows[i][j] * rows[k][i];
    }
  }
  const vector = (j: number): Vec3 => [rows[0][j], rows[1][j], rows[2][j]];
  const a = vector(4), b = vector(5), right = normalize(a), toward = normalize(cross(a, b));
  return {
    right, toward, up: cross(toward, right), x: rows[3][4], y: -rows[3][5],
    scale: (Math.hypot(...a) + Math.hypot(...b)) / 2, perspective: 0,
  };
}

export function fitLandmarks(frame: MarkedFrame) {
  const observed: PointConstraint[] = frame.points.map(([a,b,c,x,y]) => {
    if (!(x >= 0 && x <= frame.width && y >= 0 && y <= frame.height &&
          Math.max(Math.abs(a), Math.abs(b), Math.abs(c)) === 1.5)) throw new Error('Invalid measured point');
    return {world: [a,b,c], x, y, weight: 1};
  });
  const camera = fitCubePoints(approximate(observed), observed, 10, .12);
  if (!camera) throw new Error('Camera fit failed');
  const errors = observed.map(({world, x, y}) => {
    const [u,v] = project(camera, world);
    return Math.hypot(x-u,y-v);
  });
  const rms = Math.sqrt(errors.reduce((sum, x) => sum + x*x, 0) / errors.length);
  return {...frame, camera, rms, relative: rms / (3 * camera.scale), max: Math.max(...errors)};
}

export function trainingReferences(file: string) {
  const {schema, frames}: {schema: string; frames: MarkedFrame[]} = JSON.parse(readFileSync(file, 'utf8'));
  if (schema !== 'locator.landmarks.v1' || !frames.length || frames.length > 128) throw new Error('Check landmarks');
  return frames.map(f => {
    if (!/^\.\.\/real\/(pose-training(-hd|-release)?|train-only)\/clips\/[4-7]{3}-[\w-]+\.mp4$/.test(f.file) ||
        !Number.isInteger(f.frame) || f.frame < 0 || !Number.isInteger(f.order) || f.order < 4 || f.order > 7 ||
        f.points.length < 8) throw new Error('Expected training-only cube landmarks');
    const fit = fitLandmarks(f);
    if (!(fit.relative < .035 && fit.max < .21 * fit.camera.scale)) throw new Error('Check fit ' + f.file + ' frame ' + f.frame);
    return {...fit, file: resolve(file, '..', f.file)};
  });
}
