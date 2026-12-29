import type { Camera, Group, WebGLRenderer } from 'three';
import { createHandLighting, renderWithHandLighting } from './hands/handLighting';
import SharedWorld from '@cuberoot/puzzle-render-core/engine/world';
import { MAX_HAND_FRAME_MS, SIM_TICKS_PER_SECOND } from '@/lib/sim_timing';
import Cube from './nxn/cube';
import type HandsRig from './hands/handsRig';
import { handCurves, type MarkedMotionProblem } from './hands/handsRig';
import type { HandStream, StreamInput, SolvedFrame, StepCommand } from './handStream';
import { TwistAction } from './nxn/twister';
import { handClock, handFrameMs } from './handClock';
export * from '@cuberoot/puzzle-render-core/engine/world';

/** Web-only hands are injected; all scene and puzzle behavior stays shared. */
export default class World extends SharedWorld<HandsRig> {
  private handLighting?: Group;

  private characterDetail = false;

  setCharacterDetail(on: boolean) {
    if (this.characterDetail === on) return;
    this.characterDetail = on;
    this.resize();
    this.dirty = true;
  }

  override resize(): void {
    super.resize();
    const height = this.hands?.isEnabled && this.hands.humanoitHeight;
    if (!height) return;
    // Face the player without rotating the puzzle or changing saved view angles.
    // At the default zoom leave enough room for the feet below the cube.
    const camera = this.camera;
    if (this.characterDetail && this.hands) {
      // Frame the eyes and grip together. Preserve scene rotation, the user's
      // zoom level and the solver's world-space cube centre.
      this.scene.updateMatrixWorld(true);
      const center = camera.position.clone();
      if (this.hands.getHeadView(center, center.clone())) {
        center.multiplyScalar(.46);
        const distance = height * .55 / Math.min(1, camera.aspect);
        camera.position.set(0, Math.sin(.58), -Math.cos(.58)).multiplyScalar(distance).add(center);
        camera.fov = 35;
        camera.lookAt(center);
        camera.near = 1;
        camera.far = distance + height * 2;
        camera.updateProjectionMatrix();
        return;
      }
    }
    const distance = camera.position.z;
    const target = camera.position.clone().set(this.panX - height * .055, this.panY - height * .265 / Math.max(1, this.scale), 0);
    camera.position.set(0, Math.sin(.58), -Math.cos(.58)).multiplyScalar(distance * 1.08).add(target);
    camera.lookAt(target);
    camera.near = Math.max(1, distance - height);
    camera.far = distance + height;
    camera.updateProjectionMatrix();
  }

  renderScene(renderer: WebGLRenderer, camera: Camera, useHandLighting: boolean): void {
    if (useHandLighting && this.hands?.visible && !this.hands.fullBodyOn) {
      this.handLighting ??= createHandLighting();
      renderWithHandLighting(renderer, this.scene, camera, this.hands, this.handLighting);
    } else {
      renderer.render(this.scene, camera);
    }
  }

  private preparingHands = false;
  private handPlaybackFrame?: (dt: number, frameTime?: number) => boolean;

  tickHands(dt: number, frameTime?: number): boolean {
    if (this.preparingHands) return false;
    return this.handPlaybackFrame ? this.handPlaybackFrame(dt, frameTime) : !!this.hands?.tick(Math.min(dt, MAX_HAND_FRAME_MS));
  }

  /** Sample the turn, its reach gate and its hand pose on the same timeline. */
  startHandPlayback(cube: Cube, poll: (preparationTicks: number) => false | void, framesPerBeat = SIM_TICKS_PER_SECOND): () => void {
    const startedAt = performance.now();
    const advance = handClock(this.hands, cube, poll, framesPerBeat);
    this.handPlaybackFrame = (elapsed, frameTime) =>
      advance(frameTime === undefined ? elapsed : Math.min(elapsed, frameTime - startedAt));
    return () => {
      this.handPlaybackFrame = undefined;
      cube.twister.setAnimationPaused(false);
    };
  }

