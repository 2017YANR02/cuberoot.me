/** CPU rendering of the simulator's triangles. This intentionally has no dependency
 * on the video detector, its camera fitter, sticker models, or search permutations. */
import { Matrix4, Vector3 } from 'three';
import type { compile } from './motion.mts';

type Motion = ReturnType<typeof compile>;
type Step = Motion['steps'][number];
export type Profile = 'clear' | 'varied' | 'stress' | 'steady';
export type Camera = {
  eye: number[]; center: number[]; up: number[]; focal: number;
  gain: number[]; masking: number; phase: number;
};

export function seeded(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function byte(n: number) { return Math.max(0, Math.min(255, Math.round(n))); }

export function makeCamera(seed: number, size: number, profile: Profile) {
  const random = seeded(seed);
  const varying = profile === 'varied' || profile === 'stress', stress = profile === 'stress';
  // In simulator coordinates, +Z points to the player. The lens sees U, B and R.
  const azimuth = (varying ? -40 + random() * 90 : 19 + random() * 9) * Math.PI / 180;
  const elevation = (varying ? 19 + random() * 27 : 30 + random() * 7) * Math.PI / 180;
  const distance = 10.5 + (random() - .5) * (varying ? 2 : 1);
  const light = varying ? .80 + random() * .32 : .99;
  const bias = (random() - .5) * (varying ? .20 : .035);
  const phase = random() * Math.PI * 2;
  const radius = Math.cos(elevation) * distance;
  const eye = [radius * Math.sin(azimuth), distance * Math.sin(elevation), -radius * Math.cos(azimuth)];
  const gain = [light * (1 + bias), light, light * (1 - bias)];
  const masking = stress ? .32 : varying ? .15 : 0;
  const focal = (varying ? 1.15 + random() * .43 : 1.65) * size;
  const amp = stress ? 2.4 : varying ? 1.5 : profile === 'steady' ? .12 : .55;
  return (time: number): Camera => {
    const t = phase + time;
    const center = [.083 * amp * Math.sin(t * 3), .06 * amp * Math.sin(t * 2.5), .05 * amp * Math.sin(t * 3.2)];
    const up = [.06 * amp * Math.sin(t * 2.2), 1, 0];
    const offset = [.48 * amp * Math.cos(t * 1.7), .36 * amp * Math.sin(t * 2), .28 * amp * Math.cos(t * 2.7)];
    return { eye: eye.map((v, k) => v + offset[k]), center, up, focal, gain, masking, phase };
  };
}

// Geometry buffers in /sim repeat most triangle corners for flat shading.
// Deduplicate exact positions without welding adjacent physical pieces.
function compact({ xyz, indices }: Motion['shapes'][number]) {
  const unique = new Map<string, number>();
  const points: number[] = [];
  const triangles = indices.map(i => {
    const x = xyz[i * 3], y = xyz[i * 3 + 1], z = xyz[i * 3 + 2];
    const key = x + ',' + y + ',' + z;
    if (!unique.has(key)) {
      unique.set(key, points.length / 3);
      points.push(x, y, z);
    }
    return unique.get(key)! * 3;
  });
  return { points, triangles, camera: new Float64Array(points.length), screen: new Float64Array(points.length) };
}

function transform(shape: ReturnType<typeof compact>, matrix: Matrix4, size: number, focal: number) {
  const { points, camera, screen } = shape;
  const m = matrix.elements;
  for (let i = 0; i < points.length; i += 3) {
    const x = points[i], y = points[i + 1], z = points[i + 2];
    const a = camera[i] = m[0] * x + m[4] * y + m[8] * z + m[12];
    const b = camera[i + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
    const c = camera[i + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
    const w = screen[i + 2] = -1 / c;
    screen[i] = size / 2 + a * focal * w;
    screen[i + 1] = size / 2 - b * focal * w;
  }
}

/** Perspective-correct depth test. Screen-space barycentric weights interpolate
 * inverse depth. Reversed winding is intentional for the reflected Square-1 parts. */
function draw(shape: ReturnType<typeof compact>, rgb: number[], gain: number[], size: number, depth: Float32Array, pixels: Buffer) {
  const { triangles, camera: v, screen: p } = shape;
  for (let i = 0; i < triangles.length; i += 3) {
    const a = triangles[i], b = triangles[i + 1], c = triangles[i + 2];
    const ax = p[a], ay = p[a + 1], bx = p[b], by = p[b + 1], cx = p[c], cy = p[c + 1];
    const bx0 = bx - ax, by0 = by - ay, cx0 = cx - ax, cy0 = cy - ay;
    const det = bx0 * cy0 - by0 * cx0;
    if (Math.abs(det) < 1e-5) continue;
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - .5));
    const x1 = Math.min(size - 1, Math.floor(Math.max(ax, bx, cx) - .5));
    const y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - .5));
    const y1 = Math.min(size - 1, Math.floor(Math.max(ay, by, cy) - .5));
    if (x1 < x0 || y1 < y0) continue;
    const vx = v[b] - v[a], vy = v[b + 1] - v[a + 1], vz = v[b + 2] - v[a + 2];
    const wx = v[c] - v[a], wy = v[c + 1] - v[a + 1], wz = v[c + 2] - v[a + 2];
    const nx = vy * wz - vz * wy, ny = vz * wx - vx * wz, nz = vx * wy - vy * wx;
    const d = -Math.sign(det) / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
    const diffuse = .74 + .28 * Math.max(0, d * (-.42 * nx + .75 * ny + .51 * nz));
    const shine = 8 + 22 * Math.max(0, d * (-.28 * nx + .45 * ny + .847 * nz)) ** 12;
    const r = byte((rgb[0] * diffuse + shine) * gain[0]);
    const g = byte((rgb[1] * diffuse + shine) * gain[1]);
    const blue = byte((rgb[2] * diffuse + shine) * gain[2]);
    const z0 = p[a + 2], z1 = p[b + 2] - z0, z2 = p[c + 2] - z0;
    for (let y = y0; y <= y1; y++) {
      const dy = y + .5 - ay;
      for (let x = x0; x <= x1; x++) {
        const dx = x + .5 - ax;
        const u = (dx * cy0 - dy * cx0) / det, w = (dy * bx0 - dx * by0) / det;
        if (u < -1e-8 || w < -1e-8 || u + w > 1.00000001) continue;
        const z = z0 + u * z1 + w * z2, index = y * size + x;
        if (z <= depth[index]) continue;
        depth[index] = z;
        pixels[index * 3] = r; pixels[index * 3 + 1] = g; pixels[index * 3 + 2] = blue;
      }
    }
  }
}

