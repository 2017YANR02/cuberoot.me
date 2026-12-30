import { Group, PerspectiveCamera, Quaternion, Scene, Vector3, WebGLRenderer } from 'three';
import Cube from '@cuberoot/puzzle-render-core/engine/nxn/cube';
import { setSpeedCube } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import { manualWrist } from './wrist';
import { filmMotion } from './film-motion';
import { resetFactory, selectFactory } from '@/app/[lang]/sim/factorySelection';
import { capMark, loadLogoTexture } from '@/app/[lang]/sim/engine/nxn/logo';
import { products } from '@/lib/wca-hardware/wca-three';
import { contentZoom } from './content-zoom';
import type { Clip } from './project';
import { scheduleEffects } from './effects';
import { FilmHandsError, filmSeed, performanceTrack, showHands, tableVariation } from './simulation';
import { drawShadow, drawTimer } from './table';

const up = new Vector3(0, 0, 1);
const axes = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), up];
const radians = Math.PI / 180;
const clamp = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));

// Align the nearest face with the mat without changing which face is on top.
function level(q: Quaternion) {
  const normals = axes.map(v => v.clone().applyQuaternion(q));
  const normal = normals.reduce((a, b) => Math.abs(a.z) > Math.abs(b.z) ? a : b);
  return new Quaternion().setFromUnitVectors(normal.z < 0 ? normal.negate() : normal, up).multiply(q);
}

// Optional timing overrides are for the local shot renderer. The web editor
// estimates contact times from the shared turn and timer clocks.
export interface FilmTake {
  landscape?: boolean;
  zoom?: number;
  pickup?: number;
  release?: number;
  impact?: number;
  readyAt?: number;
  grips?: number[];
  accents?: [number, number, number][];
  checkContact?: boolean;
}

