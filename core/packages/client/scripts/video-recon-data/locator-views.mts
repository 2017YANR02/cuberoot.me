/** Generate training silhouettes from physical cap geometry. No browser bundle,
 * held-out movie, camera track, user scramble or solution supplies a view. */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { splitTakes, synthetic } from './color-data.mts';
import { puzzleGeometry } from '../../lib/video-recon/multi/puzzles';
import { VIDEO_EVENTS, videoPuzzle } from '../../lib/video-recon/multi/types';
import { EMPTY, applyTurn, type PuzzleGeometry, type Turn, type Vec3 } from '../../lib/video-recon/multi/geometry';
import { cross, dot, facing, normalize, project, rotate } from '../../lib/video-recon/multi/projection';

export function geometries(): PuzzleGeometry[] {
  return [...new Set(VIDEO_EVENTS.map(videoPuzzle))].map(puzzleGeometry);
}

export function requireMonitor(job: string) {
  if (readFileSync(join(job, 'train.lock'), 'utf8') !== String(process.ppid)) throw new Error('Missing training monitor');
}

/** Decode requested square frames from a local clip. Labels stay outside the
 * browser and the total buffer is bounded, including for 100 fps sources. */
export function* movie<T extends object>(file: string, row: {frame: number; target: T}[], side = 320) {
  const bytes = side * side * 3;
  if (!row.length || row.length * bytes > (32 << 20) ||
      row.some(({frame}, i) => !Number.isInteger(frame) || frame < 0 || i && frame <= row[i-1].frame))
    throw new Error('Expected a bounded list of increasing frames');
  const selector = row.map(v => 'eq(n,' + v.frame + ')').join('+');
  const frames = execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-threads', '2', '-i', file,
    '-an', '-vf', "select='" + selector + "',scale=" + side + ':' + side + ':flags=area',
    '-fps_mode', 'passthrough', '-pix_fmt', 'rgb24', '-f', 'rawvideo', 'pipe:1'], {maxBuffer: 32 << 20});
  if (frames.length !== row.length * bytes) throw new Error('Bad sample count');
  for (const [i, {target, frame}] of row.entries()) yield {
    side, label: {...target, frame}, rgb: frames.subarray(i * bytes, (i + 1) * bytes),
  };
}

/** Compare metadata only. Different scrambles from the same camera seed
 * can still share lighting, pose, props and parts of the hand animation. */
function reservedCameras() {
  const names = [...splitTakes('val'), ...splitTakes('audit'),
    ...readdirSync(synthetic).filter(n => n.startsWith('demo-') || n.startsWith('locator-audit-'))];
  const seeds = new Set<number>();
  for (const name of names) {
    const path = join(synthetic, name, 'take.json');
    if (existsSync(path)) seeds.add(JSON.parse(readFileSync(path, 'utf8')).seed);
  }
  return seeds;
}

export function randomView(puzzle: PuzzleGeometry, random: () => number, pose: boolean) {
  const pick = <T,>(items: T[]) => items[Math.floor(random() * items.length)];
  // Include low table cameras and near-orthographic telephoto crops as well
  // as uniformly rotated views. The face normal and roll remain random.
  const low = pose && random() < .17;
  const azimuth = low && random() < .5 ? Math.round(4 * random()) * Math.PI / 2 + (random() - .5) * .4
    : random() * 2 * Math.PI;
  const h = (random() * 2 - 1) * (low ? .19 : 1), r = Math.sqrt(1 - h * h);
  const toward: Vec3 = [Math.sin(azimuth) * r, h, Math.cos(azimuth) * r];
  const right = rotate(normalize(cross([0, 1, 0], toward)), toward, random() * 2 * Math.PI);
  const perspective = pose ? .003 + random() ** 1.3 * .126 : .015 + random() * .118;
  const camera = { x: 0, y: 0, scale: 1, toward, right, up: cross(toward, right), perspective };
  const turns = puzzle.turns.filter(t => !t.rotation && !t.setupOnly);
  let state = puzzle.solved;
  const count = random() < .22 ? 0 : 1 + Math.floor(random() * 24);
  function next(): Turn {
    if (puzzle.id !== 'sq1') return pick(turns);
    const slash = turns.find(t => t.token === '/')!;
    return slash.legal!(state) && random() < .72 ? slash : pick(turns.filter(t => !t.legal || t.legal(state)));
  }
  for (let i = 0; i < count; i++) state = applyTurn(state, next());
  const move = random() < (pose ? .26 : .35) ? next() : undefined;
  const phase = random();
  const faces = puzzle.slots.flatMap((slot, i) => {
    if (state[i] === EMPTY) return [];
    const spin = move?.spins.find(s => s.slots.includes(i));
    const at = (p: Vec3) => spin ? rotate(p, spin.axis, spin.radians * phase) : p;
    const normal = at(slot.normal), center = at(slot.center);
    if (facing(camera, center, normal) < .005) return [];
    const points = slot.vertices.map(p => project(camera, at(p)));
    const light = .7 + .37 * Math.max(0, .42 * dot(normal, right) + .7 * dot(normal, camera.up) + .52 * dot(normal, toward));
    return [{ z: dot(toward, center), light, points, color: puzzle.palette[state[i]] }];
  }).sort((a, b) => a.z - b.z);
  const points = puzzle.slots.flatMap((slot, i) => puzzle.solved[i] === EMPTY
    ? [] : slot.vertices.map(v => project(camera, v)));
  const span = (k: number) => Math.max(...points.map(p => p[k])) - Math.min(...points.map(p => p[k]));
  const scale = 96 / Math.max(span(0), span(1));
  if (!(scale > 0)) throw new Error('Empty view for ' + puzzle.id);
  return {
    id: puzzle.id,
    pitch: Math.round(Math.asin(h) * 180 / Math.PI),
    ...(pose && { camera: {...camera, scale}, moving: !!move, solved: !move && count === 0 }),
    faces: faces.map(f => [f.color, Math.round(100 * f.light), ...f.points.flat().map(x =>
      pose ? Math.round(x * scale * 4) / 4 : Math.round(x * scale))]),
  };
}

