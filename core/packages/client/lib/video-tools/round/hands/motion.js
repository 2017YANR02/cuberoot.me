import { withFormulaLessons } from '@/app/[lang]/sim/grips/techniqueLessons';
import * as T from 'three';
import HandsRig from '@/app/[lang]/sim/engine/hands/handsRig';
import { handMotion, restoreHandGrips } from '@/app/[lang]/sim/handMotion';
import { handClock, handFrameMs } from '@/app/[lang]/sim/engine/handClock';
import { planCoaxialPlayback } from '@/app/[lang]/sim/coaxialPlayback';
import { TwistAction } from '@cuberoot/puzzle-render-core/engine/nxn/twister';
import Cube from '@cuberoot/puzzle-render-core/engine/nxn/cube';
import { animate } from './animate.js';
const clamp = (x) => Math.min(1, Math.max(0, x));
const Q = () => new T.Quaternion();

/**
 * @param {{clip: import('../project').Clip, track: import('../simulation').PerformanceTrack,
 *   cube: Cube, scene: T.Scene, model: T.Group, camera: T.PerspectiveCamera,
 *   take: import('../scene').FilmTake, signal: AbortSignal}} options
 */
export async function setup(options) {
  const { cube, signal } = options;
  signal.throwIfAborted();
  const sim = new Cube(cube.order, false, { useStackKernel: false });
  const rig = new HandsRig();
  try {
    const animation = await bake(options, rig, sim);
    return {
      ...animation,
      dispose() {
        animation.dispose();
        rig.dispose();
      },
    };
  } catch (error) {
    rig.dispose();
    throw error;
  } finally {
    sim.dispose();
  }
}