  /** At high TPS a missed frame can require dozens of solver iterations to
   * catch up. Solve at fixed display times first, including all intermediate
   * contact checks. Only commit cube turns and UI changes on presentation. */
  bufferHandPlayback(cube: Cube, framesPerBeat: number, start: number, total: number,
    poll: (ticks: number, rehearsal?: Rehearsal) => false | void, restore: () => void,
    progress: (fraction: number | null) => void, finish: () => void, stream?: StreamPlayback) {
    const hands = this.hands;
    if (!hands || framesPerBeat > 10 || total <= start) return;
    const surface = hands.playbackSurface();
    if (!surface) return;
    const limit = Math.floor(160 * 1024 ** 2 / surface.bytes);

    // Moving the slider during a turn leaves a live arc. Finish just that
    // arc at the new speed before sampling the following steps.
    if (cube.busy) {
      const remaining = handClock(this.hands, cube, () => false, framesPerBeat);
      let cancel = () => {
        this.handPlaybackFrame = undefined;
        cube.twister.setAnimationPaused(false);
      };
      this.handPlaybackFrame = dt => {
        const dirty = remaining(dt);
        if (!cube.busy) {
          cancel();
          cancel = this.bufferHandPlayback(cube, framesPerBeat, start, total, poll, restore, progress, finish, stream)
            ?? this.startHandPlayback(cube, poll, framesPerBeat);
        }
        return dirty;
      };
      return () => cancel();
    }

    if (stream) {
      const stop = this.streamHands(cube, surface, stream, start, framesPerBeat, restore, progress, finish,
        () => this.bufferHandPlayback(cube, framesPerBeat, start, total, poll, restore, progress, finish)
          ?? this.startHandPlayback(cube, poll, framesPerBeat));
      if (stop) return stop;
    }

    if ((total - start) * framesPerBeat > limit) return;
    const source = new Cube(cube.order, false, { useStackKernel: false });
    const initial = surface.read();
    type Command = () => void;
    const frames: { pose: typeof initial; commands: Command[] }[] = [];
    let commands: Command[] = [];
    source.twister.halfTurnDirection = cube.twister.halfTurnDirection;
    source.twister.strokeEasing = cube.twister.strokeEasing;
    source.twister.onTimedTurn = (action, ticks, easing, direction) =>
      commands.push(() => cube.twister.twist(action, false, false, ticks, easing, undefined, { direction }));
    const rehearsal: Rehearsal = { cube: source, step: start, publish: fn => commands.push(fn) };
    let ready = false, done = false, stopped = false;
    let clock: ReturnType<typeof handClock> | undefined;
    let timer: number;
    let stopLive: (() => void) | undefined;
    this.preparingHands = true;
    const stop = () => {
      if (stopped) return;
      stopped = true;
      window.clearTimeout(timer);
      if (this.preparingHands) source.dispose();
      this.preparingHands = false;
      this.handPlaybackFrame = undefined;
      progress(null);
      cube.twister.setAnimationPaused(false);
      if (!done && this.hands === hands && this.cube === cube) restore();
      frames.length = 0;
      this.dirty = true;
    };
    const prepare = () => {
      if (this.hands !== hands || !hands.isEnabled || this.cube !== cube || cube.busy) {
        stop();
        finish();
        return;
      }
      const begin = performance.now();
      const { x, y, z } = source.table.groups;
      hands.samplePlayback({ order: source.order, table: { groups: { x, y, z } }, twister: source.twister }, () => {
        if (frames.length) surface.display(frames[frames.length - 1].pose);
        clock ??= handClock(this.hands, source, ticks => {
          if (poll(ticks, rehearsal) === false) { ready = true; return false; }
        }, framesPerBeat, ticks => commands.push(() => cube.twister.advancePausedAnimation(ticks)));
        do {
          clock(handFrameMs);
          frames.push({ pose: surface.read(), commands });
          commands = [];
        } while (!ready && frames.length < limit && performance.now() - begin < 32);
      });
      surface.display(initial);
      if (!ready) {
        if (frames.length >= limit) {
          // Long pauses and exceptional preparations can exceed the estimate.
          stop();
          stopLive = this.startHandPlayback(cube, poll, framesPerBeat);
          return;
        }
        progress((rehearsal.step - start) / (total - start));
        timer = window.setTimeout(prepare, 0);
        return;
      }
      source.dispose();
      progress(null);
      this.preparingHands = false;
      cube.twister.setAnimationPaused(true);
      let cursor = 0, elapsed = 0;
      this.handPlaybackFrame = dt => {
        if (done) return false;
        if (cursor) elapsed += dt;
        const target = Math.min(frames.length, Math.round(elapsed / handFrameMs) + 1);
        if (target <= cursor) return false;
        while (cursor < target) for (const command of frames[cursor++].commands) command();
        surface.display(frames[cursor - 1].pose);
        if (cursor === frames.length) {
          done = true;
          finish();
        }
        return true;
      };
    };
    progress(0);
    timer = window.setTimeout(prepare, 0);
    return () => stopLive ? stopLive() : stop();
  }

