import type { Camera, Group, WebGLRenderer } from 'three';
import { createHandLighting, renderWithHandLighting } from './hands/handLighting';
import SharedWorld from '@cuberoot/puzzle-render-core/engine/world';
import { elapsedMsToSimTicks, MAX_HAND_FRAME_MS, SIM_TICKS_PER_SECOND } from '@/lib/sim_timing';
import type Cube from './nxn/cube';
import type HandsRig from './hands/handsRig';
export * from '@cuberoot/puzzle-render-core/engine/world';
const preparationTempo = 2;
const handFrameMs = 1000 / SIM_TICKS_PER_SECOND;

const maxSolverTicks = elapsedMsToSimTicks(100);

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

  private handPlaybackFrame?: (dt: number, frameTime?: number) => boolean;

  tickHands(dt: number, frameTime?: number): boolean {
    return this.handPlaybackFrame ? this.handPlaybackFrame(dt, frameTime) : !!this.hands?.tick(Math.min(dt, MAX_HAND_FRAME_MS));
  }

  /** Sample the turn, its reach gate and its hand pose on the same timeline. */
  startHandPlayback(cube: Cube, poll: (preparationTicks: number) => false | void, framesPerBeat = SIM_TICKS_PER_SECOND): () => void {
    const startedAt = performance.now();
    let prepared = 0;
    let finished = false;
    cube.twister.setAnimationPaused(true);
    this.hands?.tick(0, false, false);
    this.handPlaybackFrame = (elapsed, frameTime) => {
      if (frameTime !== undefined) elapsed = Math.min(elapsed, frameTime - startedAt);
      // Formula tweens use one second of model time per beat. A speed change
      // therefore also retimes the remaining arc of a turn already in flight.
      let budget = elapsedMsToSimTicks(elapsed) * SIM_TICKS_PER_SECOND / framesPerBeat;
      let dirty = false;
      while (!finished && budget > 1e-8) {
        if (!cube.busy && poll(prepared) === false) { finished = true; break; }
        const remaining = cube.twister.remainingTicks;
        const turning = remaining > 0;
        // Spend elapsed time up to the actual commit, then give the rest of
        // this frame to the next step. Keep the hand solver within its 100 ms
        // integration limit, including when preparation runs at double tempo.
        const ticks = turning ? Math.min(budget, remaining, maxSolverTicks) : Math.min(budget, maxSolverTicks / preparationTempo);
        if (turning) {
          cube.twister.advancePausedAnimation(ticks);
          prepared = 0;
        } else {
          prepared += ticks;
        }
        if (this.hands?.tick(ticks * handFrameMs * (turning ? 1 : preparationTempo), false, false)) dirty = true;
        budget -= ticks;
      }
      return dirty;
    };
    return () => {
      this.handPlaybackFrame = undefined;
      cube.twister.setAnimationPaused(false);
    };
  }
}