function background(size: number, phase: number) {
  const image = Buffer.alloc(size * size * 3);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 3;
    const value = 60 + 21 * Math.sin(phase + x / size) - 12 * y / size;
    image[i] = byte(value + 5 * Math.sin(phase));
    image[i + 1] = byte(value);
    image[i + 2] = byte(value + 7 * Math.cos(phase));
  }
  return image;
}

/** Synthetic edge masks for stress checks, not anatomical hand labels. */
function occlude(pixels: Buffer, size: number, camera: Camera, t: number) {
  if (!camera.masking) return;
  for (let side = 0; side < 2; side++) for (let j = 0; j < 2; j++) {
    const cx = size * camera.masking * (.35 + .15 * Math.sin(t * 4 + side + j));
    const cy = size * (.55 + .21 * j + .065 * Math.cos(t * 6 + side * 2));
    const ry = size * .057, rx = size * camera.masking;
    for (let x = 0; x < Math.min(size, cx + rx); x++) {
      const dy = Math.sqrt(1 - ((x - cx) / rx) ** 2) * ry;
      const mid = cy - x * .19;
      for (let y = Math.max(0, Math.ceil(mid - dy)); y <= Math.min(size - 1, mid + dy); y++) {
        const k = 3 * (y * size + (side ? size - x - 1 : x));
        const shade = Math.sqrt(Math.max(0, 1 - ((y - mid) / dy) ** 2));
        pixels[k] = 148 + 54 * shade; pixels[k + 1] = 93 + 52 * shade; pixels[k + 2] = 70 + 50 * shade;
      }
    }
  }
}

export function buildRenderer(motion: Motion, size: number, first: Camera) {
  const assets = motion.shapes.map(compact);
  const base = background(size, first.phase);
  const depth = new Float32Array(size * size);
  const pieces = motion.parts.map(({ shape, home, sticker }) => ({
    shape: assets[shape], rgb: Array.from(Buffer.from(sticker || '101214', 'hex')),
    home: new Matrix4().fromArray(home), live: new Matrix4(),
  }));
  function advance(step: Step, fraction: number, commit: boolean) {
    for (const spin of step.spins) {
      const m = new Matrix4().makeRotationAxis(new Vector3().fromArray(spin.axis), fraction * spin.radians);
      for (const id of spin.objects) {
        const p = pieces[id];
        if (commit) p.home.premultiply(m);
        else p.live.premultiply(m);
      }
    }
  }
  for (const step of motion.initial) advance(step, 1, true);
  let next = 0;
  return (index: number, fraction: number, camera: Camera, time: number) => {
    if (index < next || index > motion.steps.length) throw new RangeError('Out-of-order step');
    while (next < index) advance(motion.steps[next++], 1, true);
    const view = new Matrix4().lookAt(new Vector3().fromArray(camera.eye), new Vector3().fromArray(camera.center),
      new Vector3().fromArray(camera.up)).setPosition(new Vector3().fromArray(camera.eye)).invert();
    const frame = Buffer.from(base);
    depth.fill(0);
    const transformMatrix = new Matrix4();
    const modelView = view.clone().multiply(new Matrix4().makeScale(motion.scale, motion.scale, motion.scale));
    for (const piece of pieces) piece.live.copy(piece.home);
    if (fraction && index < motion.steps.length) advance(motion.steps[index], fraction, false);
    for (const piece of pieces) {
      transform(piece.shape, transformMatrix.multiplyMatrices(modelView, piece.live), size, camera.focal);
      draw(piece.shape, piece.rgb, camera.gain, size, depth, frame);
    }
    occlude(frame, size, camera, time);
    return { frame, view: view.toArray() };
  };
}