  private streamHands(cube: Cube, surface: NonNullable<ReturnType<HandsRig['playbackSurface']>>,
    service: StreamPlayback, start: number, framesPerBeat: number, restore: () => void,
    progress: (fraction: number | null) => void, finish: () => void, fallback: () => () => void) {
    const { worker, items, written, relay } = service;
    const frames: SolvedFrame[] = [];
    const initial = surface.read();
    const lead = Math.min(18, Math.ceil((items.length - start) * framesPerBeat));
    let elapsed = 0, cursor = 0, stopped = false;
    let stopFallback: (() => void) | undefined;
    let showProgress: number | undefined;
    const stop = () => {
      if (stopped) return;
      stopped = true;
      window.clearTimeout(showProgress);
      worker.cancel();
      frames.length = 0;
      this.preparingHands = false;
      this.handPlaybackFrame = undefined;
      progress(null);
      cube.twister.setAnimationPaused(false);
      if (cursor && this.cube === cube) {
        // The live solver's skin caches still refer to its entry buffers.
        surface.display(initial);
        restore();
      }
      this.dirty = true;
    };
    const draw = (dt: number) => {
      if (stopped) return false;
      if (cursor) elapsed += dt;
      const target = Math.round(elapsed / handFrameMs) + 1;
      if (target <= cursor) return false;
      if (!frames.length) {
        // On slow CPUs wait for the next solved frame without accumulating
        // wall time that would skip the missing strokes.
        elapsed = (cursor - 1) * handFrameMs;
        return false;
      }
      let frame: SolvedFrame;
      do {
        frame = frames.shift()!;
        for (const command of frame.commands) {
          if (typeof command === 'number') cube.twister.advancePausedAnimation(command);
          else if ('step' in command) service.commit(command);
          else {
            const { action, ticks, curve, direction } = command;
            const easing = curve === 'linear' || curve === 'ease-out' ? curve : handCurves[curve];
            cube.twister.twist(new TwistAction(action), false, false, ticks, easing, undefined, { direction });
          }
        }
        worker.consumed(++cursor);
      } while (cursor < target && frames.length);
      surface.display(frame.pose);
      if (frame.done) finish();
      return true;
    };
    const started = worker.run({ items, written, relay, start, framesPerBeat,
      stickerSurfaceHeight: cube.instancedRenderer.stickerSurfaceHeight }, data => {
      if ('error' in data || 'problem' in data) {
        stop();
        if ('problem' in data) service.problem(data.problem);
        else if (!cursor) { stopFallback = fallback(); return; }
        finish();
        return;
      }
      frames.push(data);
      if (!this.preparingHands) return;
      if (!data.done && frames.length < lead) {
        if (showProgress === undefined && frames.length % 4 === 0) progress(frames.length / lead);
        return;
      }
      if (cube.busy || this.cube !== cube) { stop(); finish(); return; }
      window.clearTimeout(showProgress);
      progress(null);
      this.preparingHands = false;
      cube.twister.setAnimationPaused(true);
      this.handPlaybackFrame = draw;
    });
    if (!started) return;
    this.preparingHands = true;
    // Do not resize the canvas for a fleeting label on a fast start.
    showProgress = window.setTimeout(() => {
      showProgress = undefined;
      progress(frames.length / lead);
    }, 200);
    return () => stopFallback ? stopFallback() : stop();
  }
}

interface StreamPlayback extends Pick<StreamInput, 'items' | 'written' | 'relay'> {
  worker: HandStream;
  commit: (move: StepCommand) => void;
  problem: (problem: MarkedMotionProblem) => void;
}

export interface Rehearsal {
  cube: Cube;
  step: number;
  publish: (commit: () => void) => void;
}
