import type { Camera, Group, WebGLRenderer } from 'three';
import { createHandLighting, renderWithHandLighting } from './hands/handLighting';
import SharedWorld from '@cuberoot/puzzle-render-core/engine/world';
import { MAX_HAND_FRAME_MS, SIM_TICKS_PER_SECOND } from '@/lib/sim_timing';
import type Cube from './nxn/cube';
import type HandsRig from './hands/handsRig';
export * from '@cuberoot/puzzle-render-core/engine/world';
const handFrameMs = 1000 / SIM_TICKS_PER_SECOND;

/** Web-only hands are injected; all scene and puzzle behavior stays shared. */
export default class World extends SharedWorld<HandsRig> {
  private handLighting?: Group;

  renderScene(renderer: WebGLRenderer, camera: Camera, useHandLighting: boolean): void {
    if (useHandLighting && this.hands?.visible && !this.hands.fullBodyOn) {
      this.handLighting ??= createHandLighting();
      renderWithHandLighting(renderer, this.scene, camera, this.hands, this.handLighting);
    } else {
      renderer.render(this.scene, camera);
    }
  }

  private handPlaybackFrame?: (dt: number) => boolean;

  tickHands(dt: number): boolean {
    return this.handPlaybackFrame ? this.handPlaybackFrame(dt) : !!this.hands?.tick(Math.min(dt, MAX_HAND_FRAME_MS));
  }

  /** Sample the turn, its reach gate and its hand pose on the same timeline. */
  startHandPlayback(cube: Cube, poll: () => false | void): () => void {
    let remainder = 0;
    let finished = false;
    cube.twister.setAnimationPaused(true);
    this.hands?.tick(0, false, false);
    this.handPlaybackFrame = elapsed => {
      remainder += Math.min(elapsed, MAX_HAND_FRAME_MS);
      let dirty = false;
      while (!finished && remainder >= handFrameMs) {
        remainder -= handFrameMs;
        if (poll() === false) { finished = true; break; }
        cube.twister.advancePausedAnimation(1);
        if (this.hands?.tick(handFrameMs, false, false)) dirty = true;
      }
      return dirty;
    };
    return () => {
      this.handPlaybackFrame = undefined;
      cube.twister.setAnimationPaused(false);
    };
  }
}
