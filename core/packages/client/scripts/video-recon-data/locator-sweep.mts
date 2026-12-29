/** Independent camera audit for the frozen model. The simulator's triangle
 * renderer has its own projection and z-buffer. Never a source of training
 * images. Keep compressed clips and the reference matrices outside the worker. */
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { writeFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { buildRenderer, type Camera } from './fast-raster.mts';
import { randomTake } from './fast-sequence.mts';
import { compile } from './motion.mts';
import { geometries, reference } from './locator-views.mts';

const edge = 320;
const identity = [[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1]];

function cameraAt(tilt: number, size: number, t: number, local: boolean): Camera {
  const a = 2 * Math.PI * t;
  const azimuth = local ? .33 * Math.sin(a + .46) + [.13, -.49, .84][tilt] :
    (.5 + .25 * tilt) * Math.sin(a) + (tilt === 1 ? .5 : 0);
  const elevation = local ? [.16, .55, 1.27][tilt] + .13 * Math.cos(a - .21) :
    [.05, .64, 1.3][tilt] + [.065, .26, .19][tilt] * Math.cos(a);
  const direction = new Vector3(Math.sin(azimuth) * Math.cos(elevation),
    Math.sin(elevation), -Math.cos(azimuth) * Math.cos(elevation));
  const right = new Vector3(-Math.cos(azimuth), 0, -Math.sin(azimuth)).applyAxisAngle(direction, .37 * Math.sin(1.5 * a));
  const up = direction.clone().cross(right);
  const focal = edge * 1.4, distance = (4.65 / size) * focal / edge * (1 + .05 * Math.cos(a));
  const center = local ? new Vector3() :
    right.multiplyScalar(.069 * Math.cos(a)).addScaledVector(up, .058 * Math.sin(a)).multiplyScalar(distance);
  const eye = direction.multiplyScalar(distance).add(center);
  return {
    eye: eye.toArray(), center: center.toArray(), up: up.toArray(), focal, phase: tilt,
    gain: [1.02 + .16 * Math.cos(a), 1, .99 - .13 * Math.cos(a)], masking: local ? [.18,.31,.26][tilt] : .28,
  };
}

export function* sweeps(output: string, local = false) {
  const orders = local ? /^[4-7]{3}$/ : /^\d{3}$/;
  for (const puzzle of geometries().filter(p => orders.test(p.id))) for (let tilt = 0; tilt < 3; tilt++) {
    // Balance small, medium and large puzzles across elevations and orders.
    // A local tracking crop has a projected side length near 100 pixels.
    const fraction = local ? .48 : [.13, .27, .58][(Number(puzzle.id[0]) + tilt) % 3];
    const id = (local ? 'local-' : 'sweep-') + puzzle.id + '-' + ['front', 'tilt', 'top'][tilt];
    const seed = (local ? 4714932 + 838 * tilt : 763029 + 133 * tilt) + Number(puzzle.id);
    const [scramble, solution] = randomTake(puzzle.id, seed, 7);
    const motion = compile(puzzle.id, seed, scramble, solution);
    const frames = local ? 52 : 24, fps = local ? 60 : 24;
    const at = (i: number) => cameraAt(tilt, fraction, i / (frames - 1), local);
    // A shifted optical axis is a sensor crop. Moving the puzzle away
    // from the optical axis instead would introduce unmodelled shear and
    // turn a lateral displacement into an apparent pose error.
    const pad = local ? 32 : 0, full = edge + 2*pad;
    const render = buildRenderer(motion, full, at(0));
    const pixels: Buffer[] = [];
    const rows = Array.from({length: frames}, (_, frame) => {
      const camera = at(frame);
      const progress = Math.min(7, Math.max(0, (frame - 1) / (local ? 7 : 3)));
      const current = render(Math.floor(progress), progress % 1, camera, frame / fps);
      const a = 2*Math.PI*frame/(frames-1);
      const dx = local ? Math.round(-.069*camera.focal*Math.cos(a)) : 0;
      const dy = local ? Math.round(.058*camera.focal*Math.sin(a)) : 0;
      if (pad) {
        if (Math.max(Math.abs(dx),Math.abs(dy)) > pad) throw new Error('Invalid crop');
        const crop = Buffer.alloc(3*edge*edge);
        for (let y=0; y<edge; y++) {
          const from = 3*((y+pad-dy)*full+pad-dx);
          current.frame.copy(crop,3*y*edge,from,from+3*edge);
        }
        pixels.push(crop);
      } else pixels.push(current.frame);
      const axis = (k:number, gain:number) => [0, 4, 8, 12].map(j => current.view[k + j] * gain);
      const f = 2 * camera.focal / edge;
      const clip = [axis(0, f), axis(1, f), axis(2, -1), axis(2, -1)];
      const target = reference(puzzle,clip,identity);
      target.camera.x = target.x += dx/edge;
      target.camera.y = target.y += dy/edge;
      return {frame,target:{id,moving:progress%1>0,solved:progress===7,...target}};
    });
    const file = join(output, id + '.mp4');
    execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-n', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
      '-s', edge + 'x' + edge, '-r', String(fps), '-i', 'pipe:0', '-an', '-c:v', 'libx264', '-threads', '2',
      '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', file], {input: Buffer.concat(pixels)});
    writeFileSync(join(output, id + '.json'), JSON.stringify({seed, scramble, solution, rows}));
    yield {file, rows};
  }
}