async function bake({ clip, track, cube, scene, model, camera, take, signal }, rig, sim) {
  rig.setEnabled(true);
  const { order } = cube;
  rig.attachCube({
    order,
    instancedRenderer: cube.instancedRenderer,
    table: sim.table,
    twister: sim.twister,
  });
  await rig.readyForPlayback();
  signal.throwIfAborted();
  const film = rig.filmSurface();
  if (!film) throw Error('Simulator hand assets are required');
  const { models, surface, shadow } = film;
  const world = { hands: rig };
  const written = track.turns.map((t, index) => ({ kind: 'move', action: new TwistAction(t.text), index }));
  for (const i of [...(take.grips ?? [])].sort((a, b) => b - a))
    written.splice(i, 0, { kind: 'grip', grip: 'home', side: 'L', index: i });
  // Match PlayerControls. Coaxial shortcuts are specific to 3x3 fingerings.
  const items = withFormulaLessons(order, written);
  const strokes = planCoaxialPlayback(order === 3 ? items : [], written);
  restoreHandGrips(world, sim, items, 0, strokes);
  const motion = handMotion(world, items, strokes, order === 3, false);
  let angles = [0];
  let step = 0,
    done = false,
    frame = 0,
    events = [],
    frames = [];
  sim.twister.onTimedTurn = (a, ticks, curve, dir) => {
    events.push({ start: frame, step: items[step].index, text: a.value, ticks, dir });
  };
  const beat = 14;
  const advance = handClock(
    rig,
    sim,
    (ticks) => {
      if (step === items.length) {
        if (!sim.busy) {
          done = true;
          return false;
        }
        return;
      }
      const move = motion.next(sim, step, ticks);
      if (!move) return;
      if ('problem' in move) throw Error(JSON.stringify(move));
      step = move.end;
    },
    beat,
  );
  for (let i = 0; i < 15; i++) rig.tick(20, false, false);
  frames.push(surface.read());
  let deadline = performance.now() + 32;
  while (!done && frame < 100 * items.length + 300) {
    if (performance.now() >= deadline) {
      await new Promise(resolve => setTimeout(resolve, 0));
      signal.throwIfAborted();
      deadline = performance.now() + 32;
    }
    advance(handFrameMs);
    frame++;
    const e = events.at(-1);
    const part = e && sim.table.convert(new TwistAction(e.text))[0];
    angles.push(part ? part.group.angle : 0);
    frames.push(surface.read());
  }
  const ends = events.map((e, i) =>
    Math.min(events[i + 1]?.start ?? frame, Math.round(e.start + (e.ticks * beat) / 60)),
  );

  if (!done || !events.length || rig.getLoadState().hands !== 'ready')
    throw Error('Incomplete simulator hand animation');
  if (order !== 3 && (events.length !== track.turns.length || events.some((e, i) => e.step !== i)))
    throw Error('Hand sequence lost a timed turn');
  // A single simulator stroke can span several notation tokens. Fit its last token.
  const samples = [{ time: Math.min(track.pickup + 0.053, track.turns[0].end - 0.035), frame: 0 }];
  const markers = track.turns.map((t) => t.end);
  const lead = Math.max(0, markers.at(-1) - track.release + 0.003);
  for (const [i, e] of events.entries()) {
    const j = (events[i + 1]?.step ?? markers.length) - 1;
    const end = markers[j];
    let time = end - Math.max(0, 1 - (markers.length - 1 - j) / 10) * lead;
    if (j > 0 && j < markers.length - 1)
      time += Math.max(-0.014, Math.min(0.015, (markers[j - 1] + markers[j + 1] - 2 * end) * 0.24));
    samples.push({ time, frame: ends[i] });
    e.end = ends[i];
    const part = sim.table.convert(new TwistAction(e.text))[0];
    let angle = angles.slice(e.start + 1, e.end).sort((a, b) => Math.abs(b) - Math.abs(a))[0];
    if (Math.sign(angle) !== Math.sign(part.twist) && Math.abs(part.twist) === 2)
      e.text = e.text.endsWith("'") ? e.text.slice(0, -1) : e.text + "'";
    e.range = (sim.table.convert(new TwistAction(e.text))[0].twist * Math.PI) / 2;
  }
  // Follow the loaded layers through the commit tick where the engine resets their angle.
  const layerTravel = new Float32Array(frames.length);
  for (const e of events) {
    let prev = 0;
    for (let i = e.start + 1; i < e.end; i++) {
      const v = angles[i] / e.range;
      if (v < prev - 0.1) {
        angles[i] = e.range;
      }
      layerTravel[i] = Math.abs(angles[i] - prev * e.range);
      prev = angles[i] / e.range;
    }
    layerTravel[e.end] = Math.abs((1 - prev) * e.range);
  }
  // Allocate extra time to large changes of wrist orientation.
  const offsets = [0, frames[0].pose.length / 2];
  const weight = frames.map(({ pose: p }, i) => {
    if (!i) return 0;
    const prev = frames[i - 1].pose;
    const speed = Math.max(
      ...offsets.map((j) =>
        Q()
          .fromArray(p, j + 3)
          .angleTo(Q().fromArray(prev, j + 3)),
      ),
    );
    return order === 3 ? 0.55 + Math.min(5, 5 * speed) : 0.42 + 6 * Math.max(speed, layerTravel[i] * 0.56);
  });
  const lengths = weight.map((v, i) => 0.16 * (weight[i - 1] ?? v) + 0.68 * v + 0.16 * (weight[i + 1] ?? v));
  const path = [0];
  for (let i = 1; i < lengths.length; i++) path[i] = path[i - 1] + lengths[i];
  // A wide turn may require a full wrist reset before the next flick.
  // Spread the reset across nearby frames while keeping the audio landmarks close.
  for (let i = 1; i < samples.length; i++) {
    const current = samples[i],
      prior = samples[i - 1];
    const travel = path[current.frame] - path[prior.frame];
    current.duration = order === 3 ? 0.149 : Math.min(0.27, 0.13 + 0.004 * travel);
    current.minimum = order === 3 ? 0 : Math.min(0.192, 0.0045 * travel);
    current.target = current.time;
  }
  for (let k = 0; k < 20; k++)
    for (let i = 1; i < samples.length - 1; i++) {
      const w = samples[i].frame - samples[i - 1].frame;
      const min = Math.max(samples[i].minimum, 0.047 * Math.pow(w / 14, 0.81));
      const before = samples[i - 1],
        cur = samples[i],
        next = samples[i + 1];
      const gap = min - (cur.time - before.time);
      if (gap > 0) {
        cur.time = Math.min(cur.target + 0.024, cur.time + gap * 0.5);
        if (i > 1) before.time = Math.max(before.target - 0.024, before.time - gap * 0.5);
      }
      const separation = i === samples.length - 2 ? 0.041 : 0.022;
      if (next.time - cur.time < separation) cur.time = next.time - separation;
    }
  for (let i = 1; i < samples.length; i++) {
    if (!(samples[i].time > samples[i - 1].time)) throw Error('No time left for a hand stroke at move ' + i);
  }
  function at(time) {
    let i = samples.findIndex((s) => s.time >= time);
    if (i < 0) return ends.at(-1);
    if (!i) return 0;
    const a = samples[i - 1],
      b = samples[i],
      dt = b.time - a.time;
    const duration = Math.min(b.duration, dt);
    const aim =
      path[a.frame] + (path[b.frame] - path[a.frame]) * clamp((time - b.time + duration) / duration);
    let k = a.frame;
    while (k < b.frame - 1 && path[k + 1] < aim) k++;
    return k + clamp((aim - path[k]) / lengths[k + 1]);
  }
  scene.scale.setScalar(28);
  camera.position.multiplyScalar(28);
  camera.near = 20;
  camera.far = 4500;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  model.add(rig);
  rig.traverse((o) => {
    if (o.isLight) o.visible = false;
  });
  rig.traverse((o) => {
    if (o.isMesh && o.material?.bumpScale === 1.12) {
      o.material.bumpScale = 0.79;
      o.material.specularIntensity = 0.48;
    }
  });
  const key = new T.DirectionalLight(0xfff2e8, 1.55);
  key.position.set(-9, -7, 22);
  scene.add(key, new T.HemisphereLight(0xfff9f3, 0x9597b4, 1.55));
  return animate({
    track,
    readyAt: take.readyAt,
    checkContact: take.checkContact,
    model,
    scene,
    rig,
    models,
    frames,
    surface,
    shadow,
    at,
    camera,
    cube,
    clip,
    events,
    angles,
  });
}