export function views(file: string, seed: number, useBlender: boolean, pose: boolean) {
  const puzzles = geometries();
  const enabled = puzzles.filter(p => !pose || /^\d{3}$/.test(p.id));
  const generate = (n: number, key: number) => {
    let s = key >>> 0;
    const random = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) + .5) / 4294967296;
    return enabled.flatMap(p => Array.from({length: n}, () => randomView(p, random, pose)));
  };
  const reserved = useBlender ? reservedCameras() : new Set<number>();
  const blender = useBlender ? splitTakes('train').flatMap(name => {
    const source = join(synthetic, name);
    const meta = JSON.parse(readFileSync(join(source, 'complete.json'), 'utf8'));
    const take = JSON.parse(readFileSync(join(source, 'take.json'), 'utf8'));
    if (!Number.isInteger(take.seed) || reserved.has(take.seed)) throw new Error('Check training camera seed for ' + name);
    const puzzle = puzzles.find(p => p.id === take.puzzle);
    if (puzzle && !enabled.includes(puzzle)) return [];
    const lines = readFileSync(join(source, 'frames.jsonl'), 'utf8').trim().split('\n');
    if (!puzzle || meta.frames !== lines.length) throw new Error('Incomplete clip ' + name);
    return lines.flatMap((line, frame) => frame % 4 ? [] : [{
      name, seed: take.seed, frame, ...reference(puzzle, take.worldToClip, JSON.parse(line).localToWorld),
    }]);
  }) : [];
  writeFileSync(file, JSON.stringify({
    train: generate(pose ? 800 : 208, seed), val: generate(pose ? 80 : 32, seed ^ 0x614ba89c), blender,
  }), {flag: 'wx'});
}

type Matrix = number[][];
/** Project the local origin and undistorted puzzle envelope in the Blender
 * camera, including hidden vertices. The reference remains well defined for
 * turns in flight and when fingers or a desk hide part of the silhouette. */
export function reference(puzzle: PuzzleGeometry, camera: Matrix, world: Matrix) {
  const clip = camera.map(row => [0, 1, 2, 3].map(c => row.reduce((s, k, j) => s + k * world[j][c], 0)));
  const coords = (v: Vec3) => {
    const value = (k: number) => clip[k][0] * v[0] + clip[k][1] * v[1] + clip[k][2] * v[2] + clip[k][3];
    return [.5 * (1 + value(0) / value(3)), .5 * (1 - value(1) / value(3))];
  };
  const [x, y] = coords([0, 0, 0]);
  const points = puzzle.slots.flatMap((slot, k) => puzzle.solved[k] === EMPTY ? [] : slot.vertices.map(coords));
  const span = (k: number) => Math.max(...points.map(p => p[k])) - Math.min(...points.map(p => p[k]));
  const size = Math.max(span(0), span(1));
  const pitch = Math.round(180 / Math.PI * Math.asin(-clip[3][1] / Math.hypot(...clip[3].slice(0, 3))));
  if (![x, y, size, pitch].every(Number.isFinite) || size <= 0) throw new Error('Bad camera projection');
  const axis = (k: number): Vec3 => normalize([clip[k][0], clip[k][1], clip[k][2]]);
  const right = axis(0), up = axis(1), toward = cross(right, up);
  const distance = clip[3][3];
  const scale = .5 * Math.hypot(...clip[0].slice(0, 3)) / distance;
  const perspective = Math.hypot(...clip[3].slice(0, 3)) / distance;
  if (dot(toward, axis(3)) > -.999 || !(scale > 0 && perspective > 0)) throw new Error('Unsupported camera');
  return {x, y, size, pitch, camera: {x, y, scale, perspective, right, up, toward}};
}