export async function createFilmScene(clip: Clip, signal: AbortSignal, tableKey: string, take: FilmTake = {}) {
  const replay = clip.replay!;
  const puzzle = replay.manual?.puzzle ?? '333';
  const track = performanceTrack(clip);
  const enabled = showHands(clip);
  if (enabled) {
    const { start, stop, turns } = track;
    if (!turns.length) throw new FilmHandsError('Missing timed moves');
    const travel = Math.min(.14, (stop - start) * .22);
    track.pickup = take.pickup ?? Math.min(start + travel, Math.max(start + travel * .5, turns[0].start - .04));
    track.release = take.release ?? Math.min(stop - travel * .72, Math.max(stop - travel, turns.at(-1)!.end + .01));
    track.impact = take.impact ?? stop - travel * .38;
    if (!(start < track.pickup && track.pickup < track.release && track.release < track.impact && track.impact <= stop))
      throw Error('Invalid pickup or landing markers');
  }
  const { cloth, landing } = tableVariation(tableKey);
  const plate = new Image();
  plate.src = '/images/round-film/' + cloth + (take.landscape ? '-wide.webp' : '.webp');
  const selection = puzzle === '333'
    ? selectFactory(products, puzzle, { ...resetFactory, hardware: '333-gan16', edition: 'max', film: null })
    : selectFactory((await import('@/lib/wca-hardware/wca-layers')).products, puzzle,
      { ...resetFactory, hardware: null, edition: null, film: null });
  if (!selection) throw Error('Missing cube model');
  const { hardware, legacy } = selection;
  const mark = capMark(legacy, hardware);
  const texture = mark && loadLogoTexture(mark.src, () => {});
  const [zoom] = await Promise.all([take.zoom ?? contentZoom(clip.source, track.pickup), plate.decode()]);
  signal.throwIfAborted();

  const camera = new PerspectiveCamera(2 * Math.atan(494 / 1260) / radians, 1080 / 988, .1, 250);
  camera.position.set(0, -30, 36);
  camera.up.copy(up);
  camera.lookAt(0, .75, 0);
  camera.updateMatrixWorld();
  // Both plates have the same optical centre and pixels per cm. Extend
  // the camera sideways for the forearms, keeping the original G5 coordinates.
  const gate = camera.clone();
  const side = (plate.naturalWidth - 1080) / 2;
  if (enabled && side) camera.setViewOffset(1080, 988, -side, 0, plate.naturalWidth, 988);
  if (!enabled) camera.setViewOffset(1080, 988, 180, 0, 720, 810);
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(enabled ? plate.naturalWidth : 720, enabled ? 988 : 810, false);
  const shutter = document.createElement('canvas');
  if (!enabled) {
    shutter.width = renderer.domElement.width;
    shutter.height = renderer.domElement.height;
  }
  const composite = shutter.getContext('2d')!;
  const scene = new Scene();
  const model = new Group();
  const cube = new Cube(Number(puzzle[0]));
  let wrist: ReturnType<typeof manualWrist> | undefined;
  let driver: ReturnType<typeof filmMotion>;
  let hands: Awaited<ReturnType<typeof import('./hands/motion').setup>> | undefined;
  let grip: ReturnType<typeof import('./hands/grip').trackedGrip> | undefined;
  const dispose = () => {
    hands?.dispose();
    driver?.dispose();
    setSpeedCube(cube, null);
    cube.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };
  try {
    driver = filmMotion(cube, replay, track);
    if (replay.manual && !replay.captured) {
      wrist = manualWrist(cube, track, filmSeed(clip.source.file.name + replay.solution));
    }
    setSpeedCube(cube, { factory: hardware, maglev: legacy, spread: 0, finish: 'stock',
      decal: mark && texture ? { ...mark, texture } : undefined });
  } catch (error) { dispose(); throw error; }
  model.add(cube);
  scene.add(model);
  // Only measured poses face the solver. Manual notation is already in
  // solver coordinates, with U toward the ceiling and F toward the player.
  const seat = new Quaternion().setFromAxisAngle(up, (replay.manual ? -24 : 188) * radians)
    .multiply(new Quaternion().setFromAxisAngle(axes[0], (replay.manual ? 90 : 73) * radians));
  const rest = level(seat.clone().multiply(cube.quaternion));
  const edge = axes.map(v => v.clone().applyQuaternion(rest)).reduce((a, b) => Math.abs(a.y) > Math.abs(b.y) ? a : b);
  if (edge.y < 0) edge.negate();

  if (enabled) {
    try {
      const { setup } = await import('./hands/motion');
      if (replay.captured && driver.sample) {
        const { trackedGrip } = await import('./hands/grip');
        grip = trackedGrip(replay.captured, seat, driver.sample);
      }
      hands = await setup({ clip, track, cube, scene, model, camera, take, signal });
      signal.throwIfAborted();
    } catch (error) {
      dispose();
      signal.throwIfAborted();
      throw new FilmHandsError('Hand animation unavailable', { cause: error });
    }
  }

  function drawTable(ctx: CanvasRenderingContext2D, time: number) {
    if (renderer.getContext().isContextLost()) throw Error('Film renderer lost');
    const { pickup, release, impact } = track;
    const drop = clamp((time - release) / Math.max(.001, impact - release));
    const lift = smooth((time - pickup) / .16) * (1 - drop ** 2);
    const age = time - impact;
    const lean = .18 * Math.cos(Math.max(0, age) * 65) * Math.exp(-Math.max(0, age) * 21);
    const turning = hands?.turn ? hands.turn(time) : driver.draw(time);
    const q = seat.clone();
    if (wrist && lift > 0) q.slerp(wrist(time), hands ? lift * .76 : lift);
    if (lift > .98) for (const [start, span, dir] of take.accents ?? []) {
      const pulse = dir * Math.sin(Math.PI * clamp((time - start) / span)) ** 2;
      q.multiply(new Quaternion().setFromAxisAngle(axes[1], .105 * pulse));
      q.premultiply(new Quaternion().setFromAxisAngle(axes[0], .064 * pulse));
    }
    q.multiply(cube.quaternion);
    q.slerp(level(q), 1 - smooth((time - pickup + .02) / .16));
    q.slerp(new Quaternion().setFromAxisAngle(edge, lean).multiply(rest), smooth((age + .1) / .09));
    model.quaternion.copy(q).multiply(cube.quaternion.clone().invert());
    if (grip) {
      // Rebase the parent for the hands and cancel that transform on the cube.
      // The next tracked frame restores the absolute camera quaternion.
      grip(model.quaternion.copy(q), time);
      cube.quaternion.copy(model.quaternion).invert().multiply(q);
      cube.updateMatrix();
    }
    const mag = 1.21 - (hands ? .16 : .07) * lift;
    model.scale.setScalar(6.016 * mag / 193.68);
    const support = axes.reduce((n, v) => n + Math.abs(v.clone().applyQuaternion(q).z), 0) * 3.008 * mag;
    // Translation is confined to pickup and landing, including for tracked solves.
    const x = (-.65 + (landing + .65) * smooth(drop)) * (1 - lift);
    const y = (4.1 + .95 * smooth(drop)) * (1 - lift) - 7.1 * lift;
    const bounce = age > 0 && age < .065 ? .24 * Math.sin(age / .065 * Math.PI) : 0;
    model.position.set(x, y, Math.max(support, 3.64 + lift * (hands ? 8.04 : 8.64)) + bounce);
    const shadow = new Vector3(x, y, 0).project(gate);
    ctx.drawImage(plate, -side, 0);
    drawShadow(ctx, (1 + shadow.x) * 540, (1 - shadow.y) * 494, lift);
    if (lift < .15) {
      // Only the loaded edge touches the mat during the first rocking motion.
      const half = mag * 3.008;
      const down = axes.map(axis => axis.clone().applyQuaternion(q))
        .reduce((a, b) => Math.abs(a.z) > Math.abs(b.z) ? a : b);
      const normal = down.z < 0 ? down.negate() : down;
      const floor = axes.map(axis => axis.clone().applyQuaternion(q)).filter(v => Math.abs(v.dot(normal)) < .5);
      ctx.save();
      ctx.beginPath();
      for (const [a, b] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) {
        const p = model.position.clone().addScaledVector(normal, -half)
          .addScaledVector(floor[0], a * half).addScaledVector(floor[1], b * half);
        p.z = 0;
        p.project(gate);
        ctx.lineTo((1 + p.x) * 540, (1 - p.y) * 494);
      }
      ctx.globalAlpha = .61 * (1 - lift / .15) * (1 - bounce);
      ctx.shadowBlur = 16;
      ctx.shadowColor = ctx.fillStyle = '#09142b';
      ctx.fill();
      ctx.restore();
    }
    drawTimer(ctx, track, time);
    if (hands) {
      hands.hand(time);
      renderer.render(scene, camera);
      hands.compose(ctx, renderer.domElement, time);
      return;
    }
    // Integrate a short exposure only during a moving layer. Keep the wrist,
    // static blocks, table and LCD sharp. Preview uses a single real-time sample.
    if (ctx.canvas.width >= 1080 && turning) {
      const orientation = cube.quaternion.clone();
      composite.clearRect(0, 0, shutter.width, shutter.height);
      composite.globalCompositeOperation = 'lighter';
      composite.globalAlpha = 1 / 3;
      for (const ms of [-2, 2, 0]) {
        driver.draw(time + ms / 1000);
        cube.quaternion.copy(orientation);
        cube.updateMatrix();
        renderer.render(scene, camera);
        composite.drawImage(renderer.domElement, 0, 0);
      }
      ctx.drawImage(shutter, 180, 0);
    } else {
      renderer.render(scene, camera);
      ctx.drawImage(renderer.domElement, 180, 0);
    }
  }
  function sound(ctx: BaseAudioContext, from: number, to: number) {
    scheduleEffects(ctx, track, from, to);
  }
  return { drawTable, dispose, zoom, sound, tableWidth: plate.naturalWidth, caption: track.caption };
}
